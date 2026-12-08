import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { bookletOrder, nup, PER_SHEET } from './nup';

describe('bookletOrder', () => {
  it('1–200 trang: đủ mỗi trang một lần, hai trang cùng tờ cộng lại bằng nhau', () => {
    for (let count = 1; count <= 200; count++) {
      const order = bookletOrder(count);
      const total = Math.ceil(count / 4) * 4;
      expect(order).toHaveLength(total);
      expect(order.filter((p) => p !== null).sort((a, b) => a! - b!)).toEqual(Array.from({ length: count }, (_, i) => i));
      for (let i = 0; i < total; i += 2) {
        const [a, b] = [order[i], order[i + 1]];
        if (a !== null && b !== null) expect(a! + b!).toBe(total - 1);
      }
    }
  });
});

describe('nup', () => {
  it('ra đúng số tờ và hướng giấy', async () => {
    const source = await PDFDocument.create();
    for (let i = 0; i < 17; i++) source.addPage([595, 842]).drawText(String(i));
    const data = await source.save();
    const sheets = async (perSheet: number, booklet = false, firstOnly = false) =>
      (await PDFDocument.load(await nup(data, { perSheet, booklet, border: true, gap: 4 }, firstOnly))).getPages();
    for (const per of PER_SHEET) expect(await sheets(per)).toHaveLength(Math.ceil(17 / per));
    expect(await sheets(4, true)).toHaveLength(10);
    expect(await sheets(2, false, true)).toHaveLength(1);
    const [two] = await sheets(2);
    expect(two!.getWidth()).toBeGreaterThan(two!.getHeight());
  });
});
