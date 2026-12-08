import { describe, expect, it } from 'vitest';
import { PICTURES } from '@/core/art/pictures';
import { numberPicture } from './palette';

describe('numberPicture', () => {
  it('1.000 seed trên mọi tranh: đủ số màu đã chọn, vùng tô nào cũng có số', () => {
    for (let seed = 0; seed < 1000; seed++) {
      const picture = PICTURES[seed % PICTURES.length]!;
      const areas = picture.regions.filter((r) => r.color !== 'den' && r.at).length;
      for (let wanted = 4; wanted <= 8; wanted++) {
        // Tranh ít vùng (dưa hấu có 7) thì chỉ dùng được bấy nhiêu màu.
        const count = Math.min(wanted, areas);
        const { palette, numbers } = numberPicture(picture, wanted, seed);
        expect(numberPicture(picture, wanted, seed)).toEqual({ palette, numbers });
        expect(`${picture.id} ${palette.length}`).toBe(`${picture.id} ${count}`);
        expect(new Set(palette).size).toBe(count);
        expect(palette).not.toContain('den');
        picture.regions.forEach((region, i) => {
          if (region.color === 'den' || !region.at) expect(numbers[i]).toBeUndefined();
          else expect(palette[numbers[i]! - 1]).toBeDefined();
        });
        expect(new Set(numbers.filter(Boolean)).size).toBe(count);
      }
    }
  }, 60_000);
});
