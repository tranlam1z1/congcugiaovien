/** Sinh nốt và đọc tên nốt. Bậc tính từ dòng kẻ dưới cùng của khuông. */
import type { Clef } from '@/core/art/music';
import { createRng } from '@/core/rng';

export const NAMES = { viet: ['Đô', 'Rê', 'Mi', 'Pha', 'Son', 'La', 'Si'], chu: ['C', 'D', 'E', 'F', 'G', 'A', 'B'] };
/** Bậc tính từ Đô giữa (0). Dòng dưới cùng: khóa Sol là Mi (2), khóa Fa là Son thấp (−10). */
const BOTTOM: Record<Clef, number> = { sol: 2, fa: -10 };
/** Khoảng bậc so với dòng dưới cùng: [thấp nhất, cao nhất]. */
export const SPANS = { 'co-ban': [0, 5], khuong: [0, 8], rong: [-2, 10] } as const;
export type Span = keyof typeof SPANS;
export const PER_ROW = 8;

export const nameOf = (step: number, clef: Clef, names: keyof typeof NAMES) =>
  NAMES[names][(((step + BOTTOM[clef]) % 7) + 7) % 7]!;

/** Các dòng nốt; hai nốt liền nhau luôn khác nhau. */
export function generate(span: Span, rows: number, seed: number) {
  const rng = createRng(seed);
  const [low, high] = SPANS[span];
  let last: number = high + 1;
  return Array.from({ length: rows }, () =>
    Array.from({ length: PER_ROW }, () => {
      let step = rng.int(low, high);
      while (step === last) step = rng.int(low, high);
      return (last = step);
    }),
  );
}
