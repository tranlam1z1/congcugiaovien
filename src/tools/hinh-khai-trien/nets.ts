/** Hình khai triển theo mm thật: nét cắt liền, nét gấp đứt, mép dán hình thang. */
export type Point = [number, number];
export type Net = {
  cut: Point[][];
  fold: Point[][];
  circles: { x: number; y: number; r: number }[];
};

export const SOLIDS = ['lap-phuong', 'hop', 'tru', 'non', 'lang-tru', 'chop'] as const;
export type Solid = (typeof SOLIDS)[number];

const TAB = 7;

/** Mép dán phía ngoài cạnh a→b (hình nằm bên phải khi đi từ a đến b, trục y hướng xuống). */
function tab(a: Point, b: Point): Point[] {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ux = (b[0] - a[0]) / length;
  const uy = (b[1] - a[1]) / length;
  const h = Math.min(TAB, length / 3);
  const at = (along: number, out: number): Point => [a[0] + ux * along + uy * out, a[1] + uy * along - ux * out];
  return [a, at(h, h), at(length - h, h), b];
}

/** Hộp chữ nhật dài a, rộng b, cao c: bốn mặt bên xếp ngang, nắp và đáy ở mặt đầu. */
function box(a: number, b: number, c: number): Net {
  const xs = [0, a, a + b, 2 * a + b, 2 * a + 2 * b];
  const cut: Point[][] = [
    // Mép dán bên phải khép vòng.
    tab([xs[4]!, 0], [xs[4]!, c]),
    [[0, 0], [0, c]],
    [[0, 0], [0, -b]],
    [[a, -b], [a, 0]],
    tab([0, -b], [a, -b]),
    [[0, c], [0, c + b]],
    [[a, c + b], [a, c]],
    tab([a, c + b], [0, c + b]),
  ];
  for (let i = 1; i < 4; i++) {
    cut.push(tab([xs[i]!, 0], [xs[i + 1]!, 0]), tab([xs[i + 1]!, c], [xs[i]!, c]));
  }
  const fold: Point[][] = [
    [[0, 0], [xs[4]!, 0]],
    [[0, c], [xs[4]!, c]],
    ...xs.slice(1).map((x): Point[] => [[x, 0], [x, c]]),
    [[0, -b], [a, -b]],
    [[0, c + b], [a, c + b]],
  ];
  return { cut, fold, circles: [] };
}

function teeth(from: number, to: number, y: number, out: number): Point[] {
  const count = Math.max(4, Math.round((to - from) / 8));
  const step = (to - from) / count;
  const points: Point[] = [[from, y]];
  for (let i = 0; i < count; i++) points.push([from + (i + 0.5) * step, y + out], [from + (i + 1) * step, y]);
  return points;
}

/** Hai đáy đặt cạnh nhau phía dưới để vừa tờ A4 ngang. */
function cylinder(r: number, h: number): Net {
  const w = 2 * Math.PI * r;
  return {
    cut: [teeth(0, w, 0, -5), teeth(0, w, h, 5), [[0, 0], [0, h]], tab([w, 0], [w, h])],
    fold: [[[0, 0], [w, 0]], [[0, h], [w, h]], [[w, 0], [w, h]]],
    circles: [
      { x: r, y: h + 6 + r, r },
      { x: w - r, y: h + 6 + r, r },
    ],
  };
}

function cone(r: number, slant: number): Net {
  const sweep = (2 * Math.PI * r) / slant;
  const at = (angle: number): Point => [Math.sin(angle) * slant, Math.cos(angle) * slant];
  const arc = Array.from({ length: 61 }, (_, i) => at(-sweep / 2 + (sweep * i) / 60));
  const end = arc.at(-1)!;
  return {
    cut: [[[0, 0], arc[0]!], arc, tab([0, 0], end).reverse()],
    fold: [[[0, 0], end]],
    circles: [{ x: 0, y: slant + r, r }],
  };
}

/** Lăng trụ tam giác đều cạnh a, dài h. */
function prism(a: number, h: number): Net {
  const t = (a * Math.sqrt(3)) / 2;
  return {
    cut: [
      [[0, 0], [0, h]],
      tab([3 * a, 0], [3 * a, h]),
      [[a, 0], [1.5 * a, -t], [2 * a, 0]],
      [[a, h], [1.5 * a, h + t], [2 * a, h]],
      tab([0, 0], [a, 0]),
      tab([2 * a, 0], [3 * a, 0]),
      tab([a, h], [0, h]),
      tab([3 * a, h], [2 * a, h]),
    ],
    fold: [[[0, 0], [3 * a, 0]], [[0, h], [3 * a, h]], [[a, 0], [a, h]], [[2 * a, 0], [2 * a, h]], [[3 * a, 0], [3 * a, h]]],
    circles: [],
  };
}

/** Chóp tứ giác đều cạnh đáy a, đường cao mặt bên h. */
function pyramid(a: number, h: number): Net {
  const corners: Point[] = [[0, 0], [a, 0], [a, a], [0, a]];
  const apexes: Point[] = [[a / 2, -h], [a + h, a / 2], [a / 2, a + h], [-h, a / 2]];
  const cut: Point[][] = [];
  corners.forEach((corner, i) => {
    const next = corners[(i + 1) % 4]!;
    cut.push([corner, apexes[i]!]);
    // Ba mặt có mép dán, mặt cuối chỉ cắt thẳng.
    cut.push(i < 3 ? tab(apexes[i]!, next) : [apexes[i]!, next]);
  });
  return { cut, fold: [[...corners, [0, 0]]], circles: [] };
}

/** Kích thước vào tính bằng mm. */
export function makeNet(solid: Solid, a: number, b: number, c: number): Net {
  switch (solid) {
    case 'lap-phuong':
      return box(a, a, a);
    case 'hop':
      return box(a, b, c);
    case 'tru':
      return cylinder(a, c);
    case 'non':
      return cone(a, Math.max(c, a * 1.3));
    case 'lang-tru':
      return prism(a, c);
    case 'chop':
      return pyramid(a, Math.max(c, a * 0.7));
  }
}

export function bounds({ cut, circles }: Net) {
  const points: Point[] = [...cut.flat(), ...circles.flatMap(({ x, y, r }): Point[] => [[x - r, y - r], [x + r, y + r]])];
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}
