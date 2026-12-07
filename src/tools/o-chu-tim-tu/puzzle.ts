/**
 * Sinh bảng tìm từ ẩn và ô chữ có gợi ý. Logic thuần theo seed.
 * Mỗi ô là một chữ cái, giữ dấu tiếng Việt nếu muốn; cụm từ được viết liền.
 */
import { createRng, type Rng } from '@/core/rng';
import { removeDiacritics } from '@/core/vi/normalize';

export type Kind = 'tim-tu' | 'o-chu';
export type Level = 'de' | 'vua' | 'kho';

export const MIN_SIZE = 6;
export const MAX_SIZE = 20;
export const MAX_WORDS = 40;
const MIN_LETTERS = 2;

export type Entry = {
  /** Từ như sẽ in trong danh sách, viết hoa. */
  display: string;
  letters: string[];
  clue: string;
};

export type Rejected = { text: string; reason: string };

type Direction = readonly [dr: number, dc: number];

const STRAIGHT: Direction[] = [
  [0, 1],
  [1, 0],
];
const DIAGONAL: Direction[] = [
  [1, 1],
  [-1, 1],
];
const REVERSED: Direction[] = [...STRAIGHT, ...DIAGONAL].map(([dr, dc]) => [-dr, -dc] as const);

export const DIRECTIONS: Record<Level, Direction[]> = {
  de: STRAIGHT,
  vua: [...STRAIGHT, ...DIAGONAL],
  kho: [...STRAIGHT, ...DIAGONAL, ...REVERSED],
};

const upper = (text: string, keepMarks: boolean) =>
  (keepMarks ? text.normalize('NFC') : removeDiacritics(text)).toLocaleUpperCase('vi');

/** Chữ cái trong từng ô; bỏ khoảng trắng, gạch nối, số và dấu câu. */
export const toLetters = (text: string, keepMarks: boolean) =>
  Array.from(upper(text, keepMarks)).filter((ch) => /\p{L}/u.test(ch));

/** Mỗi dòng "từ" hoặc "từ | gợi ý". */
export function parseWords(text: string, keepMarks: boolean, size: number) {
  const entries: Entry[] = [];
  const rejected: Rejected[] = [];
  const seen = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    const [rawWord = '', ...rest] = line.split('|');
    const word = rawWord.replace(/\s+/g, ' ').trim();
    if (!word) continue;
    const letters = toLetters(word, keepMarks);
    const key = letters.join('');
    const reason =
      letters.length < MIN_LETTERS
        ? 'cần ít nhất 2 chữ cái'
        : letters.length > size
          ? `dài hơn lưới ${size} ô`
          : seen.has(key)
            ? 'trùng từ khác'
            : entries.length >= MAX_WORDS
              ? `quá ${MAX_WORDS} từ`
              : '';
    if (reason) {
      rejected.push({ text: word, reason });
      continue;
    }
    seen.add(key);
    entries.push({
      display: upper(word, keepMarks),
      letters,
      clue: rest.join('|').replace(/\s+/g, ' ').trim(),
    });
  }
  return { entries, rejected };
}

const longestFirst = (entries: Entry[]) =>
  [...entries].sort((a, b) => b.letters.length - a.letters.length);

// ---------------------------------------------------------------- Tìm từ ẩn

export type Placement = { entry: Entry; row: number; col: number; dr: number; dc: number };

export type WordSearch = {
  size: number;
  grid: string[][];
  placed: Placement[];
  /** Từ không còn chỗ trong lưới. */
  missing: Entry[];
};

export const placementCells = ({ entry, row, col, dr, dc }: Placement) =>
  entry.letters.map((_, i) => [row + dr * i, col + dc * i] as const);

const BASE_LETTERS = Array.from('ABCDEGHIKLMNOPQRSTUVXY');

