/** Đọc chữ trong file .docx thành các dòng cho `parseExam`. Chạy trên máy. */
import { unzip } from '@/core/unzip';

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

const all = (node: Document | Element, name: string) =>
  Array.from(node.getElementsByTagNameNS(W, name));
const first = (node: Element, name: string) => node.getElementsByTagNameNS(W, name)[0];
const val = (node: Element | undefined) => node?.getAttributeNS(W, 'val') ?? '';

type Level = { format: string; text: string; start: number };

/** Danh sách đánh số tự động: Word không ghi "A.", "Câu 1." vào nội dung nên phải tự đếm lại. */
function createNumbering(xml: Document | undefined) {
  const abstracts = new Map<string, Element>();
  const nums = new Map<string, Element>();
  if (xml) {
    for (const el of all(xml, 'abstractNum')) abstracts.set(el.getAttributeNS(W, 'abstractNumId')!, el);
    for (const el of all(xml, 'num')) nums.set(el.getAttributeNS(W, 'numId')!, el);
  }
  const counters = new Map<string, number[]>();
  const restarted = new Set<string>();

  return (numId: string, depth: number) => {
    const num = nums.get(numId);
    if (!num) return '';
    const abstractId = val(first(num, 'abstractNumId'));
    const abstract = abstracts.get(abstractId);
    if (!abstract) return '';
    const levels = new Map<number, Level>(
      all(abstract, 'lvl').map((lvl) => [
        Number(lvl.getAttributeNS(W, 'ilvl')),
        {
          format: val(first(lvl, 'numFmt')),
          text: val(first(lvl, 'lvlText')),
          start: Number(val(first(lvl, 'start')) || 1),
        },
      ]),
    );
    // Các danh sách chung một mẫu đếm nối tiếp nhau, trừ khi ghi rõ đếm lại.
    const count = counters.get(abstractId) ?? [];
    counters.set(abstractId, count);
    if (!restarted.has(numId)) {
      restarted.add(numId);
      for (const override of all(num, 'lvlOverride')) {
        const start = val(first(override, 'startOverride'));
        if (start) count[Number(override.getAttributeNS(W, 'ilvl'))] = Number(start) - 1;
      }
    }
    count[depth] = (count[depth] ?? (levels.get(depth)?.start ?? 1) - 1) + 1;
    count.length = depth + 1;

    return (levels.get(depth)?.text ?? '').replace(/%(\d)/g, (_, n: string) => {
      const level = levels.get(Number(n) - 1);
      const value = count[Number(n) - 1] ?? level?.start ?? 1;
      if (level?.format === 'upperLetter') return String.fromCharCode(64 + value);
      if (level?.format === 'lowerLetter') return String.fromCharCode(96 + value);
      return String(value);
    });
  };
}

export async function readDocx(data: Uint8Array) {
  const files = await unzip(data, ['word/document.xml', 'word/numbering.xml', 'word/styles.xml']);
  const parse = (name: string) => {
    const bytes = files.get(name);
    return bytes && new DOMParser().parseFromString(new TextDecoder().decode(bytes), 'application/xml');
  };
  const document = parse('word/document.xml');
  if (!document) throw new Error('File không có nội dung Word');

  // Đánh số có thể khai báo ở kiểu đoạn thay vì ở từng đoạn.
  const styles = new Map<string, Element>();
  const styleXml = parse('word/styles.xml');
  if (styleXml) {
    for (const style of all(styleXml, 'style')) {
      const numPr = first(style, 'numPr');
      if (numPr) styles.set(style.getAttributeNS(W, 'styleId')!, numPr);
    }
  }
  const label = createNumbering(parse('word/numbering.xml'));

  const lines = all(document, 'p').map((paragraph) => {
    let text = '';
    for (const node of Array.from(paragraph.getElementsByTagNameNS(W, '*'))) {
      // Bỏ định nghĩa điểm dừng tab nằm trong thuộc tính đoạn.
      if (node.localName === 't') text += node.textContent ?? '';
      else if (node.localName === 'tab' && node.parentElement?.localName === 'r') text += '\t';
      else if (node.localName === 'br' || node.localName === 'cr') text += '\n';
    }
    const properties = first(paragraph, 'pPr');
    if (!properties) return text;
    const own = first(properties, 'numPr');
    const inherited = styles.get(val(first(properties, 'pStyle')));
    const numId = val((own && first(own, 'numId')) ?? (inherited && first(inherited, 'numId')));
    if (!numId || numId === '0') return text;
    const depth = val((own && first(own, 'ilvl')) ?? (inherited && first(inherited, 'ilvl')));
    const prefix = label(numId, Number(depth || 0));
    return prefix ? `${prefix} ${text}` : text;
  });

  const has = (name: string) => document.getElementsByTagName(name).length > 0;
  return {
    text: lines.join('\n').trim(),
    /** Công thức và hình không chuyển được thành chữ. */
    skipped: has('m:oMath') || has('w:drawing') || has('w:object') || has('w:pict'),
  };
}
