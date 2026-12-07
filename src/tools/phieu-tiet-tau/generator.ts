/** Mẫu tiết tấu. Đơn vị độ dài là phách (nốt đen = 1). */
import { createRng, type Rng } from '@/core/rng';

export const VALUES = ['tron', 'trang', 'den', 'don', 'lang'] as const;
export type Value = (typeof VALUES)[number];
/** `don` là một cặp móc đơn nối nhau, đủ một phách. */
export const BEATS: Record<Value, number> = { tron: 4, trang: 2, den: 1, don: 1, lang: 1 };
export const LABEL: Record<Value, string> = { tron: 'Nốt tròn', trang: 'Nốt trắng', den: 'Nốt đen', don: 'Cặp móc đơn', lang: 'Lặng đen' };

function measure(rng: Rng, beats: number, values: readonly Value[]): Value[] {
  const result: Value[] = [];
  let left = beats;
  while (left > 0) {
    const fitting = values.filter((v) => BEATS[v] <= left);
    const value = fitting.length ? rng.pick(fitting) : 'den';
    result.push(value);
    left -= BEATS[value];
  }
  return result;
}

export function generate(beats: number, values: readonly Value[], measures: number, seed: number) {
  const rng = createRng(seed);
  return Array.from({ length: measures }, () => {
    const notes = measure(rng, beats, values);
    // Ô nhịp chỉ có một nốt thì không che, vì che đi sẽ có nhiều cách điền.
    return { notes, blank: notes.length > 1 ? rng.int(0, notes.length - 1) : -1 };
  });
}
