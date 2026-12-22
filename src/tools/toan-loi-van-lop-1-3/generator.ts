/** Toán lời văn từ mẫu đề có biến (PRD 4.1). Đề do công cụ tự viết, không chép sách. */
import { createRng, type Rng } from '@/core/rng';

export const KINDS = ['them', 'bot', 'nhieu-hon', 'it-hon', 'gap', 'giam', 'chia-deu'] as const;
export type Kind = (typeof KINDS)[number];

export const KIND_LABEL: Record<Kind, string> = {
  them: 'Thêm vào, gộp lại',
  bot: 'Bớt đi, còn lại',
  'nhieu-hon': 'Nhiều hơn',
  'it-hon': 'Ít hơn',
  gap: 'Gấp lên một số lần',
  giam: 'Giảm đi một số lần',
  'chia-deu': 'Chia đều',
};

export type Grade = 1 | 2 | 3;

/** Dạng phù hợp từng lớp. */
export const GRADE_KINDS: Record<Grade, readonly Kind[]> = {
  1: ['them', 'bot'],
  2: ['them', 'bot', 'nhieu-hon', 'it-hon', 'chia-deu'],
  3: KINDS,
};

const NAMES = [
  'An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hà', 'Hải', 'Hoa', 'Khang', 'Lan', 'Linh', 'Mai', 'Minh',
  'Nam', 'Ngọc', 'Phúc', 'Quân', 'Thảo', 'Trang', 'Vy',
];

/** [đơn vị đếm, tên đồ vật] */
const THINGS: [string, string][] = [
  ['quả', 'táo'], ['quả', 'cam'], ['cái', 'kẹo'], ['cái', 'bánh'], ['quyển', 'vở'],
  ['cây', 'bút chì'], ['bông', 'hoa'], ['viên', 'bi'], ['con', 'tem'], ['tờ', 'giấy màu'],
  ['quả', 'bóng bay'], ['nhãn', 'vở'], ['cái', 'thuyền giấy'], ['hạt', 'vòng'],
];

export type Problem = {
  text: string;
  /** Câu trả lời trong bài giải. */
  statement: string;
  calculation: string;
  result: number;
  unit: string;
};

export const answerOf = ({ statement, calculation, result, unit }: Problem) =>
  `${statement}: ${calculation} = ${result} (${unit}). Đáp số: ${result} ${unit}.`;

