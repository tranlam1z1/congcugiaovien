import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { CLOCK_STYLES, DENOMINATIONS, generateClocks, generateMoney, LEVELS, MONEY_KINDS, moneyAnswer, timeText } from './generator';

const STEP = { gio: 60, ruoi: 30, 'muoi-lam': 15, nam: 5 };

describe('đồng hồ', () => {
  it('giờ đúng mức, không lặp khi còn giờ khác trên 1.000 seed', () => {
    const rng = createRng(6);
    for (let seed = 0; seed < 1000; seed++) {
      const level = rng.pick(LEVELS);
      const style = rng.pick(CLOCK_STYLES);
      const count = rng.pick([6, 12]) * rng.int(1, 5);
      const clocks = generateClocks(level, style, count, seed);
      expect(clocks).toHaveLength(count);
      const distinct = Math.min(count, 12 * (60 / STEP[level]));
      expect(new Set(clocks.slice(0, distinct).map(timeText)).size).toBe(distinct);
      for (const c of clocks) {
        expect(c.hour >= 1 && c.hour <= 12).toBe(true);
        expect(c.minute >= 0 && c.minute < 60 && c.minute % STEP[level] === 0).toBe(true);
      }
      const drawn = clocks.filter((c) => c.draw).length;
      expect(drawn).toBe(style === 've' ? count : style === 'tron' ? count / 2 : 0);
    }
  });
});

describe('tiền', () => {
  it('đáp án đúng, tiền thừa dương trên 1.000 seed', () => {
    const rng = createRng(7);
    for (let seed = 0; seed < 1000; seed++) {
      const picked = DENOMINATIONS.filter(() => rng.next() < 0.4);
      const values: readonly number[] = picked.length ? picked : [rng.pick(DENOMINATIONS)];
      const count = rng.int(1, 20);
      const questions = generateMoney(MONEY_KINDS, values, count, seed);
      expect(questions).toHaveLength(count);
      for (const q of questions) {
        if (q.kind === 'tong') {
          for (const note of q.notes) expect(values).toContain(note);
          expect(q.answer).toBe(q.notes.reduce((a, b) => a + b, 0));
        } else {
          expect(values).toContain(q.paid);
          expect(q.price).toBeGreaterThan(0);
          expect(q.answer).toBe(q.paid - q.price);
          expect(q.answer).toBeGreaterThan(0);
        }
        expect(moneyAnswer(q).replace(/\D/g, '')).toBe(String(q.answer));
      }
    }
  });

  it('cùng seed ra cùng đề', () => {
    const make = (seed: number) => [generateMoney(MONEY_KINDS, [1000, 5000], 8, seed), generateClocks('nam', 'tron', 12, seed)];
    expect(make(3)).toEqual(make(3));
    expect(make(3)).not.toEqual(make(4));
  });
});
