import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { generate, KINDS, type Fraction, type Kind, type Question } from './generator';

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const toNumber = (text: string) => Number(text.replace(/\s/g, '').replace(',', '.'));
/** Tính biểu thức viết kiểu Việt Nam, độc lập với generator. */
const evaluate = (text: string, x = 0): number =>
  Function(
    'x',
    `return ${text.replace(/\s/g, '').replace(/,/g, '.').replace(/×/g, '*').replace(/:/g, '/').replace(/−/g, '-')}`,
  )(x) as number;
const ratio = (text: string) => {
  const [n, d = '1'] = text.split('/') as [string, string?];
  return Number(n) / Number(d);
};
const value = ({ n, d }: Fraction) => n / d;

/** Đơn vị quy về đơn vị nhỏ nhất của đại lượng. */
const SIZE: Record<string, number> = {
  km: 1e6, m: 1000, dm: 100, cm: 10, mm: 1,
  tấn: 1e6, tạ: 1e5, yến: 1e4, kg: 1000, g: 1,
  'm²': 1e4, 'dm²': 100, 'cm²': 1, ha: 1e8,
  ngày: 86400, giờ: 3600, phút: 60, giây: 1,
  'thế kỉ': 100, năm: 1,
  l: 1000, ml: 1,
};

function check(kind: Kind, { parts, answer }: Question) {
  const text = String(parts[0]);
  switch (kind) {
    case 'cong-tru':
    case 'nhan':
    case 'chia':
    case 'thap-phan':
    case 'tinh-nhanh': {
      const result = toNumber(answer);
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeCloseTo(evaluate(text), 6);
      if (kind === 'chia') expect(Number.isInteger(result)).toBe(true);
      return;
    }
    case 'tim-x': {
      const x = toNumber(answer.replace('x =', ''));
      const [left, right] = text.split('=') as [string, string];
      expect(Number.isInteger(x) && x >= 0).toBe(true);
      expect(evaluate(left, x)).toBe(evaluate(right));
      expect(evaluate(right)).toBeGreaterThanOrEqual(0);
      return;
    }
    case 'rut-gon': {
      const [n, d] = answer.split('/').map(Number) as [number, number];
      expect(gcd(n, d)).toBe(1);
      expect(n / d).toBeCloseTo(value(parts[0] as Fraction), 9);
      return;
    }
    case 'quy-dong': {
      const [a, b] = answer.split(' và ') as [string, string];
      expect(a.split('/')[1]).toBe(b.split('/')[1]);
      expect(ratio(a)).toBeCloseTo(value(parts[0] as Fraction), 9);
      expect(ratio(b)).toBeCloseTo(value(parts[2] as Fraction), 9);
      return;
    }
    case 'phan-so': {
      const a = value(parts[0] as Fraction);
      const b = value(parts[2] as Fraction);
      const expected = evaluate(`x${String(parts[1])}(${b})`, a);
      expect(ratio(answer)).toBeCloseTo(expected, 9);
      expect(ratio(answer)).toBeGreaterThanOrEqual(0);
      return;
    }
    case 'don-vi': {
      const [left, target] = text.split(' = ……… ') as [string, string];
      const total = [...left.matchAll(/(\d[\d\s]*?)\s(thế kỉ|[^\d\s]+)/g)].reduce(
        (sum, [, amount, unit]) => sum + toNumber(amount!) * SIZE[unit!]!,
        0,
      );
      expect(toNumber(answer) * SIZE[target]!).toBe(total);
    }
  }
}

describe('generate', () => {
  it('đáp án đúng, không âm, chia hết, không trùng câu trên 1.000 seed', () => {
    const rng = createRng(4);
    for (let seed = 0; seed < 1000; seed++) {
      const sections = generate(KINDS, rng.int(1, 12), rng.pick([4, 5] as const), seed);
      expect(sections.map((s) => s.kind)).toEqual(KINDS);
      const keys = sections.flatMap((s) => s.questions.map((q) => JSON.stringify(q.parts)));
      expect(new Set(keys).size).toBe(keys.length);
      for (const { kind, questions } of sections) {
        expect(questions.length).toBeGreaterThan(0);
        for (const q of questions) check(kind, q);
      }
    }
  }, 60_000);

  it('cùng seed ra cùng đề', () => {
    expect(generate(KINDS, 4, 4, 11)).toEqual(generate(KINDS, 4, 4, 11));
    expect(generate(KINDS, 4, 4, 11)).not.toEqual(generate(KINDS, 4, 4, 12));
  });
});
