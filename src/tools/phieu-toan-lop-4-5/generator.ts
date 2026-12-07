/** Sinh bài toán lớp 4–5. Logic thuần, cùng seed và cấu hình cho cùng kết quả. */
import { createRng, type Rng } from '@/core/rng';
import { formatNumber } from '@/core/vi/numbers';

export const KINDS = [
  'cong-tru',
  'nhan',
  'chia',
  'rut-gon',
  'quy-dong',
  'phan-so',
  'thap-phan',
  'tim-x',
  'tinh-nhanh',
  'don-vi',
] as const;
export type Kind = (typeof KINDS)[number];

export const KIND_INFO: Record<Kind, { label: string; instruction: string }> = {
  'cong-tru': { label: 'Cộng, trừ số nhiều chữ số', instruction: 'Đặt tính rồi tính:' },
  nhan: { label: 'Nhân với số có 2–3 chữ số', instruction: 'Đặt tính rồi tính:' },
  chia: { label: 'Chia cho số có 2–3 chữ số', instruction: 'Đặt tính rồi tính:' },
  'rut-gon': { label: 'Rút gọn phân số', instruction: 'Rút gọn các phân số:' },
  'quy-dong': { label: 'Quy đồng mẫu số', instruction: 'Quy đồng mẫu số các phân số:' },
  'phan-so': { label: 'Cộng, trừ, nhân, chia phân số', instruction: 'Tính:' },
  'thap-phan': { label: 'Số thập phân', instruction: 'Tính:' },
  'tim-x': { label: 'Tìm x', instruction: 'Tìm x:' },
  'tinh-nhanh': { label: 'Tính nhanh', instruction: 'Tính bằng cách thuận tiện:' },
  'don-vi': { label: 'Đổi đơn vị đo', instruction: 'Viết số thích hợp vào chỗ chấm:' },
};

export type Fraction = { n: number; d: number };
/** Chữ thường hoặc phân số. */
export type Part = string | Fraction;
export type Question = { parts: Part[]; answer: string };

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const reduce = ({ n, d }: Fraction): Fraction => {
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
};
const showFraction = ({ n, d }: Fraction) => (d === 1 ? String(n) : `${n}/${d}`);
const num = formatNumber;

/** Số thập phân lưu dạng số nguyên phần trăm để không sai số. */
const hundredths = (value: number) => num(value / 100, 2);

function properFraction(rng: Rng): Fraction {
  const d = rng.int(2, 12);
  return reduce({ n: rng.int(1, d - 1), d });
}

const UNITS: [string, string, number][] = [
  ['km', 'm', 1000],
  ['m', 'cm', 100],
  ['m', 'dm', 10],
  ['cm', 'mm', 10],
  ['tấn', 'kg', 1000],
  ['tạ', 'kg', 100],
  ['yến', 'kg', 10],
  ['kg', 'g', 1000],
  ['m²', 'dm²', 100],
  ['dm²', 'cm²', 100],
  ['m²', 'cm²', 10000],
  ['ha', 'm²', 10000],
  ['giờ', 'phút', 60],
  ['phút', 'giây', 60],
  ['ngày', 'giờ', 24],
  ['thế kỉ', 'năm', 100],
  ['l', 'ml', 1000],
];

