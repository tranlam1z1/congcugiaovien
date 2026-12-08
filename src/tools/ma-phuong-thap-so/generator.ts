/** Ma phương 3×3 và tháp số cộng. Ô bị che luôn tìm lại được bằng từng phép tính một. */
import { createRng, type Rng } from '@/core/rng';

/** total = parts cộng lại; total là null thì tổng là hằng số `sum`. */
type Rule = { parts: number[]; total: number | null };

export type Puzzle = { kind: 'ma-phuong' | 'thap'; values: number[]; hidden: boolean[]; sum: number; floors: number };

/** Che dần từng ô, giữ lại ô nào nếu che đi thì không suy ra được nữa. */
function hide(rng: Rng, count: number, rules: Rule[], wanted: number) {
  const hidden = Array<boolean>(count).fill(false);
  const solvable = () => {
    const unknown = [...hidden];
    for (let progress = true; progress; ) {
      progress = false;
      for (const rule of rules) {
        const cells = rule.total === null ? rule.parts : [...rule.parts, rule.total];
        const missing = cells.filter((i) => unknown[i]);
        if (missing.length === 1) {
          unknown[missing[0]!] = false;
          progress = true;
        }
      }
    }
    return !unknown.includes(true);
  };
  let done = 0;
  for (const i of rng.shuffle(hidden.map((_, i) => i))) {
    if (done >= wanted) break;
    hidden[i] = true;
    if (solvable()) done++;
    else hidden[i] = false;
  }
  return hidden;
}

const LO_SHU = [4, 9, 2, 3, 5, 7, 8, 1, 6];

export function magicSquare(rng: Rng, range: number, blanks: number): Puzzle {
  const step = rng.int(1, Math.max(1, Math.floor((range - 1) / 8)));
  const start = rng.int(1, Math.max(1, range - 8 * step));
  let base = LO_SHU;
  for (let turn = rng.int(0, 3); turn > 0; turn--) base = base.map((_, i) => base[(2 - (i % 3)) * 3 + Math.floor(i / 3)]!);
  if (rng.next() < 0.5) base = base.map((_, i) => base[Math.floor(i / 3) * 3 + 2 - (i % 3)]!);
  const values = base.map((v) => start + (v - 1) * step);
  const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const rules = lines.map((parts) => ({ parts, total: null }));
  return { kind: 'ma-phuong', values, hidden: hide(rng, 9, rules, blanks), sum: 3 * values[4]!, floors: 3 };
}

/** Ô xếp theo tầng từ đáy lên; ô trên bằng tổng hai ô ngay dưới. */
export function tower(rng: Rng, floors: number, range: number, blanks: number): Puzzle {
  // Đỉnh lớn nhất khi mọi ô đáy bằng max là max × 2^(floors−1).
  const max = Math.max(1, Math.floor(range / 2 ** (floors - 1)));
  const rows = [Array.from({ length: floors }, () => rng.int(1, max))];
  while (rows.at(-1)!.length > 1) {
    const below = rows.at(-1)!;
    rows.push(below.slice(1).map((v, i) => v + below[i]!));
  }
  const rules: Rule[] = [];
  let offset = 0;
  for (let r = 0; r < floors - 1; r++) {
    const width = floors - r;
    for (let i = 0; i < width - 1; i++) rules.push({ parts: [offset + i, offset + i + 1], total: offset + width + i });
    offset += width;
  }
  const values = rows.flat();
  return { kind: 'thap', values, hidden: hide(rng, values.length, rules, blanks), sum: 0, floors };
}

export function generate(
  { kind, floors, range, blanks, count }: { kind: 'ma-phuong' | 'thap' | 'tron'; floors: number; range: number; blanks: number; count: number },
  seed: number,
) {
  const rng = createRng(seed);
  const seen = new Set<string>();
  return Array.from({ length: count }, (_, i) => {
    const make = () =>
      kind === 'ma-phuong' || (kind === 'tron' && i % 2 === 0) ? magicSquare(rng, range, blanks) : tower(rng, floors, range, blanks);
    let puzzle = make();
    // Tránh trùng bài; miền số hẹp hết bài khác nhau thì đành lặp sau một số lần thử.
    for (let tries = 0; seen.has(JSON.stringify(puzzle)) && tries < 30; tries++) puzzle = make();
    seen.add(JSON.stringify(puzzle));
    return puzzle;
  });
}
