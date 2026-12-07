/** Xếp các hàng ngang sao cho chữ của từ khóa thẳng một cột. Logic thuần. */

export type Row = {
  letters: string[];
  clue: string;
  /** Vị trí (tính từ 0) của chữ thuộc từ khóa trong hàng. */
  key: number;
};

export type Puzzle = {
  rows: Row[];
  /** Số cột bên trái cột từ khóa và tổng số cột. */
  before: number;
  columns: number;
  errors: string[];
};

export const MAX_KEYWORD = 16;
export const MAX_LETTERS = 18;

export const lettersOf = (word: string) =>
  Array.from(word.normalize('NFC').toLocaleUpperCase('vi')).filter((c) => /[\p{L}\p{N}]/u.test(c));

export function buildPuzzle(keyword: string, text: string): Puzzle {
  const key = lettersOf(keyword).slice(0, MAX_KEYWORD);
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const errors: string[] = [];
  if (!key.length) errors.push('Nhập từ khóa.');
  if (key.length && lines.length !== key.length) {
    errors.push(`Từ khóa có ${key.length} chữ nên cần ${key.length} hàng ngang, đang có ${lines.length}.`);
  }
  const rows: Row[] = [];
  lines.slice(0, key.length).forEach((line, index) => {
    const [answer = '', ...rest] = line.split('|');
    const letters = lettersOf(answer);
    const wanted = key[index]!;
    // Chữ gần giữa hàng nhất cho ô chữ cân đối.
    const places = letters.flatMap((c, i) => (c === wanted ? [i] : []));
    places.sort((a, b) => Math.abs(a - (letters.length - 1) / 2) - Math.abs(b - (letters.length - 1) / 2));
    if (letters.length > MAX_LETTERS) {
      errors.push(`Hàng ${index + 1} dài quá ${MAX_LETTERS} chữ.`);
    } else if (places[0] === undefined) {
      errors.push(`Hàng ${index + 1} (“${answer.trim()}”) không có chữ “${wanted}”.`);
    } else {
      rows.push({ letters, clue: rest.join('|').trim(), key: places[0] });
    }
  });
  // Thiếu hàng nào thì chưa vẽ: cột từ khóa sẽ sai.
  if (rows.length !== key.length || errors.length) return { rows: [], before: 0, columns: 0, errors };
  const before = Math.max(...rows.map((r) => r.key));
  const after = Math.max(...rows.map((r) => r.letters.length - 1 - r.key));
  return { rows, before, columns: before + after + 1, errors };
}
