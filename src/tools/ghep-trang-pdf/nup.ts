/** Ghép nhiều trang PDF lên một tờ A4, giữ chữ vector. */
import { degrees, PDFDocument, rgb } from 'pdf-lib';

export const PER_SHEET = [2, 4, 6, 8, 9, 16] as const;

/** [cột, hàng, tờ ngang] */
const GRID: Record<number, [number, number, boolean]> = {
  2: [2, 1, true],
  4: [2, 2, false],
  6: [3, 2, true],
  8: [4, 2, true],
  9: [3, 3, false],
  16: [4, 4, false],
};

export type Settings = { perSheet: number; booklet: boolean; border: boolean; gap: number };

/** Thứ tự trang cho sách gấp đôi: in hai mặt (lật theo cạnh ngắn), xếp chồng rồi gấp. */
export function bookletOrder(count: number): (number | null)[] {
  const total = Math.ceil(count / 4) * 4;
  const page = (i: number) => (i < count ? i : null);
  const order: (number | null)[] = [];
  for (let i = 0; i < total / 2; i += 2) {
    order.push(page(total - 1 - i), page(i), page(i + 1), page(total - 2 - i));
  }
  return order;
}

const A4 = [595.28, 841.89] as const;
const MM = 72 / 25.4;

export async function nup(data: ArrayBuffer | Uint8Array, { perSheet, booklet, border, gap }: Settings, firstOnly = false) {
  const source = await PDFDocument.load(data);
  const target = await PDFDocument.create();
  const pages = source.getPages();
  const [columns, rows, landscape] = GRID[booklet ? 2 : perSheet]!;
  const [width, height] = landscape ? [A4[1], A4[0]] : A4;
  const slots = columns * rows;
  const order = booklet ? bookletOrder(pages.length) : pages.map((_, i) => i);
  const space = gap * MM;
  const margin = 6 * MM;
  const cellW = (width - 2 * margin - space * (columns - 1)) / columns;
  const cellH = (height - 2 * margin - space * (rows - 1)) / rows;

  const sheets = firstOnly ? 1 : Math.ceil(order.length / slots);
  for (let s = 0; s < sheets; s++) {
    const sheet = target.addPage([width, height]);
    for (let i = 0; i < slots; i++) {
      const index = order[s * slots + i];
      if (index === null || index === undefined) continue;
      const page = pages[index]!;
      const left = margin + (i % columns) * (cellW + space);
      const bottom = height - margin - cellH - Math.floor(i / columns) * (cellH + space);
      if (border) sheet.drawRectangle({ x: left, y: bottom, width: cellW, height: cellH, borderColor: rgb(0.5, 0.5, 0.5), borderWidth: 0.5 });
      // Trang trắng không có nội dung thì chỉ để ô trống.
      if (!page.node.Contents()) continue;
      const embedded = await target.embedPage(page);
      const angle = ((page.getRotation().angle % 360) + 360) % 360;
      const sideways = angle === 90 || angle === 270;
      const scale = Math.min(cellW / (sideways ? embedded.height : embedded.width), cellH / (sideways ? embedded.width : embedded.height));
      const w = (sideways ? embedded.height : embedded.width) * scale;
      const h = (sideways ? embedded.width : embedded.height) * scale;
      const x = left + (cellW - w) / 2;
      const y = bottom + (cellH - h) / 2;
      sheet.drawPage(embedded, {
        x: angle === 180 || angle === 270 ? x + w : x,
        y: angle === 90 || angle === 180 ? y + h : y,
        width: embedded.width * scale,
        height: embedded.height * scale,
        rotate: degrees(-angle),
      });
    }
  }
  return target.save();
}
