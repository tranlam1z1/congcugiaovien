/**
 * Mức độ theo tuần 1–35 (PRD 4.1), bám trình tự chung của GDPT 2018, không theo bộ sách nào.
 * Dùng cho cả phiếu lớp 1–2 và lớp 3–4.
 */
import { createRng } from '@/core/rng';
import { generate as mathQuestions, type MathConfig } from '../phieu-toan/generator';
import { generate as advancedSections, type Kind as AdvancedKind } from '../phieu-toan-lop-4-5/generator';
import { generate as wordProblems, KINDS as WORD_KINDS, type Kind as WordKind } from '../toan-loi-van-lop-1-3/generator';

export type WeekGrade = 1 | 2 | 3 | 4;
export const WEEKS = 35;

type Basic = Pick<MathConfig, 'ops' | 'range' | 'table'>;

function basicFor(grade: 1 | 2 | 3, week: number): Basic {
  const addSub = (range: Basic['range']): Basic => ({ ops: ['add', 'sub'], range, table: 'none' });
  const tables = (table: Basic['table']): Basic => ({ ops: ['mul', 'div'], range: 100, table });
  if (grade === 1) return addSub(week <= 14 ? 10 : week <= 24 ? 20 : 100);
  if (grade === 2) return week <= 8 ? addSub(20) : week <= 18 ? addSub(100) : week <= 26 ? tables('2-5') : addSub(1000);
  if (week <= 8) return tables('2-5');
  if (week <= 18) return tables('6-9');
  return { ops: ['add', 'sub', 'mul', 'div'], range: 1000, table: 'none' };
}

/** Lớp 1 chưa học cộng, trừ có nhớ trong phạm vi 100. */
const noCarry = (op: string, a: number, b: number) =>
  op === 'add' ? (a % 10) + (b % 10) < 10 : a % 10 >= b % 10;

/** Dạng toán lời văn admin đặt cho tuần, viết "them, bot"; bỏ dạng lạ. */
export const parseWordKinds = (text = ''): WordKind[] => {
  const names = text.split(',').map((name) => name.trim());
  return WORD_KINDS.filter((kind) => names.includes(kind));
};

export function weeklyMath(grade: WeekGrade, week: number, seed: number, override: WordKind[] = []) {
  const rng = createRng(seed);
  const pick = (kinds: WordKind[], level: 1 | 2 | 3, range: number) =>
    wordProblems(override.length ? override : kinds, 2, level, range, rng.int(1, 1e9));

  if (grade === 4) {
    const kinds: AdvancedKind[] =
      week <= 10 ? ['cong-tru', 'don-vi'] : week <= 20 ? ['nhan', 'chia'] : week <= 27 ? ['rut-gon', 'quy-dong'] : ['phan-so', 'tim-x'];
    return {
      calculations: [],
      comparisons: [],
      sections: advancedSections(kinds, 4, 4, rng.int(1, 1e9)),
      problems: pick(['nhieu-hon', 'it-hon', 'gap', 'giam', 'chia-deu'], 3, 1000),
    };
  }

  const basic = basicFor(grade, week);
  const config: MathConfig = { ...basic, form: 'ngang', compareExpressions: false, count: 60 };
  const strict = grade === 1 && basic.range === 100;
  const calculations = mathQuestions(config, rng.int(1, 1e9))
    .filter((q) => q.kind === 'calc' && (!strict || noCarry(q.op, q.a, q.b)))
    .slice(0, 12);
  const comparisons = mathQuestions(
    { ...config, form: 'so-sanh', count: 6, range: grade === 1 ? basic.range : grade === 2 ? 100 : 1000 },
    rng.int(1, 1e9),
  );
  const problems =
    grade === 1
      ? pick(['them', 'bot'], 1, week <= 14 ? 10 : 20)
      : grade === 2
        ? pick(['them', 'bot', 'nhieu-hon', 'it-hon'], 2, week <= 8 ? 20 : 100)
        : pick(['nhieu-hon', 'it-hon', 'gap', 'giam', 'chia-deu'], 3, week <= 18 ? 100 : 1000);
  return { calculations, comparisons, sections: [], problems };
}

/** Thêm chỗ điền kết quả, trừ khi đề đã có chỗ chấm hoặc là đẳng thức (tìm x). */
export const withBlank = (text: string) => (/[…=]/.test(text) ? text : `${text} = ……`);

/** Lớp 1: [từ còn thiếu chữ, chữ đúng]. */
export const SPELLING: [string, string][] = [
  ['con …á', 'c'], ['…éo co', 'k'], ['…ì lạ', 'k'], ['…à rốt', 'c'], ['…ể chuyện', 'k'], ['…ổng trường', 'c'],
  ['nhà …a', 'g'], ['…i nhớ', 'gh'], ['…ế gỗ', 'gh'], ['…à trống', 'g'], ['…é thăm', 'gh'], ['…ỗ lim', 'g'],
  ['…ôi nhà', 'ng'], ['…e nhạc', 'ngh'], ['…ỉ hè', 'ngh'], ['…ủ trưa', 'ng'], ['…ĩ ngợi', 'ngh'], ['…à voi', 'ng'],
];

export const SENTENCES = [
  'Bé đi học.', 'Mẹ mua cá.', 'Bà kể chuyện.', 'Em yêu bố mẹ.', 'Lá cờ bay trong gió.', 'Chim hót trên cành.',
  'Cả nhà cùng ăn cơm.', 'Bạn Nam vẽ rất đẹp.', 'Sân trường em nhiều cây.', 'Chú mèo nằm ngủ.',
];

/** Tiếng Việt lớp 1 tăng dần: học kì I học c/k và câu ngắn, sau đó thêm g/gh rồi ng/ngh. */
export function grade1Language(week: number) {
  const stage = week <= 12 ? 0 : week <= 24 ? 1 : 2;
  return {
    letters: ['c, k', 'c, k, g hoặc gh', 'c, k, g, gh, ng hoặc ngh'][stage]!,
    // Học kì sau chỉ ôn phần mới học và phần liền trước.
    spelling: SPELLING.slice(...([[0, 6], [0, 12], [6, 18]] as const)[stage]!),
    sentences: SENTENCES.slice(...([[0, 4], [2, 7], [4, 10]] as const)[stage]!),
  };
}

export const WRITING = [
  'Kể về một việc tốt em đã làm.', 'Tả một đồ dùng học tập của em.', 'Giới thiệu về một người thân trong gia đình.',
  'Kể về một buổi đi chơi mà em thích.', 'Tả một cây ở sân trường hoặc gần nhà em.', 'Nói về tình cảm của em với thầy cô.',
  'Tả một con vật em yêu thích.', 'Kể lại một giờ ra chơi ở trường.', 'Nêu lí do em thích một cuốn sách.',
  'Viết về ước mơ của em.',
];
