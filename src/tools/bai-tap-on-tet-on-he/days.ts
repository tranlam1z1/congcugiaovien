/** Nội dung từng ngày ôn (PRD 4.1). Logic thuần theo seed. */
import { createRng, type Rng } from '@/core/rng';
import { SENTENCES, SPELLING, weeklyMath } from '../phieu-bai-tap-cuoi-tuan-lop-1-2/plan';
import { piecesOf, scramble } from '../phieu-ghep-hinh-cau/pieces';
import { TOPICS, type Group } from '../phieu-luyen-tu-va-cau/bank';
import { generate as language, wordList, type Kind } from '../phieu-luyen-tu-va-cau/generator';
import { OP_SIGN } from '../phieu-toan/generator';
import { generate as advanced, type Kind as AdvancedKind } from '../phieu-toan-lop-4-5/generator';
import { generate as wordProblems } from '../toan-loi-van-lop-1-3/generator';

export type Grade = 1 | 2 | 3 | 4 | 5;
export type Season = 'he' | 'tet';

/** Ôn Tết lấy mức giữa năm, ôn hè lấy mức cuối năm. */
function math(grade: Grade, season: Season, seed: number) {
  const rng = createRng(seed);
  if (grade <= 3) {
    const data = weeklyMath(grade as 1 | 2 | 3, season === 'tet' ? 20 : 33, seed);
    const calculations = data.calculations.flatMap((q) =>
      q.kind === 'calc' ? [{ text: `${q.a} ${OP_SIGN[q.op]} ${q.b} = ……`, answer: String(q.result) }] : [],
    );
    return { calculations: calculations.slice(0, 9), problem: data.problems[0]! };
  }
  const kinds: AdvancedKind[] = grade === 4 ? ['cong-tru', 'nhan', 'chia', 'tim-x'] : ['thap-phan', 'tim-x', 'don-vi', 'chia'];
  const calculations = advanced(rng.shuffle(kinds).slice(0, 3), 2, grade as 4 | 5, rng.int(1, 1e9)).flatMap((section) =>
    section.questions.map((q) => {
      const text = q.parts.join('');
      const label = section.kind === 'tim-x' ? `Tìm x: ${text}` : text.includes('…') ? text : `${text} = ……`;
      return { text: label, answer: q.answer };
    }),
  );
  const problem = wordProblems(['nhieu-hon', 'it-hon', 'gap', 'giam', 'chia-deu'], 1, 3, 1000, rng.int(1, 1e9))[0]!;
  return { calculations, problem };
}

const WORDS = ['trường', 'sách', 'hoa', 'bạn', 'nhà', 'chim', 'trăng', 'sông', 'mèo', 'cây', 'nắng', 'biển', 'xuân', 'quạt', 'gương'];

function game(rng: Rng, grade: Grade, day: number) {
  if (day % 2 === 0) {
    // Khóa theo đề bài để ba dãy không trùng nhau.
    const rows = new Map<string, string>();
    while (rows.size < 3) {
      const step = rng.int(grade === 1 ? 1 : 2, grade === 1 ? 2 : grade * 3);
      const start = rng.int(1, grade === 1 ? 8 : grade * 10);
      const numbers = Array.from({ length: 6 }, (_, i) => start + i * step);
      rows.set(`${numbers.slice(0, 4).join(', ')}, ……, ……`, numbers.slice(4).join(', '));
    }
    return { title: 'Đố vui: viết tiếp hai số vào dãy.', rows: [...rows].map(([text, answer]) => ({ text, answer })) };
  }
  const rows = rng.shuffle(WORDS).slice(0, 3).map((word) => ({
    text: `${scramble([...word], rng.int(1, 1e9)).join(' / ')}  →  ………………`,
    answer: word,
  }));
  return { title: 'Đố vui: xếp các chữ cái thành tiếng có nghĩa.', rows };
}

export function makeDay(grade: Grade, season: Season, day: number, seed: number) {
  const rng = createRng(seed ^ 0xda7);
  const base = { ...math(grade, season, seed), game: game(rng, grade, day) };
  if (grade === 1) {
    const spelling = rng.shuffle(SPELLING).slice(0, 6);
    const sentence = rng.pick(SENTENCES);
    return { ...base, spelling, sentence, mixed: scramble(piecesOf(sentence.slice(0, -1)), rng.int(1, 1e9)), exercise: undefined };
  }
  const kinds: Kind[] = ['tu-loai', 'dau-cau', 'trai-nghia', 'mau-cau', 'dong-nghia'];
  const topics = Object.values(TOPICS);
  const words = Object.fromEntries(
    Object.entries(topics[day % topics.length]!.words).map(([group, list]) => [group, wordList(list)]),
  ) as Record<Group, string[]>;
  const [exercise] = language([kinds[(day - 1) % (grade === 2 ? 4 : 5)]!], words, 3, rng.int(1, 1e9));
  return { ...base, spelling: [], sentence: '', mixed: [], exercise };
}

export type Day = ReturnType<typeof makeDay>;
