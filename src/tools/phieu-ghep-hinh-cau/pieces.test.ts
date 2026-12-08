import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { piecesOf, scramble, sentenceOf } from './pieces';

describe('ghép câu', () => {
  it('xáo đủ mảnh và khác câu đúng trên 1.000 seed', () => {
    const rng = createRng(2);
    for (let seed = 0; seed < 1000; seed++) {
      const pieces = Array.from({ length: rng.int(2, 10) }, () => rng.pick(['em', 'đi', 'học', 'vui']));
      const mixed = scramble(pieces, seed);
      expect([...mixed].sort()).toEqual([...pieces].sort());
      if (new Set(pieces).size > 1) expect(sentenceOf(mixed)).not.toBe(sentenceOf(pieces));
    }
  });

  it('cắt theo "/" nếu có, không thì theo tiếng', () => {
    expect(piecesOf('Em yêu / mái trường')).toEqual(['Em yêu', 'mái trường']);
    expect(piecesOf(' Em  yêu mẹ ')).toEqual(['Em', 'yêu', 'mẹ']);
  });

  it('cùng seed ra cùng thứ tự', () => {
    const pieces = piecesOf('Chú mèo nằm ngủ bên cửa sổ');
    expect(scramble(pieces, 3)).toEqual(scramble(pieces, 3));
    expect(scramble(pieces, 3)).not.toEqual(scramble(pieces, 4));
  });
});
