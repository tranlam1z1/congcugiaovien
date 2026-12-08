import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { buildPuzzle, lettersOf } from './puzzle';

const LETTERS = ['A', 'Ă', 'Â', 'B', 'Đ', 'Ê', 'N', 'Ơ', 'Ư'];

describe('buildPuzzle', () => {
  it('chữ từ khóa thẳng một cột trên 1.000 bộ ngẫu nhiên', () => {
    const rng = createRng(7);
    for (let i = 0; i < 1000; i++) {
      const key = Array.from({ length: rng.int(1, 16) }, () => rng.pick(LETTERS));
      const words = key.map((letter) => {
        const word = Array.from({ length: rng.int(0, 8) }, () => rng.pick(LETTERS));
        word.splice(rng.int(0, word.length), 0, letter);
        return word.join('');
      });
      const puzzle = buildPuzzle(key.join(''), words.map((w) => `${w.toLowerCase()} | gợi ý`).join('\n'));
      expect(puzzle.errors).toEqual([]);
      puzzle.rows.forEach((row, r) => {
        expect(row.letters.join('')).toBe(words[r]);
        expect(row.letters[row.key]).toBe(key[r]);
        expect(puzzle.before - row.key).toBeGreaterThanOrEqual(0);
        expect(puzzle.before - row.key + row.letters.length).toBeLessThanOrEqual(puzzle.columns);
      });
    }
  });

  it('báo lỗi và không vẽ khi thiếu hàng hoặc thiếu chữ', () => {
    expect(buildPuzzle('AB', 'ca | x')).toMatchObject({ rows: [], errors: [expect.stringContaining('cần 2 hàng')] });
    expect(buildPuzzle('Z', 'ca | x')).toMatchObject({ rows: [], errors: [expect.stringContaining('không có chữ')] });
    expect(buildPuzzle('', '')).toMatchObject({ rows: [], errors: ['Nhập từ khóa.'] });
  });

  it('giữ dấu tiếng Việt, bỏ khoảng trắng', () => {
    expect(lettersOf('bàn ghế')).toEqual(['B', 'À', 'N', 'G', 'H', 'Ế']);
  });
});
