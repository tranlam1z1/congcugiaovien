/** Dãy quy luật: dãy số, dãy hình, dãy màu. Logic thuần theo seed. */
import { createRng, type Rng } from '@/core/rng';

export const KINDS = ['cong', 'tru', 'nhan', 'hinh', 'mau'] as const;
export type Kind = (typeof KINDS)[number];

export const KIND_LABEL: Record<Kind, string> = {
  cong: 'Dãy số cộng đều',
  tru: 'Dãy số trừ đều',
  nhan: 'Dãy số nhân đều',
  hinh: 'Dãy hình lặp lại',
  mau: 'Dãy màu lặp lại',
};

export const CYCLES = ['AB', 'ABC', 'AAB'] as const;
export type Cycle = (typeof CYCLES)[number];

export const COLORS = [
  { name: 'đỏ', value: '#e03131' },
  { name: 'vàng', value: '#ffd43b' },
  { name: 'xanh dương', value: '#1c7ed6' },
  { name: 'xanh lá', value: '#37b24d' },
];

export type Row = {
  kind: Kind;
  /** Số, hoặc chỉ số hình/màu. */
  items: number[];
  blanks: number[];
};

function numbers(rng: Rng, kind: Kind, range: number) {
  const length = 6;
  if (kind === 'nhan') {
    const factor = range >= 100 ? rng.int(2, 3) : 2;
    const length2 = range < 50 ? 4 : 5;
    const start = rng.int(1, Math.max(1, Math.floor(range / factor ** (length2 - 1))));
    return Array.from({ length: length2 }, (_, i) => start * factor ** i);
  }
  const step = rng.int(1, Math.max(1, Math.floor(range / (length * 1.5))));
  const start = rng.int(0, range - step * (length - 1));
  const up = Array.from({ length }, (_, i) => start + i * step);
  return kind === 'tru' ? up.reverse() : up;
}

function makeRow(rng: Rng, kind: Kind, range: number, cycles: readonly Cycle[]): Row {
  if (kind === 'hinh' || kind === 'mau') {
    const cycle = rng.pick(cycles);
    const choices = rng.shuffle(Array.from({ length: kind === 'hinh' ? 6 : COLORS.length }, (_, i) => i));
    const unit = [...cycle].map((letter) => choices['ABC'.indexOf(letter)]!);
    // Hai ô trống ở cuối: phần đã cho đủ ít nhất hai chu kì.
    return { kind, items: Array.from({ length: 8 }, (_, i) => unit[i % unit.length]!), blanks: [6, 7] };
  }
  const items = numbers(rng, kind, range);
  const last = items.length - 1;
  // Luôn còn ba số đầu hoặc ba số cuối liền nhau để tìm ra quy luật.
  const blanks = rng.pick([[last - 1, last], [0, 1], [3, last]]).filter((i, at, all) => all.indexOf(i) === at);
  return { kind, items, blanks: items.length < 5 ? [last] : blanks };
}

export function generate(kinds: readonly Kind[], count: number, range: number, cycles: readonly Cycle[], seed: number) {
  const rng = createRng(seed);
  const order = rng.shuffle(kinds);
  const seen = new Set<string>();
  return Array.from({ length: count }, (_, i) => {
    const make = () => makeRow(rng, order[i % order.length]!, range, cycles);
    let row = make();
    // Tránh trùng câu; dạng hẹp hết câu khác nhau thì đành lặp sau một số lần thử.
    for (let tries = 0; seen.has(JSON.stringify(row)) && tries < 30; tries++) row = make();
    seen.add(JSON.stringify(row));
    return row;
  });
}
