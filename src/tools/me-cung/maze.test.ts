import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { circleMaze, mathMaze, squareMaze, type Maze, type Point } from './maze';

const side = ([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point) => Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
const crosses = (a: Point, b: Point, c: Point, d: Point) =>
  side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;

/** Đường đáp án không được xuyên qua tường nào. */
function checkPath({ walls, path, start, goal }: Maze, endsAtGoal: Point) {
  expect(path[0]).toEqual(start);
  expect(path.at(-1)).toEqual(endsAtGoal);
  expect(goal).toEqual(endsAtGoal);
  const segments = walls.flatMap((w) => w.slice(1).map((p, i) => [w[i]!, p] as const));
  const hit = path.slice(1).some((p, i) => segments.some(([c, d]) => crosses(path[i]!, p, c, d)));
  expect(hit).toBe(false);
}

describe('mê cung', () => {
  it('vuông: mọi ô thông nhau bằng đúng một đường (200 seed)', () => {
    const rng = createRng(9);
    for (let seed = 0; seed < 200; seed++) {
      const n = rng.int(5, 30);
      const maze = squareMaze(n, seed);
      checkPath(maze, maze.goal);
      // Cây khung: n² − 1 vách đã phá trong số 2n(n − 1) vách trong; cộng 2 nét viền.
      expect(maze.walls).toHaveLength(2 * n * (n - 1) - (n * n - 1) + 2);
      const m = Math.max(1.2, n * 0.12);
      const walls = new Set(maze.walls.slice(0, -2).map((w) => w.map(([x, y]) => `${Math.round(x - m)},${Math.round(y - m)}`).join(' ')));
      const seen = new Set([0]);
      for (const cell of seen) {
        const x = cell % n;
        const y = Math.floor(cell / n);
        if (x < n - 1 && !walls.has(`${x + 1},${y} ${x + 1},${y + 1}`)) seen.add(cell + 1);
        if (x > 0 && !walls.has(`${x},${y} ${x},${y + 1}`)) seen.add(cell - 1);
        if (y < n - 1 && !walls.has(`${x},${y + 1} ${x + 1},${y + 1}`)) seen.add(cell + n);
        if (y > 0 && !walls.has(`${x},${y} ${x + 1},${y}`)) seen.add(cell - n);
      }
      expect(seen.size).toBe(n * n);
    }
  }, 60_000);

  it('tròn: đường đáp án đến tâm, không xuyên tường (200 seed)', () => {
    const rng = createRng(10);
    for (let seed = 0; seed < 200; seed++) {
      const maze = circleMaze(rng.int(5, 30), seed);
      checkPath(maze, maze.goal);
    }
  }, 60_000);

  it('phép tính: chỉ ô trên đường là đúng, một lời giải (1.000 seed)', () => {
    const rng = createRng(11);
    for (let seed = 0; seed < 1000; seed++) {
      const range = rng.pick([10, 20, 100]);
      const { cells, path } = mathMaze(4, 6, range, seed);
      expect(path[0]).toBe(0);
      expect(path.at(-1)).toBe(23);
      const adjacent = (a: number, b: number) => Math.abs((a % 4) - (b % 4)) + Math.abs(Math.floor(a / 4) - Math.floor(b / 4)) === 1;
      path.forEach((a, i) => path.forEach((b, j) => j > i && expect(adjacent(a, b)).toBe(j === i + 1)));
      cells.forEach(({ text, correct }, i) => {
        const [, a, op, b, shown] = /^(\d+) ([+−]) (\d+) = (\d+)$/.exec(text)!;
        const result = op === '+' ? Number(a) + Number(b) : Number(a) - Number(b);
        expect(correct).toBe(path.includes(i));
        expect(Number(shown) === result).toBe(correct);
        expect(result >= 0 && Math.max(Number(a), Number(b), result) <= range).toBe(true);
      });
    }
  });

  it('cùng seed ra cùng mê cung', () => {
    expect(squareMaze(12, 1)).toEqual(squareMaze(12, 1));
    expect(squareMaze(12, 1)).not.toEqual(squareMaze(12, 2));
    expect(circleMaze(12, 1)).toEqual(circleMaze(12, 1));
    expect(mathMaze(4, 6, 20, 1)).toEqual(mathMaze(4, 6, 20, 1));
  });
});
