/** Tự ngắt dòng theo bề rộng ước lượng dư, để biết trước số dòng khi chia trang. */
import type { PrintFont } from './fonts';
import { MM_PER_PX } from './paper';
import { textWidthEm } from './textWidth';

/** Một em (mm) của cỡ chữ tính bằng point. */
export const emMm = (pt: number) => ((pt * 96) / 72) * MM_PER_PX;

/** Font rộng hơn Be Vietnam Pro bao nhiêu lần (không dưới 1). */
export const fontFactor = ({ digitWidth }: Pick<PrintFont, 'digitWidth'>) =>
  Math.max(1, digitWidth / 0.64);

/** Cỡ chữ thân phiếu (point) và chiều cao một dòng (mm), khớp `.a4-page` trong print.css. */
export function textMetrics(large: boolean, font: Pick<PrintFont, 'digitWidth' | 'leading'>) {
  const pt = large ? 17 : 13;
  return {
    pt,
    em: emMm(pt),
    line: emMm(pt) * 1.5 * (font.leading ?? 1),
    factor: fontFactor(font),
  };
}

/** Chia đoạn chữ thành các dòng rộng không quá `maxEm`. Từ dài hơn cả dòng bị cắt. */
export function wrapText(text: string, maxEm: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const joined = line ? `${line} ${word}` : word;
      if (textWidthEm(joined) <= maxEm) {
        line = joined;
        continue;
      }
      if (line) lines.push(line);
      line = word;
      while (textWidthEm(line) > maxEm && line.length > 1) {
        let cut = line.length - 1;
        while (cut > 1 && textWidthEm(line.slice(0, cut)) > maxEm) cut--;
        lines.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    }
    lines.push(line);
  }
  return lines;
}

/**
 * Cỡ chữ (mm) lớn nhất để `text` nằm gọn trong khung, tự xuống dòng.
 * Trả về cả các dòng đã ngắt.
 */
export function fitText(
  text: string,
  width: number,
  height: number,
  { max, min = 2, leading = 1.25, factor = 1, bold = true } = {} as {
    max: number;
    min?: number;
    leading?: number;
    factor?: number;
    bold?: boolean;
  },
) {
  const wide = factor * (bold ? 1.08 : 1);
  const longestWord = Math.max(0.1, ...text.split(/\s+/).map(textWidthEm));
  let size = Math.max(min, Math.min(max, width / (longestWord * wide), height / leading));
  let lines = wrapText(text, width / (size * wide));
  while (size > min && lines.length * size * leading > height) {
    size = Math.max(min, size * 0.94);
    lines = wrapText(text, width / (size * wide));
  }
  const fits = Math.max(1, Math.floor(height / (size * leading)));
  return { size, lines: lines.slice(0, fits) };
}
