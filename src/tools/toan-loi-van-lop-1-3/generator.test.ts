import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { answerOf, generate, GRADE_KINDS, type Grade } from './generator';

const RANGES: Record<Grade, number[]> = { 1: [10, 20, 100], 2: [20, 100], 3: [100, 1000] };
const OPERATIONS: Record<string, (a: number, b: number) => number> = {
  '+': (a, b) => a + b,
  '−': (a, b) => a - b,
  '×': (a, b) => a * b,
  ':': (a, b) => a / b,
};

describe('generate', () => {
  it('đáp án đúng, không âm, chia hết, trong phạm vi trên 1.000 seed', () => {
    const rng = createRng(1);
    for (let seed = 0; seed < 1000; seed++) {
      const grade = rng.pick([1, 2, 3] as const);
      const range = rng.pick(RANGES[grade]);
      const problems = generate(GRADE_KINDS[grade], rng.int(1, 12), grade, range, seed);
      const keys = problems.map((p) => `${p.calculation} ${p.unit}`);
      expect(new Set(keys).size).toBe(keys.length);
      for (const p of problems) {
        const [a, op, b] = p.calculation.split(' ') as [string, string, string];
        expect(OPERATIONS[op]!(Number(a), Number(b))).toBe(p.result);
        expect(Number.isInteger(p.result) && p.result > 0).toBe(true);
        for (const value of [Number(a), Number(b), p.result]) {
          expect(value, `lớp ${grade}, phạm vi ${range}, seed ${seed}: ${p.calculation}`).toBeLessThanOrEqual(range);
        }
        expect(p.text).toContain(` ${a} `);
        expect(answerOf(p)).toContain(`Đáp số: ${p.result} ${p.unit}.`);
      }
    }
  });

  it('cùng seed ra cùng đề', () => {
    expect(generate(GRADE_KINDS[3], 8, 3, 100, 42)).toEqual(generate(GRADE_KINDS[3], 8, 3, 100, 42));
    expect(generate(GRADE_KINDS[3], 8, 3, 100, 42)).not.toEqual(generate(GRADE_KINDS[3], 8, 3, 100, 43));
  });
});
