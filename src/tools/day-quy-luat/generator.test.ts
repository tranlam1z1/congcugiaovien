import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { CYCLES, generate, KINDS, type Row } from './generator';

function check({ kind, items, blanks }: Row, range: number) {
  expect(blanks.length).toBeGreaterThan(0);
  expect(new Set(blanks).size).toBe(blanks.length);
  for (const i of blanks) expect(items[i]).toBeDefined();
  if (kind === 'hinh' || kind === 'mau') {
    // Chu kì dài 2 hoặc 3, phần đã cho đủ ít nhất hai chu kì.
    const period = [2, 3].find((p) => items.every((v, i) => v === items[i % p]));
    expect(period).toBeDefined();
    expect(Math.min(...blanks)).toBeGreaterThanOrEqual(period! * 2);
    return;
  }
  for (const v of items) {
    expect(Number.isInteger(v) && v >= 0).toBe(true);
    expect(v).toBeLessThanOrEqual(range);
  }
  const steps = items.slice(1).map((v, i) => (kind === 'nhan' ? v / items[i]! : v - items[i]!));
  expect(new Set(steps).size).toBe(1);
  expect(steps[0]!).toSatisfy((s: number) => (kind === 'nhan' ? s >= 2 : kind === 'cong' ? s > 0 : s < 0));
  // Còn ít nhất ba số liền nhau để tìm ra quy luật.
  const shown = items.map((_, i) => (blanks.includes(i) ? '_' : 'x')).join('');
  expect(shown).toContain('xxx');
}

describe('generate', () => {
  it('quy luật đúng, không số âm, trong phạm vi trên 1.000 seed', () => {
    const rng = createRng(2);
    for (let seed = 0; seed < 1000; seed++) {
      const range = rng.pick([20, 50, 100, 1000]);
      const count = rng.int(2, 30);
      const rows = generate(KINDS, count, range, CYCLES, seed);
      expect(rows).toHaveLength(count);
      for (const row of rows) check(row, range);
    }
  });

  it('không trùng câu trong một phiếu khi còn đủ câu khác nhau', () => {
    for (let seed = 0; seed < 1000; seed++) {
      const rows = generate(['cong', 'tru'], 8, 20, CYCLES, seed);
      expect(new Set(rows.map((r) => JSON.stringify(r))).size).toBe(8);
    }
  });

  it('hết câu khác nhau thì vẫn đủ số câu', () => {
    expect(generate(['nhan'], 30, 20, CYCLES, 1)).toHaveLength(30);
  });

  it('cùng seed ra cùng đề', () => {
    expect(generate(KINDS, 10, 100, CYCLES, 7)).toEqual(generate(KINDS, 10, 100, CYCLES, 7));
    expect(generate(KINDS, 10, 100, CYCLES, 7)).not.toEqual(generate(KINDS, 10, 100, CYCLES, 8));
  });
});
