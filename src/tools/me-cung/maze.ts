/** Mê cung "hoàn hảo": giữa hai ô bất kỳ có đúng một đường đi. Logic thuần theo seed. */
import { createRng, type Rng } from '@/core/rng';

export type Point = [number, number];
type Wall = { cells: [number, number]; points: Point[] };

export type Maze = {
  /** Bề rộng và cao của khung vẽ (đơn vị ô), gồm lề đặt hình. */
  width: number;
  height: number;
  walls: Point[][];
  path: Point[];
  start: Point;
  goal: Point;
};

/** Đào đường theo chiều sâu; trả về các cặp đã thông và đường từ `from` đến `to`. */
function carve(rng: Rng, neighbours: number[][], from: number, to: number) {
  const parent = new Map<number, number>([[from, -1]]);
  const stack = [from];
  while (stack.length) {
    const cell = stack.at(-1)!;
    const free = neighbours[cell]!.filter((next) => !parent.has(next));
    if (!free.length) {
      stack.pop();
      continue;
    }
    const next = rng.pick(free);
    parent.set(next, cell);
    stack.push(next);
  }
  const path: number[] = [];
  for (let cell = to; cell !== -1; cell = parent.get(cell)!) path.unshift(cell);
  return { open: (a: number, b: number) => parent.get(a) === b || parent.get(b) === a, path };
}

function build(rng: Rng, count: number, walls: Wall[], from: number, to: number) {
  const neighbours: number[][] = Array.from({ length: count }, () => []);
  for (const { cells: [a, b] } of walls) {
    neighbours[a]!.push(b);
    neighbours[b]!.push(a);
  }
  const { open, path } = carve(rng, neighbours, from, to);
  return { path, walls: walls.filter(({ cells }) => !open(...cells)).map((wall) => wall.points) };
}

const MARGIN = (n: number) => Math.max(1.2, n * 0.12);

export function squareMaze(n: number, seed: number): Maze {
  const m = MARGIN(n);
  const at = (x: number, y: number): Point => [x + m, y + m];
  const inner: Wall[] = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (x < n - 1) inner.push({ cells: [y * n + x, y * n + x + 1], points: [at(x + 1, y), at(x + 1, y + 1)] });
      if (y < n - 1) inner.push({ cells: [y * n + x, (y + 1) * n + x], points: [at(x, y + 1), at(x + 1, y + 1)] });
    }
  }
  const { walls, path } = build(createRng(seed), n * n, inner, 0, n * n - 1);
  const start: Point = at(0.5, -m / 2);
  const goal: Point = at(n - 0.5, n + m / 2);
  return {
    width: n + 2 * m,
    height: n + 2 * m,
    // Viền ngoài hở ở ô đầu (phía trên) và ô cuối (phía dưới).
    walls: [...walls, [at(1, 0), at(n, 0), at(n, n)], [at(n - 1, n), at(0, n), at(0, 0)]],
    path: [start, ...path.map((cell) => at((cell % n) + 0.5, Math.floor(cell / n) + 0.5)), goal],
    start,
    goal,
  };
}

/** `size` là số ô theo đường kính; vào từ ngoài, đích ở giữa. */
export function circleMaze(size: number, seed: number): Maze {
  const rings = Math.max(3, Math.round(size / 2));
  const counts = [1, 6];
  for (let r = 2; r < rings; r++) {
    const previous = counts[r - 1]!;
    counts.push((2 * Math.PI * r) / previous > 1.8 ? previous * 2 : previous);
  }
  const first = counts.map((_, r) => counts.slice(0, r).reduce((a, b) => a + b, 0));
  const m = MARGIN(rings * 2);
  const centre = rings + m;
  const at = (radius: number, turn: number): Point => {
    const angle = turn * 2 * Math.PI - Math.PI / 2;
    return [centre + Math.cos(angle) * radius, centre + Math.sin(angle) * radius];
  };
  const arc = (radius: number, from: number, to: number) => {
    const steps = Math.max(1, Math.ceil((to - from) * 90));
    return Array.from({ length: steps + 1 }, (_, i) => at(radius, from + ((to - from) * i) / steps));
  };

  const inner: Wall[] = [];
  for (let r = 1; r < rings; r++) {
    const n = counts[r]!;
    const ratio = n / counts[r - 1]!;
    for (let i = 0; i < n; i++) {
      const cell = first[r]! + i;
      inner.push({ cells: [cell, first[r]! + ((i + 1) % n)], points: [at(r, (i + 1) / n), at(r + 1, (i + 1) / n)] });
      const parent = r === 1 ? 0 : first[r - 1]! + Math.floor(i / ratio);
      inner.push({ cells: [cell, parent], points: arc(r, i / n, (i + 1) / n) });
    }
  }
  const total = counts.reduce((a, b) => a + b, 0);
  const outer = counts[rings - 1]!;
  const { walls, path } = build(createRng(seed), total, inner, first[rings - 1]!, 0);
  const centreOf = (cell: number): Point => {
    if (cell === 0) return at(0, 0);
    const r = first.findLastIndex((start) => start <= cell);
    return at(r + 0.5, (cell - first[r]! + 0.5) / counts[r]!);
  };
  const start = at(rings + m / 2, 0.5 / outer);
  return {
    width: centre * 2,
    height: centre * 2,
    walls: [...walls, arc(rings, 1 / outer, 1)],
    path: [start, ...path.map(centreOf)],
    start,
    goal: at(0, 0),
  };
}

export type MathCell = { text: string; correct: boolean };

/**
 * Mê cung phép tính: đi từ ô trên trái đến ô dưới phải qua các ô tính đúng.
 * Đường đúng không chạm lại chính nó nên chỉ có một lời giải.
 */
export function mathMaze(columns: number, rows: number, range: number, seed: number) {
  const rng = createRng(seed);
  const total = columns * rows;
  const goal = total - 1;
  const around = (cell: number) => {
    const x = cell % columns;
    return [x > 0 ? cell - 1 : -1, x < columns - 1 ? cell + 1 : -1, cell - columns, cell + columns].filter(
      (next) => next >= 0 && next < total,
    );
  };
  const path = [0];
  const walk = (): boolean => {
    const cell = path.at(-1)!;
    if (cell === goal) return true;
    for (const next of rng.shuffle(around(cell))) {
      // Ô mới chỉ được kề ô vừa đi, không kề đoạn đường cũ.
      if (path.includes(next) || around(next).some((c) => c !== cell && path.includes(c))) continue;
      path.push(next);
      if (walk()) return true;
      path.pop();
    }
    return false;
  };
  walk();
  const cells: MathCell[] = Array.from({ length: total }, (_, i) => {
    const correct = path.includes(i);
    const plus = rng.next() < 0.5;
    const big = rng.int(2, range);
    const small = rng.int(1, big - 1);
    const [a, b, result] = plus ? [small, big - small, big] : [big, small, big - small];
    let shown = result;
    while (!correct && (shown === result || shown < 0)) shown = result + rng.int(-3, 3);
    return { text: `${a} ${plus ? '+' : '−'} ${b} = ${shown}`, correct };
  });
  return { cells, path };
}
