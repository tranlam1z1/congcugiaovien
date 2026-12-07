/** Sudoku 4×4, 6×6, 9×9 có đúng một nghiệm. Logic thuần theo seed. */
import { createRng, type Rng } from '@/core/rng';

export const SIZES = [4, 6, 9] as const;
export type Size = (typeof SIZES)[number];
export const LEVELS = ['de', 'vua', 'kho'] as const;
export type Level = (typeof LEVELS)[number];

export const BOX: Record<Size, { rows: number; columns: number }> = {
  4: { rows: 2, columns: 2 },
  6: { rows: 2, columns: 3 },
  9: { rows: 3, columns: 3 },
};

/** Số ô cho sẵn muốn giữ lại. Mức khó có thể dừng sớm hơn để còn một nghiệm. */
const GIVENS: Record<Size, Record<Level, number>> = {
  4: { de: 10, vua: 8, kho: 6 },
  6: { de: 24, vua: 18, kho: 13 },
  9: { de: 40, vua: 32, kho: 26 },
};

/** Các số còn đặt được vào ô `index`. */
function options(grid: number[], size: Size, index: number) {
  const { rows, columns } = BOX[size];
  const row = Math.floor(index / size);
  const column = index % size;
  const used = new Set<number>();
  for (let i = 0; i < size; i++) used.add(grid[row * size + i]!).add(grid[i * size + column]!);
  const top = row - (row % rows);
  const left = column - (column % columns);
  for (let r = top; r < top + rows; r++) {
    for (let c = left; c < left + columns; c++) used.add(grid[r * size + c]!);
  }
  return Array.from({ length: size }, (_, i) => i + 1).filter((value) => !used.has(value));
}

/** Đếm nghiệm, dừng ở `limit`. Luôn xét ô ít lựa chọn nhất trước. */
export function countSolutions(grid: number[], size: Size, limit = 2): number {
  let best = -1;
  let choices: number[] = [];
  for (let i = 0; i < grid.length; i++) {
    if (grid[i]) continue;
    const next = options(grid, size, i);
    if (best === -1 || next.length < choices.length) {
      best = i;
      choices = next;
      if (next.length < 2) break;
    }
  }
  if (best === -1) return 1;
  let found = 0;
  for (const value of choices) {
    grid[best] = value;
    found += countSolutions(grid, size, limit - found);
    grid[best] = 0;
    if (found >= limit) break;
  }
  return found;
}

function fill(rng: Rng, grid: number[], size: Size, index = 0): boolean {
  if (index === grid.length) return true;
  for (const value of rng.shuffle(options(grid, size, index))) {
    grid[index] = value;
    if (fill(rng, grid, size, index + 1)) return true;
  }
  grid[index] = 0;
  return false;
}

export function generate(size: Size, level: Level, seed: number) {
  const rng = createRng(seed);
  const solution = Array<number>(size * size).fill(0);
  fill(rng, solution, size);
  const puzzle = [...solution];
  let givens = puzzle.length;
  for (const index of rng.shuffle(puzzle.map((_, i) => i))) {
    if (givens <= GIVENS[size][level]) break;
    puzzle[index] = 0;
    if (countSolutions(puzzle, size) === 1) givens--;
    else puzzle[index] = solution[index]!;
  }
  return { puzzle, solution };
}