export function makeWordSearch(
  entries: Entry[],
  size: number,
  level: Level,
  seed: number,
): WordSearch {
  const rng = createRng(seed);
  const grid: (string | null)[][] = Array.from({ length: size }, () => Array(size).fill(null));
  const placed: Placement[] = [];
  const missing: Entry[] = [];

  for (const entry of longestFirst(entries)) {
    const candidates: Placement[] = [];
    const n = entry.letters.length;
    for (const [dr, dc] of DIRECTIONS[level]) {
      for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
          const endRow = row + dr * (n - 1);
          const endCol = col + dc * (n - 1);
          if (endRow < 0 || endRow >= size || endCol < 0 || endCol >= size) continue;
          const fits = entry.letters.every((letter, i) => {
            const cell = grid[row + dr * i]![col + dc * i];
            return cell === null || cell === letter;
          });
          if (fits) candidates.push({ entry, row, col, dr, dc });
        }
      }
    }
    if (candidates.length === 0) {
      missing.push(entry);
      continue;
    }
    const choice = rng.pick(candidates);
    placementCells(choice).forEach(([r, c], i) => (grid[r]![c] = entry.letters[i]!));
    placed.push(choice);
  }

  // Chữ lấp chỗ trống lấy cả từ chữ trong các từ, để chữ có dấu không lộ đáp án.
  const pool = [...BASE_LETTERS, ...entries.flatMap((e) => e.letters)];
  const filled = grid.map((row) => row.map((cell) => cell ?? rng.pick(pool)));
  const order = new Map(entries.map((e, i) => [e, i]));
  placed.sort((a, b) => order.get(a.entry)! - order.get(b.entry)!);
  return { size, grid: filled, placed, missing };
}

// ---------------------------------------------------------------- Ô chữ

export type CrossWord = {
  entry: Entry;
  row: number;
  col: number;
  across: boolean;
  number: number;
};

export type Crossword = {
  width: number;
  height: number;
  /** null: ô không dùng. */
  cells: (string | null)[][];
  words: CrossWord[];
  missing: Entry[];
};

type Board = {
  size: number;
  letters: (string | null)[][];
  /** Ô đã thuộc từ hàng ngang / hàng dọc. */
  across: boolean[][];
  down: boolean[][];
  words: Omit<CrossWord, 'number'>[];
};

const ATTEMPTS = 40;
const PASSES = 3;

function newBoard(size: number): Board {
  const blank = <T>(value: T) => Array.from({ length: size }, () => Array<T>(size).fill(value));
  return { size, letters: blank(null), across: blank(false), down: blank(false), words: [] };
}

/** Số ô giao với từ đã có, hoặc -1 nếu đặt không được. */
function crossings(board: Board, letters: string[], row: number, col: number, across: boolean) {
  const { size } = board;
  const [dr, dc] = across ? [0, 1] : [1, 0];
  const at = (r: number, c: number) =>
    r >= 0 && r < size && c >= 0 && c < size ? board.letters[r]![c] : null;
  const endRow = row + dr * (letters.length - 1);
  const endCol = col + dc * (letters.length - 1);
  if (row < 0 || col < 0 || endRow >= size || endCol >= size) return -1;
  // Đầu và cuối từ phải trống để không dính liền từ khác.
  if (at(row - dr, col - dc) || at(endRow + dr, endCol + dc)) return -1;
  let count = 0;
  for (let i = 0; i < letters.length; i++) {
    const r = row + dr * i;
    const c = col + dc * i;
    const cell = board.letters[r]![c];
    if (cell) {
      const used = across ? board.across[r]![c] : board.down[r]![c];
      if (cell !== letters[i] || used) return -1;
      count++;
    } else if (at(r + dc, c + dr) || at(r - dc, c - dr)) {
      // Ô mới không được kề song song với chữ của từ khác.
      return -1;
    }
  }
  return count;
}

function place(board: Board, entry: Entry, row: number, col: number, across: boolean) {
  entry.letters.forEach((letter, i) => {
    const r = across ? row : row + i;
    const c = across ? col + i : col;
    board.letters[r]![c] = letter;
    (across ? board.across : board.down)[r]![c] = true;
  });
  board.words.push({ entry, row, col, across });
}