const MAKERS: Record<Kind, (rng: Rng, grade: 4 | 5) => Question> = {
  'cong-tru': (rng, grade) => {
    const max = grade === 4 ? 99_999 : 999_999;
    const a = rng.int(10_000, max);
    const b = rng.int(1_000, max);
    if (rng.next() < 0.5) return { parts: [`${num(a)} + ${num(b)}`], answer: num(a + b) };
    const [big, small] = a >= b ? [a, b] : [b, a];
    return { parts: [`${num(big)} − ${num(small)}`], answer: num(big - small) };
  },
  nhan: (rng, grade) => {
    const a = rng.int(102, grade === 4 ? 999 : 9999);
    const b = rng.next() < 0.7 ? rng.int(11, 99) : rng.int(102, 399);
    return { parts: [`${num(a)} × ${num(b)}`], answer: num(a * b) };
  },
  chia: (rng, grade) => {
    const b = rng.next() < 0.75 ? rng.int(11, 99) : rng.int(101, 250);
    const q = rng.int(12, grade === 4 ? 350 : 999);
    return { parts: [`${num(b * q)} : ${num(b)}`], answer: num(q) };
  },
  'rut-gon': (rng) => {
    const base = properFraction(rng);
    const k = rng.int(2, 12);
    return { parts: [{ n: base.n * k, d: base.d * k }, ' = ………'], answer: showFraction(base) };
  },
  'quy-dong': (rng) => {
    const a = properFraction(rng);
    let b = properFraction(rng);
    while (b.d === a.d) b = properFraction(rng);
    const common = (a.d / gcd(a.d, b.d)) * b.d;
    return {
      parts: [a, ' và ', b],
      answer: `${(a.n * common) / a.d}/${common} và ${(b.n * common) / b.d}/${common}`,
    };
  },
  'phan-so': (rng) => {
    const a = properFraction(rng);
    const b = properFraction(rng);
    const op = rng.pick(['+', '−', '×', ':'] as const);
    let [x, y] = [a, b];
    if (op === '−' && x.n * y.d < y.n * x.d) [x, y] = [y, x];
    const result =
      op === '×'
        ? { n: x.n * y.n, d: x.d * y.d }
        : op === ':'
          ? { n: x.n * y.d, d: x.d * y.n }
          : { n: x.n * y.d + (op === '+' ? 1 : -1) * y.n * x.d, d: x.d * y.d };
    return { parts: [x, ` ${op} `, y, ' = ……'], answer: showFraction(reduce(result)) };
  },
  'thap-phan': (rng) => {
    const op = rng.pick(['+', '−', '×', ':'] as const);
    if (op === '×') {
      const a = rng.int(11, 999);
      const b = rng.int(2, 99);
      return { parts: [`${num(a / 10, 1)} × ${num(b / 10, 1)}`], answer: num((a * b) / 100, 2) };
    }
    if (op === ':') {
      const q = rng.int(12, 999);
      const b = rng.int(2, 25);
      return { parts: [`${hundredths(q * b * 10)} : ${b}`], answer: num(q / 10, 1) };
    }
    let a = rng.int(105, 99_99);
    let b = rng.int(105, 99_99);
    if (op === '−' && a < b) [a, b] = [b, a];
    return {
      parts: [`${hundredths(a)} ${op} ${hundredths(b)}`],
      answer: hundredths(op === '+' ? a + b : a - b),
    };
  },
  'tim-x': (rng, grade) => {
    const x = rng.int(12, grade === 4 ? 999 : 4999);
    const k = rng.int(2, grade === 4 ? 25 : 99);
    const bigger = x + rng.int(100, 5000);
    const form = rng.int(0, 5);
    const text = [
      `x + ${num(bigger - x)} = ${num(bigger)}`,
      `x − ${num(k * 7)} = ${num(Math.max(0, x - k * 7))}`,
      `x × ${k} = ${num(x * k)}`,
      `x : ${k} = ${num(x)}`,
      `${num(bigger)} − x = ${num(bigger - x)}`,
      `${num(x * k)} : x = ${k}`,
    ][form]!;
    const value = form === 1 ? Math.max(0, x - k * 7) + k * 7 : form === 3 ? x * k : x;
    return { parts: [text], answer: `x = ${num(value)}` };
  },
  'tinh-nhanh': (rng) => {
    const form = rng.int(0, 3);
    const a = rng.int(12, 98);
    if (form === 0) {
      const b = rng.int(11, 89);
      const rest = rng.int(105, 899);
      return {
        parts: [`${rest} + ${b} + ${100 - b}`],
        answer: num(rest + 100),
      };
    }
    if (form === 1) {
      const [p, q] = rng.pick([
        [25, 4],
        [125, 8],
        [50, 2],
        [20, 5],
      ] as const);
      return { parts: [`${p} × ${a} × ${q}`], answer: num(p * q * a) };
    }
    const b = rng.int(11, 89);
    if (form === 2) {
      return { parts: [`${a} × ${b} + ${a} × ${100 - b}`], answer: num(a * 100) };
    }
    return { parts: [`${a} × ${100 + b} − ${a} × ${b}`], answer: num(a * 100) };
  },
  'don-vi': (rng) => {
    const [big, small, factor] = rng.pick(UNITS);
    const a = rng.int(2, 25);
    const form = rng.int(0, 2);
    if (form === 0) {
      return { parts: [`${a} ${big} = ……… ${small}`], answer: num(a * factor) };
    }
    if (form === 1) {
      return { parts: [`${num(a * factor)} ${small} = ……… ${big}`], answer: num(a) };
    }
    const b = rng.int(1, factor - 1);
    return { parts: [`${a} ${big} ${b} ${small} = ……… ${small}`], answer: num(a * factor + b) };
  },
};

export type Section = { kind: Kind; questions: Question[] };

export function generate(kinds: readonly Kind[], count: number, grade: 4 | 5, seed: number): Section[] {
  const rng = createRng(seed);
  const seen = new Set<string>();
  return kinds.map((kind) => {
    const questions: Question[] = [];
    // Dạng hẹp có thể hết câu khác nhau: dừng sau một số lần thử.
    for (let tries = 0; questions.length < count && tries < count * 30; tries++) {
      const question = MAKERS[kind](rng, grade);
      const key = JSON.stringify(question.parts);
      if (seen.has(key)) continue;
      seen.add(key);
      questions.push(question);
    }
    return { kind, questions };
  });
}
