import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { BOX, countSolutions, generate, LEVELS, SIZES, type Size } from './generator';

function checkSolved(grid: number[], size: Size) {
  const { rows, columns } = BOX[size];
  const units = new Map<string, Set<number>>();
  grid.forEach((v, i) => {
    const r = Math.floor(i / size);
    const c = i % size;
    expect(v >= 1 && v <= size).toBe(true);
    for (const key of [`r${r}`, `c${c}`, `b${Math.floor(r / rows)},${Math.floor(c / columns)}`]) {
      units.set(key, (units.get(key) ?? new Set()).add(v));
    }
  });
  for (const unit of units.values()) expect(unit.size).toBe(size);
}

describe('sudoku', () => {
  it('bộ đếm nghiệm đúng: lưới 4×4 trống có 288 nghiệm', () => {
    expect(countSolutions(Array<number>(16).fill(0), 4, 1000)).toBe(288);
  });

  it('đáp án hợp lệ, đề có đúng một nghiệm trên 1.000 seed', () => {
    const rng = createRng(8);
    for (let seed = 0; seed < 1000; seed++) {
      const size = rng.pick(SIZES);
      const { puzzle, solution } = generate(size, rng.pick(LEVELS), seed);
      checkSolved(solution, size);
      expect(puzzle.every((v, i) => v === 0 || v === solution[i])).toBe(true);
      expect(puzzle).toContain(0);
      expect(countSolutions([...puzzle], size)).toBe(1);
    }
  }, 120_000);

  it('cùng seed ra cùng đề', () => {
    expect(generate(9, 'vua', 5)).toEqual(generate(9, 'vua', 5));
    expect(generate(9, 'vua', 5)).not.toEqual(generate(9, 'vua', 6));
  });
});
