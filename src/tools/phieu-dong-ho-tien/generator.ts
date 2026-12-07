/** Xem đồng hồ và tính tiền Việt Nam. */
import { createRng, type Rng } from '@/core/rng';
import { formatMoney } from '@/core/vi/numbers';

export const LEVELS = ['gio', 'ruoi', 'muoi-lam', 'nam'] as const;
export type Level = (typeof LEVELS)[number];

export const LEVEL_LABEL: Record<Level, string> = {
  gio: 'Giờ đúng',
  ruoi: 'Giờ rưỡi',
  'muoi-lam': 'Đến 15 phút',
  nam: 'Đến 5 phút',
};

const MINUTES: Record<Level, number[]> = {
  gio: [0],
  ruoi: [0, 30],
  'muoi-lam': [0, 15, 30, 45],
  nam: Array.from({ length: 12 }, (_, i) => i * 5),
};

export const CLOCK_STYLES = ['doc', 've', 'tron'] as const;
export type ClockStyle = (typeof CLOCK_STYLES)[number];

export type Clock = { hour: number; minute: number; draw: boolean };

export const timeText = ({ hour, minute }: Pick<Clock, 'hour' | 'minute'>) =>
  minute === 0 ? `${hour} giờ` : `${hour} giờ ${minute} phút`;

export function generateClocks(level: Level, style: ClockStyle, count: number, seed: number): Clock[] {
  const rng = createRng(seed);
  const times = rng.shuffle(
    Array.from({ length: 12 }, (_, h) => MINUTES[level].map((minute) => ({ hour: h + 1, minute }))).flat(),
  );
  const flip = rng.int(0, 1);
  return Array.from({ length: count }, (_, i) => ({
    ...times[i % times.length]!,
    draw: style === 've' || (style === 'tron' && i % 2 === flip),
  }));
}

export const DENOMINATIONS = [
  500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000,
] as const;

export const MONEY_KINDS = ['tong', 'tien-thua'] as const;
export type MoneyKind = (typeof MONEY_KINDS)[number];

export const MONEY_LABEL: Record<MoneyKind, string> = {
  tong: 'Tính tổng số tiền',
  'tien-thua': 'Tính tiền thừa',
};

const ITEMS = [
  'quyển vở', 'cây bút', 'cái thước', 'hộp màu', 'cái bánh', 'hộp sữa', 'quả bóng', 'cục tẩy',
  'quyển truyện', 'cái cặp',
];

export type MoneyQuestion =
  | { kind: 'tong'; notes: number[]; answer: number }
  | { kind: 'tien-thua'; item: string; price: number; paid: number; answer: number };

export const moneyAnswer = (q: MoneyQuestion) => formatMoney(q.answer);

function makeMoney(rng: Rng, kind: MoneyKind, values: readonly number[]): MoneyQuestion {
  if (kind === 'tong') {
    const notes = Array.from({ length: rng.int(2, 5) }, () => rng.pick(values)).sort((a, b) => b - a);
    return { kind, notes, answer: notes.reduce((a, b) => a + b, 0) };
  }
  // Tờ tiền đưa là một trong các mệnh giá đã chọn, giá hàng nhỏ hơn.
  const paid = rng.pick(values);
  const unit = paid >= 100000 ? 5000 : paid >= 10000 ? 1000 : paid >= 1000 ? 500 : 100;
  const price = unit * rng.int(1, Math.max(1, paid / unit - 1));
  return { kind, item: rng.pick(ITEMS), price, paid, answer: paid - price };
}

export function generateMoney(
  kinds: readonly MoneyKind[],
  values: readonly number[],
  count: number,
  seed: number,
): MoneyQuestion[] {
  const rng = createRng(seed);
  const seen = new Set<string>();
  return Array.from({ length: count }, (_, i) => {
    const kind = kinds[i % kinds.length]!;
    let question = makeMoney(rng, kind, values);
    // Tránh trùng câu; ít mệnh giá quá thì đành lặp sau một số lần thử.
    const key = (q: MoneyQuestion) => (q.kind === 'tong' ? q.notes.join() : `${q.price}/${q.paid}`);
    for (let tries = 0; seen.has(key(question)) && tries < 30; tries++) {
      question = makeMoney(rng, kind, values);
    }
    seen.add(key(question));
    return question;
  });
}
