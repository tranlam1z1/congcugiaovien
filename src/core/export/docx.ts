/** Xuất file Word (.docx) tối giản: đoạn chữ, bảng, ngắt trang. Chạy trên máy. */
import { createZip } from '../zip';

export type DocxRun = { text: string; bold?: boolean; italic?: boolean };
export type DocxCell = { text: string; bold?: boolean; span?: number; align?: 'center' | 'left' };

export type DocxBlock =
  | { type: 'p'; runs: DocxRun[]; align?: 'center' | 'left'; indent?: number }
  | { type: 'table'; widths: number[]; rows: DocxCell[][]; headerRows?: number }
  | { type: 'break' };

const TWIPS_PER_MM = 1440 / 25.4;
const twips = (mm: number) => Math.round(mm * TWIPS_PER_MM);

const escape = (text: string) =>
  text
    // Ký tự điều khiển làm Word không mở được file.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const run = ({ text, bold, italic }: DocxRun) =>
  `<w:r><w:rPr>${bold ? '<w:b/>' : ''}${italic ? '<w:i/>' : ''}</w:rPr>` +
  `<w:t xml:space="preserve">${escape(text)}</w:t></w:r>`;

function paragraph(runs: DocxRun[], align = 'left', indent = 0) {
  return (
    `<w:p><w:pPr>${indent ? `<w:ind w:left="${twips(indent)}"/>` : ''}` +
    `<w:jc w:val="${align}"/></w:pPr>${runs.map(run).join('')}</w:p>`
  );
}

function table({ widths, rows, headerRows = 0 }: Extract<DocxBlock, { type: 'table' }>) {
  const border = (side: string) => `<w:${side} w:val="single" w:sz="4" w:color="000000"/>`;
  const borders = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(border).join('');
  const body = rows.map((cells, index) => {
    let column = 0;
    const content = cells.map(({ text, bold, span = 1, align = 'center' }) => {
      const width = widths.slice(column, column + span).reduce((a, b) => a + b, 0);
      column += span;
      return (
        `<w:tc><w:tcPr><w:tcW w:w="${twips(width)}" w:type="dxa"/>` +
        `${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}<w:vAlign w:val="center"/></w:tcPr>` +
        `${text.split('\n').map((line) => paragraph([{ text: line, bold }], align)).join('')}</w:tc>`
      );
    });
    const header = index < headerRows ? '<w:trPr><w:tblHeader/></w:trPr>' : '';
    return `<w:tr>${header}${content.join('')}</w:tr>`;
  });
  return (
    `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:jc w:val="center"/>` +
    `<w:tblBorders>${borders}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr>` +
    `<w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${twips(w)}"/>`).join('')}</w:tblGrid>` +
    `${body.join('')}</w:tbl>`
  );
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

export function createDocx(
  blocks: DocxBlock[],
  { landscape = false, fontSize = 12, margin = 15 } = {},
): Uint8Array {
  const body = blocks
    .map((block) => {
      if (block.type === 'p') return paragraph(block.runs, block.align, block.indent);
      if (block.type === 'table') return table(block);
      return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    })
    .join('');
  const [width, height] = landscape ? [297, 210] : [210, 297];
  const m = twips(margin);
  const section =
    `<w:sectPr><w:pgSz w:w="${twips(width)}" w:h="${twips(height)}"` +
    `${landscape ? ' w:orient="landscape"' : ''}/>` +
    `<w:pgMar w:top="${m}" w:right="${m}" w:bottom="${m}" w:left="${m}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`;
  const files: [string, string][] = [
    [
      '[Content_Types].xml',
      `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
        `<Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
        `<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>` +
        `</Types>`,
    ],
    [
      '_rels/.rels',
      `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
        `</Relationships>`,
    ],
    [
      'word/_rels/document.xml.rels',
      `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
        `</Relationships>`,
    ],
    [
      'word/styles.xml',
      `${XML}<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr>` +
        `<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/>` +
        `<w:sz w:val="${fontSize * 2}"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault>` +
        `<w:pPrDefault><w:pPr><w:spacing w:after="40"/></w:pPr></w:pPrDefault></w:docDefaults></w:styles>`,
    ],
    ['word/document.xml', `${XML}<w:document xmlns:w="${W}"><w:body>${body}${section}</w:body></w:document>`],
  ];
  const encoder = new TextEncoder();
  return createZip(files.map(([name, text]) => ({ name, data: encoder.encode(text) })));
}

export const DOCX_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
