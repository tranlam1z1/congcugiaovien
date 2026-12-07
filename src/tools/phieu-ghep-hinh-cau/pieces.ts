import { createRng } from '@/core/rng';

export const MAX_SENTENCES = 20;
const MAX_PIECES = 16;

/** Cắt theo dấu "/" nếu có, không thì theo từng tiếng. Câu quá dài bị cắt bớt. */
export function piecesOf(line: string) {
  const short = line.slice(0, 90);
  return short
    .split(short.includes('/') ? '/' : ' ')
    .map((piece) => piece.trim())
    .filter(Boolean)
    .slice(0, MAX_PIECES);
}

export const sentenceOf = (pieces: string[]) => pieces.join(' ');

/** Xáo các mảnh, bảo đảm khác thứ tự đúng khi còn cách xáo khác. */
export function scramble(pieces: string[], seed: number) {
  const mixed = createRng(seed).shuffle(pieces);
  if (sentenceOf(mixed) !== sentenceOf(pieces)) return mixed;
  return [...mixed.slice(1), mixed[0]!];
}
