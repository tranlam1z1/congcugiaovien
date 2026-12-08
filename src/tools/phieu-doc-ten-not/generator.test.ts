import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { generate, nameOf, PER_ROW, SPANS, type Span } from './generator';

describe('đọc tên nốt', () => {
  it('nốt trong phạm vi, không lặp liền nhau trên 1.000 seed', () => {
    const rng = createRng(11);
    for (let seed = 0; seed < 1000; seed++) {
      const span = rng.pick(Object.keys(SPANS) as Span[]);
      const rows = rng.int(1, 12);
      const sheet = generate(span, rows, seed);
      expect(sheet.map((r) => r.length)).toEqual(Array(rows).fill(PER_ROW));
      const steps = sheet.flat();
      steps.forEach((step, i) => {
        expect(step).toBeGreaterThanOrEqual(SPANS[span][0]);
        expect(step).toBeLessThanOrEqual(SPANS[span][1]);
        expect(step).not.toBe(steps[i - 1]);
      });
    }
  });

  it('tên nốt đúng theo khóa', () => {
    // Năm dòng kẻ từ dưới lên.
    const lines = [0, 2, 4, 6, 8];
    expect(lines.map((s) => nameOf(s, 'sol', 'chu'))).toEqual(['E', 'G', 'B', 'D', 'F']);
    expect(lines.map((s) => nameOf(s, 'fa', 'chu'))).toEqual(['G', 'B', 'D', 'F', 'A']);
    expect(nameOf(-2, 'sol', 'viet')).toBe('Đô');
    expect(nameOf(10, 'fa', 'viet')).toBe('Đô');
  });

  it('cùng seed ra cùng phiếu', () => {
    expect(generate('rong', 6, 12)).toEqual(generate('rong', 6, 12));
    expect(generate('rong', 6, 12)).not.toEqual(generate('rong', 6, 13));
  });
});
