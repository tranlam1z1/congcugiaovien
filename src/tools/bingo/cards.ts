/** Sinh thẻ bingo: mỗi thẻ một bộ mục xáo khác nhau. Logic thuần. */
import { linesOf } from '@/core/options';
import { createRng } from '@/core/rng';

export const SOURCES = ['so', 'tu', 'phep-tinh'] as const;
export type Source = (typeof SOURCES)[number];

/** `label` in trên thẻ, `call` là câu giáo viên đọc. */
export type Item = { label: string; call: string };

export function itemsOf(source: Source, from: number, to: number, words: string, seed: number): Item[] {
  if (source === 'tu') {
    const unique = [...new Set(linesOf(words).map((w) => w.slice(0, 30)))];
    return unique.slice(0, 200).map((w) => ({ label: w, call: w }));
  }
  const numbers = Array.from({ length: Math.max(0, Math.min(200, to - from + 1)) }, (_, i) => from + i);
  if (source === 'so') return numbers.map((n) => ({ label: String(n), call: String(n) }));
  const rng = createRng(seed);
  // Ô ghi kết quả, giáo viên đọc phép tính.
  return numbers.map((n) => {
    const factors = Array.from({ length: 8 }, (_, i) => i + 2).filter((d) => n % d === 0 && n / d > 1 && n / d <= 10);
    const roll = rng.next();
    let call: string;
    if (factors.length && roll < 0.4) {
      const d = rng.pick(factors);
      call = `${d} × ${n / d}`;
    } else if (n > 1 && roll < 0.7) {
      const a = rng.int(1, n - 1);
      call = `${a} + ${n - a}`;
    } else {
      const b = rng.int(1, 10);
      call = `${n + b} − ${b}`;
    }
    return { label: String(n), call };
  });
}

export const cellsNeeded = (size: number, free: boolean) => size * size - (free && size % 2 ? 1 : 0);

/** null là ô FREE. */
export function makeCards(items: Item[], size: number, free: boolean, count: number, seed: number) {
  const need = cellsNeeded(size, free);
  if (items.length < need) return [];
  const rng = createRng(seed);
  const seen = new Set<string>();
  const cards: (string | null)[][] = [];
  for (let tries = 0; cards.length < count && tries < count * 50; tries++) {
    const chosen: (string | null)[] = rng.shuffle(items).slice(0, need).map((i) => i.label);
    const key = chosen.join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    if (free && size % 2) chosen.splice((size * size - 1) / 2, 0, null);
    cards.push(chosen);
  }
  return cards;
}
