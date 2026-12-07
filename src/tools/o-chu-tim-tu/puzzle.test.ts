import { describe, expect, test } from 'vitest';
import {
  DIRECTIONS,
  makeCrossword,
  makeWordSearch,
  parseWords,
  placementCells,
  toLetters,
  type Crossword,
  type Level,
} from './puzzle';

const WORDS = [
  'con mèo | Con vật kêu meo meo',
  'quả táo | Quả màu đỏ, giòn',
  'trường học | Nơi em đến mỗi ngày',
  'sách | Đọc để biết thêm',
  'bút chì | Dùng để viết, tẩy được',
  'thước kẻ | Dùng để kẻ đường thẳng',
  'cái cặp | Đựng sách vở',
  'bảng | Cô viết phấn lên đây',
  'hoa hồng | Loài hoa có gai',
  'mặt trời | Chiếu sáng ban ngày',
].join('\n');

describe('parseWords', () => {
  test('giữ dấu, viết liền cụm từ, tách gợi ý', () => {
    const { entries } = parseWords('  trường  học | Nơi em đến ', true, 12);
    expect(entries).toEqual([
      {
        display: 'TRƯỜNG HỌC',
        letters: ['T', 'R', 'Ư', 'Ờ', 'N', 'G', 'H', 'Ọ', 'C'],
        clue: 'Nơi em đến',
      },
    ]);
  });

  test('bỏ dấu khi chọn, đ thành D', () => {
    expect(toLetters('Đường đi', false).join('')).toBe('DUONGDI');
  });

  test('báo từ quá ngắn, quá dài, trùng', () => {
    const { entries, rejected } = parseWords('a\nmèo\nMÈO\nabcdefghijklmnop', true, 10);
    expect(entries.map((e) => e.display)).toEqual(['MÈO']);
    expect(rejected.map((r) => r.reason)).toEqual([
      'cần ít nhất 2 chữ cái',
      'trùng từ khác',
      'dài hơn lưới 10 ô',
    ]);
  });

  test(`giới hạn ${40} từ`, () => {
    const text = Array.from({ length: 45 }, (_, i) => `từ${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`).join('\n');
    const { entries, rejected } = parseWords(text, true, 20);
    expect(entries).toHaveLength(40);
    expect(rejected).toHaveLength(5);
  });
});

describe('makeWordSearch', () => {
  const levels: Level[] = ['de', 'vua', 'kho'];

  test('1.000 lần sinh: mọi từ đã xếp đọc đúng trong lưới, đúng hướng của độ khó', () => {
    for (let seed = 1; seed <= 1000; seed++) {
      const level = levels[seed % 3]!;
      const size = 6 + (seed % 15);
      const { entries } = parseWords(WORDS, seed % 2 === 0, size);
      const puzzle = makeWordSearch(entries, size, level, seed);
      expect(puzzle.grid).toHaveLength(size);
      for (const row of puzzle.grid) {
        expect(row).toHaveLength(size);
        for (const cell of row) expect(cell).toMatch(/^\p{L}$/u);
      }
      expect(puzzle.placed.length + puzzle.missing.length).toBe(entries.length);
      for (const placement of puzzle.placed) {
        const allowed = DIRECTIONS[level].some(
          ([dr, dc]) => dr === placement.dr && dc === placement.dc,
        );
        expect(allowed).toBe(true);
        const read = placementCells(placement).map(([r, c]) => puzzle.grid[r]?.[c]);
        expect(read).toEqual(placement.entry.letters);
      }
    }
  }, 30_000);

  test('lưới đủ rộng thì xếp được hết', () => {
    const { entries } = parseWords(WORDS, true, 15);
    expect(makeWordSearch(entries, 15, 'kho', 7).missing).toEqual([]);
  });

  test('cùng seed ra cùng lưới', () => {
    const { entries } = parseWords(WORDS, true, 12);
    expect(makeWordSearch(entries, 12, 'vua', 42)).toEqual(makeWordSearch(entries, 12, 'vua', 42));
  });
});

/** Mọi dãy chữ liền nhau từ 2 ô trở lên phải đúng là một từ đã xếp. */
function checkCrossword(puzzle: Crossword) {
  const { cells, words, width, height } = puzzle;
  expect(cells).toHaveLength(height);
  const expected = new Map<string, string>();
  for (const w of words) {
    w.entry.letters.forEach((letter, i) => {
      const r = w.across ? w.row : w.row + i;
      const c = w.across ? w.col + i : w.col;
      expect(cells[r]?.[c]).toBe(letter);
    });
    expected.set(`${w.across}:${w.row},${w.col}`, w.entry.letters.join(''));
  }
  const runs = new Map<string, string>();
  for (const across of [true, false]) {
    const outer = across ? height : width;
    const inner = across ? width : height;
    for (let a = 0; a < outer; a++) {
      let start = -1;
      let text = '';
      for (let b = 0; b <= inner; b++) {
        const cell = b < inner ? (across ? cells[a]![b] : cells[b]![a]) : null;
        if (cell) {
          if (start < 0) start = b;
          text += cell;
        } else {
          if (start >= 0 && text.length >= 2) {
            runs.set(`${across}:${across ? a : start},${across ? start : a}`, text);
          }
          start = -1;
          text = '';
        }
      }
    }
  }
  expect(runs).toEqual(expected);
  // Số thứ tự tăng dần theo thứ tự đọc, từ 1.
  const numbers = [...new Set(words.map((w) => w.number))].sort((a, b) => a - b);
  expect(numbers[0]).toBe(1);
  expect(numbers.at(-1)).toBe(numbers.length);
}

describe('makeCrossword', () => {
  test('1.000 lần sinh: không có từ thừa, chữ khớp ở ô giao, vừa lưới', () => {
    for (let seed = 1; seed <= 1000; seed++) {
      const size = 8 + (seed % 13);
      const { entries } = parseWords(WORDS, seed % 2 === 0, size);
      const puzzle = makeCrossword(entries, size, seed);
      expect(puzzle.width).toBeLessThanOrEqual(size);
      expect(puzzle.height).toBeLessThanOrEqual(size);
      expect(puzzle.words.length + puzzle.missing.length).toBe(entries.length);
      checkCrossword(puzzle);
    }
  }, 30_000);

  test('lưới 15 ô ghép được gần hết bộ mẫu', () => {
    const { entries } = parseWords(WORDS, true, 15);
    const puzzle = makeCrossword(entries, 15, 3);
    expect(puzzle.missing.length).toBeLessThanOrEqual(1);
  });

  test('từ không có chữ chung thì báo không ghép được', () => {
    const { entries } = parseWords('mèo\nxyz', true, 10);
    const puzzle = makeCrossword(entries, 10, 1);
    expect(puzzle.words).toHaveLength(1);
    expect(puzzle.missing).toHaveLength(1);
  });

  test('danh sách rỗng', () => {
    expect(makeCrossword([], 10, 1)).toEqual({
      width: 0,
      height: 0,
      cells: [],
      words: [],
      missing: [],
    });
  });
});