/** Thử ghép một từ vào ô chữ, ưu tiên chỗ giao nhiều từ nhất. */
function tryPlace(board: Board, entry: Entry, rng: Rng) {
  let best = 0;
  let options: [number, number, boolean][] = [];
  const { letters } = entry;
  for (let r = 0; r < board.size; r++) {
    for (let c = 0; c < board.size; c++) {
      const cell = board.letters[r]![c];
      if (!cell) continue;
      letters.forEach((letter, i) => {
        if (letter !== cell) return;
        for (const across of [true, false]) {
          const row = across ? r : r - i;
          const col = across ? c - i : c;
          const count = crossings(board, letters, row, col, across);
          if (count < 1 || count < best) continue;
          if (count > best) {
            best = count;
            options = [];
          }
          options.push([row, col, across]);
        }
      });
    }
  }
  if (options.length === 0) return false;
  const [row, col, across] = rng.pick(options);
  place(board, entry, row, col, across);
  return true;
}

function buildOnce(entries: Entry[], size: number, rng: Rng, strict: boolean) {
  const board = newBoard(size);
  // Lần đầu xếp từ dài trước; các lần sau xáo nhẹ thứ tự để thử cách ghép khác.
  const order = strict
    ? longestFirst(entries)
    : entries
        .map((entry) => ({ entry, key: entry.letters.length + rng.next() * 4 }))
        .sort((a, b) => b.key - a.key)
        .map(({ entry }) => entry);
  let waiting: Entry[] = [];
  const [first, ...rest] = order;
  if (first) {
    const across = rng.next() < 0.5;
    const start = Math.floor((size - first.letters.length) / 2);
    const middle = Math.floor(size / 2);
    place(board, first, across ? middle : start, across ? start : middle, across);
    waiting = rest;
  }
  // Từ chưa ghép được thử lại sau khi đã có thêm từ khác.
  for (let pass = 0; pass < PASSES && waiting.length; pass++) {
    waiting = waiting.filter((entry) => !tryPlace(board, entry, rng));
  }
  return { board, waiting };
}

function area(board: Board) {
  const rows = board.letters.flatMap((row, r) => (row.some(Boolean) ? [r] : []));
  const cols = board.letters[0]!.flatMap((_, c) =>
    board.letters.some((row) => row[c]) ? [c] : [],
  );
  return {
    top: Math.min(...rows),
    left: Math.min(...cols),
    height: rows.length ? Math.max(...rows) - Math.min(...rows) + 1 : 0,
    width: cols.length ? Math.max(...cols) - Math.min(...cols) + 1 : 0,
  };
}

/** Đánh số ô đầu từ theo thứ tự đọc; từ ngang và dọc chung ô đầu thì chung số. */
function numberWords(words: Omit<CrossWord, 'number'>[]): CrossWord[] {
  const starts = [...new Set(words.map((w) => `${w.row},${w.col}`))]
    .map((key) => key.split(',').map(Number) as [number, number])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const numbers = new Map(starts.map(([r, c], i) => [`${r},${c}`, i + 1]));
  return words
    .map((w) => ({ ...w, number: numbers.get(`${w.row},${w.col}`)! }))
    .sort((a, b) => Number(b.across) - Number(a.across) || a.number - b.number);
}

export function makeCrossword(entries: Entry[], size: number, seed: number): Crossword {
  const rng = createRng(seed);
  let best: ReturnType<typeof buildOnce> | null = null;
  let bestArea = Infinity;
  for (let attempt = 0; attempt < ATTEMPTS && entries.length; attempt++) {
    const result = buildOnce(entries, size, rng, attempt === 0);
    const { width, height } = area(result.board);
    const better =
      !best ||
      result.waiting.length < best.waiting.length ||
      (result.waiting.length === best.waiting.length && width * height < bestArea);
    if (better) {
      best = result;
      bestArea = width * height;
    }
    if (best!.waiting.length === 0 && attempt >= ATTEMPTS / 4) break;
  }
  if (!best) return { width: 0, height: 0, cells: [], words: [], missing: [] };

  const { top, left, width, height } = area(best.board);
  const cells = best.board.letters.slice(top, top + height).map((row) => row.slice(left, left + width));
  const words = numberWords(
    best.board.words.map((w) => ({ ...w, row: w.row - top, col: w.col - left })),
  );
  return { width, height, cells, words, missing: best.waiting };
}
