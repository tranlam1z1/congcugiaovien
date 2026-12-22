import { describe, expect, it } from 'vitest';
import { cleanConfig } from './config.js';

const BASE = { priceMonth: 49000, priceYear: 399000, limitGuest: 5, limitFree: 30, access: {} };

const clean = (extra) => cleanConfig({ ...BASE, ...extra });

describe('cleanConfig', () => {
  it('bản cũ không có trường mới vẫn lưu được và không thêm gì', () => {
    expect(clean({})).toEqual(BASE);
  });

  it('lưu ghi đè công cụ, tên gói, giới hạn và thông tin site', () => {
    const extra = {
      tools: { sudoku: { hidden: true, order: 2, badge: 'featured', keywords: ['so doku'] } },
      planNames: { pro: 'Giáo viên' },
      copiesGuest: 1,
      copiesFree: 5,
      savedFree: 20,
      siteName: 'Kho mới',
      contactEmail: 'a@x.vn',
      schoolYear: '2026-2027',
      holidays: [{ date: '2027-02-06', name: 'Tết' }],
    };
    expect(clean(extra)).toEqual({ ...BASE, ...extra });
  });

  it('bỏ trường trống và ghi đè rỗng', () => {
    const config = clean({
      tools: { sudoku: { hidden: false, keywords: [' '] } },
      planNames: { pro: '  ' },
      siteName: '',
      holidays: [],
    });
    expect(config).toEqual(BASE);
  });

  it.each([
    { tools: { 'Sai Slug': { hidden: true } } },
    { tools: { sudoku: { badge: 'vip' } } },
    { tools: { sudoku: { order: -1 } } },
    { tools: { sudoku: { keywords: 'abc' } } },
    { planNames: { pro: 'x'.repeat(31) } },
    { copiesFree: 0 },
    { savedFree: 1.5 },
    { contactEmail: 'khong-phai-email' },
    { schoolYear: '2026' },
    { holidays: [{ date: '2027-02-30', name: 'x' }] },
  ])('từ chối %j', (extra) => {
    expect(() => clean(extra)).toThrow(expect.objectContaining({ status: 400 }));
  });
});
