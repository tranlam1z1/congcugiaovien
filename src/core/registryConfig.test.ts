import { describe, expect, it } from 'vitest';
import { TOOLS } from './registry';
import { applyOverrides } from './registryConfig';

const [a, b, c] = TOOLS as [(typeof TOOLS)[number], (typeof TOOLS)[number], (typeof TOOLS)[number]];
const three = [a, b, c];

describe('applyOverrides', () => {
  it('không có cấu hình thì giữ nguyên meta', () => {
    expect(applyOverrides(three)).toEqual(three);
  });

  it('ẩn, xếp thứ tự, thêm từ khóa mà không sửa meta gốc', () => {
    const out = applyOverrides(three, {
      [a.slug]: { hidden: true },
      [c.slug]: { order: 1, keywords: ['tu khoa la'] },
    });
    expect(out.map((t) => t.slug)).toEqual([c.slug, b.slug]);
    expect(out[0]!.keywords).toEqual([...c.keywords, 'tu khoa la']);
    expect(c.keywords).not.toContain('tu khoa la');
  });

  it('nhãn Mới / không nhãn ghi đè isNew; Nổi bật đánh dấu featured', () => {
    const out = applyOverrides([{ ...a, isNew: true }, b, c], {
      [a.slug]: { badge: 'none' },
      [b.slug]: { badge: 'new' },
      [c.slug]: { badge: 'featured' },
    });
    expect(out.map((t) => !!t.isNew)).toEqual([false, true, false]);
    expect(out.map((t) => !!t.featured)).toEqual([false, false, true]);
  });

  it('slug lạ hoặc giá trị sai kiểu thì dùng mặc định', () => {
    const broken = {
      'khong-co': { hidden: true },
      [a.slug]: null,
      [b.slug]: { order: 'x', keywords: 'abc', hidden: 'false', badge: 'vip' },
    } as never;
    expect(applyOverrides(three, broken)).toEqual(three);
    expect(applyOverrides(three, 'hong' as never)).toEqual(three);
  });
});
