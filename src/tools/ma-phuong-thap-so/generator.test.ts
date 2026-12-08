import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { generate, type Puzzle } from './generator';

/** [ô thành phần, ô tổng (null: tổng là hằng số)] — dựng lại độc lập với generator. */
function rulesOf({ kind, floors }: Puzzle): [number[], number | null][] {
  if (kind === 'ma-phuong') {
    return [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]].map((l) => [l, null]);
  }
  const rules: [number[], number][] = [];
  for (let r = 0, offset = 0; r < floors - 1; offset += floors - r, r++) {
    for (let i = 0; i < floors - r - 1; i++) rules.push([[offset + i, offset + i + 1], offset + floors - r + i]);
  }
  return rules;
}

function check(puzzle: Puzzle, range: number, blanks: number) {
  const { values, hidden, sum } = puzzle;
  for (const v of values) {
    expect(Number.isInteger(v) && v > 0).toBe(true);
    expect(v).toBeLessThanOrEqual(range);
  }
  const rules = rulesOf(puzzle);
  for (const [parts, total] of rules) {
    expect(parts.reduce((a, i) => a + values[i]!, 0)).toBe(total === null ? sum : values[total]);
  }
  const count = hidden.filter(Boolean).length;
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThanOrEqual(blanks);
  // Giải lại: mỗi bước một ô là ẩn duy nhất của một đẳng thức.
  const unknown = [...hidden];
  for (let progress = true; progress; ) {
    progress = false;
    for (const [parts, total] of rules) {
      const missing = (total === null ? parts : [...parts, total]).filter((i) => unknown[i]);
      if (missing.length === 1) {
        unknown[missing[0]!] = false;
        progress = true;
      }
    }
  }
  expect(unknown).not.toContain(true);
}

const config = { kind: 'tron' as const, floors: 3, range: 20, blanks: 3, count: 6 };

describe('generate', () => {
  it('đẳng thức đúng, giải được, trong phạm vi trên 1.000 seed', () => {
    const rng = createRng(3);
    for (let seed = 0; seed < 1000; seed++) {
      const c = {
        kind: rng.pick(['ma-phuong', 'thap', 'tron'] as const),
        floors: rng.int(3, 5),
        range: rng.pick([20, 100, 1000]),
        blanks: rng.int(1, 10),
        count: rng.int(1, 6),
      };
      const puzzles = generate(c, seed);
      expect(puzzles).toHaveLength(c.count);
      for (const p of puzzles) check(p, c.range, c.blanks);
    }
  });

  it('không trùng bài trong một phiếu', () => {
    for (let seed = 0; seed < 1000; seed++) {
      const puzzles = generate(config, seed);
      expect(new Set(puzzles.map((p) => JSON.stringify(p))).size, `seed ${seed}`).toBe(puzzles.length);
    }
  });

  it('cùng seed ra cùng bài', () => {
    expect(generate(config, 9)).toEqual(generate(config, 9));
    expect(generate(config, 9)).not.toEqual(generate(config, 10));
  });
});