function make(rng: Rng, kind: Kind, grade: Grade, range: number): Problem {
  const [name, friend] = rng.shuffle(NAMES) as [string, string];
  const [unit, thing] = rng.pick(THINGS);
  const what = `${unit} ${thing}`;
  const small = () => rng.int(2, grade === 3 ? 9 : 5);

  switch (kind) {
    case 'them': {
      const a = rng.int(2, range - 2);
      const b = rng.int(1, range - a);
      const text = rng.pick([
        `${name} có ${a} ${what}. ${friend} cho ${name} thêm ${b} ${what}. Hỏi ${name} có tất cả bao nhiêu ${what}?`,
        `${name} có ${a} ${what}, ${friend} có ${b} ${what}. Hỏi cả hai bạn có bao nhiêu ${what}?`,
      ]);
      const both = text.includes('cả hai');
      return {
        text,
        statement: both ? `Số ${thing} cả hai bạn có là` : `Số ${thing} ${name} có tất cả là`,
        calculation: `${a} + ${b}`,
        result: a + b,
        unit,
      };
    }
    case 'bot': {
      const a = rng.int(3, range);
      const b = rng.int(1, a - 1);
      return {
        text: rng.pick([
          `${name} có ${a} ${what}. ${name} cho ${friend} ${b} ${what}. Hỏi ${name} còn lại bao nhiêu ${what}?`,
          `Trong hộp của ${name} có ${a} ${what}. ${name} đã lấy ra ${b} ${what}. Hỏi trong hộp còn lại bao nhiêu ${what}?`,
        ]),
        statement: `Số ${thing} còn lại là`,
        calculation: `${a} − ${b}`,
        result: a - b,
        unit,
      };
    }
    case 'nhieu-hon': {
      const a = rng.int(2, range - 2);
      const b = rng.int(1, range - a);
      return {
        text: `${name} có ${a} ${what}. ${friend} có nhiều hơn ${name} ${b} ${what}. Hỏi ${friend} có bao nhiêu ${what}?`,
        statement: `Số ${thing} ${friend} có là`,
        calculation: `${a} + ${b}`,
        result: a + b,
        unit,
      };
    }
    case 'it-hon': {
      const a = rng.int(3, range);
      const b = rng.int(1, a - 1);
      return {
        text: `${name} có ${a} ${what}. ${friend} có ít hơn ${name} ${b} ${what}. Hỏi ${friend} có bao nhiêu ${what}?`,
        statement: `Số ${thing} ${friend} có là`,
        calculation: `${a} − ${b}`,
        result: a - b,
        unit,
      };
    }
    case 'gap': {
      const k = small();
      const a = rng.int(3, Math.max(3, Math.floor(range / k)));
      return {
        text: `${name} có ${a} ${what}. Số ${thing} của ${friend} gấp ${k} lần số ${thing} của ${name}. Hỏi ${friend} có bao nhiêu ${what}?`,
        statement: `Số ${thing} ${friend} có là`,
        calculation: `${a} × ${k}`,
        result: a * k,
        unit,
      };
    }
    case 'giam': {
      const k = small();
      const q = rng.int(2, Math.max(2, Math.floor(range / k)));
      return {
        text: `${name} có ${k * q} ${what}. Số ${thing} của ${friend} bằng số ${thing} của ${name} giảm đi ${k} lần. Hỏi ${friend} có bao nhiêu ${what}?`,
        statement: `Số ${thing} ${friend} có là`,
        calculation: `${k * q} : ${k}`,
        result: q,
        unit,
      };
    }
    case 'chia-deu': {
      const k = small();
      const q = rng.int(2, Math.min(grade === 2 ? 10 : 60, Math.max(2, Math.floor(range / k))));
      return {
        text: `${name} chia đều ${k * q} ${what} cho ${k} bạn. Hỏi mỗi bạn được bao nhiêu ${what}?`,
        statement: `Số ${thing} mỗi bạn được là`,
        calculation: `${k * q} : ${k}`,
        result: q,
        unit,
      };
    }
  }
}

/** Mẫu admin thêm: "đề | câu trả lời", dùng số của bài vừa sinh nên đáp án luôn đúng. */
function fromTemplate(rng: Rng, template: string, problem: Problem): Problem {
  const [name, friend] = rng.shuffle(NAMES) as [string, string];
  const [unit, thing] = rng.pick(THINGS);
  const [a = '', b = ''] = problem.calculation.split(/ [+−×:] /);
  const values: Record<string, string> = { tên: name, bạn: friend, a, b, vật: `${unit} ${thing}` };
  const fill = (text: string) => text.trim().replace(/\{(tên|bạn|a|b|vật)\}/g, (_, key: string) => values[key]!);
  const [text = '', statement = ''] = template.normalize('NFC').split('|');
  return { ...problem, text: fill(text), statement: fill(statement) || 'Kết quả là', unit };
}

export function generate(
  kinds: readonly Kind[],
  count: number,
  grade: Grade,
  range: number,
  seed: number,
  templates: Record<string, string[]> = {},
): Problem[] {
  const rng = createRng(seed);
  const order = rng.shuffle(kinds);
  const seen = new Set<string>();
  const problems: Problem[] = [];
  for (let tries = 0; problems.length < count && tries < count * 30; tries++) {
    const kind = order[problems.length % order.length]!;
    const made = make(rng, kind, grade, range);
    const extra = templates[kind];
    // Có mẫu thêm thì khoảng một nửa số bài dùng mẫu đó.
    const problem = extra?.length && rng.int(0, 1) ? fromTemplate(rng, rng.pick(extra), made) : made;
    const key = `${problem.calculation} ${problem.unit}`;
    if (seen.has(key)) continue;
    seen.add(key);
    problems.push(problem);
  }
  return problems;
}
