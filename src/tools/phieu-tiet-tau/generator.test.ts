import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { BEATS, generate, VALUES } from './generator';

describe('generate', () => {
  it('mỗi ô nhịp đủ phách trên 1.000 seed', () => {
    const rng = createRng(8);
    for (let seed = 0; seed < 1000; seed++) {
      const beats = rng.pick([2, 3, 4]);
      const picked = VALUES.filter(() => rng.next() < 0.5);
      const values = picked.length ? picked : [rng.pick(VALUES)];
      const measures = generate(beats, values, rng.int(3, 24), seed);
      for (const { notes, blank } of measures) {
        expect(notes.reduce((sum, v) => sum + BEATS[v], 0)).toBe(beats);
        // Nốt đen chỉ được thêm ngoài lựa chọn để lấp phần phách không nốt nào vừa.
        for (const v of notes) expect([...values, 'den']).toContain(v);
        expect(blank).toBeGreaterThanOrEqual(notes.length > 1 ? 0 : -1);
        expect(blank).toBeLessThan(notes.length > 1 ? notes.length : 0);
      }
    }
  });

  it('cùng seed ra cùng mẫu', () => {
    expect(generate(4, VALUES, 12, 9)).toEqual(generate(4, VALUES, 12, 9));
    expect(generate(4, VALUES, 12, 9)).not.toEqual(generate(4, VALUES, 12, 10));
  });
});
