import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { readNumber } from '@/core/vi/numbers';
import { answerOf, generate, KINDS, RANGES, TICKS, type Question } from './generator';

function check(q: Question, range: number) {
  const answer = answerOf(q);
  switch (q.kind) {
    case 'dem-hinh':
      expect(q.count).toBeGreaterThanOrEqual(1);
      expect(q.count).toBeLessThanOrEqual(Math.min(range, 20));
      expect(answer).toBe(String(q.count));
      return;
    case 'lien-ke':
      expect(q.value).toBeGreaterThanOrEqual(1);
      expect(q.value + 1).toBeLessThanOrEqual(range);
      expect(answer).toBe(`${q.value - 1}; ${q.value + 1}`);
      return;
    case 'tach-so': {
      // Phạm vi 10 vẫn lấy số 11–19 để có chục mà tách.
      expect(q.value).toBeGreaterThanOrEqual(11);
      expect(q.value).toBeLessThanOrEqual(Math.max(19, range - 1));
      const [d, c, b = 0] = (answer.match(/\d+/g)!.map(Number) as number[]).reverse() as [number, number, number?];
      expect(b * 100 + c * 10 + d).toBe(q.value);
      return;
    }
    case 'doc-viet':
      expect(q.value).toBeGreaterThanOrEqual(1);
      expect(q.value).toBeLessThanOrEqual(range);
      expect(answer).toBe(q.toWords ? readNumber(q.value) : String(q.value));
      return;
    case 'sap-xep': {
      const sorted = answer.split('; ').map(Number);
      expect(new Set(q.values).size).toBe(5);
      expect([...sorted].sort()).toEqual([...q.values].sort());
      for (let i = 1; i < sorted.length; i++) {
        expect(q.ascending ? sorted[i]! - sorted[i - 1]! : sorted[i - 1]! - sorted[i]!).toBeGreaterThan(0);
      }
      for (const v of sorted) expect(v >= 0 && v <= range).toBe(true);
      return;
    }
    case 'tia-so':
      expect(q.start).toBeGreaterThanOrEqual(0);
      expect(q.start + (TICKS - 1) * q.step).toBeLessThanOrEqual(range);
      expect(q.hidden).not.toContain(0);
      expect(new Set(q.hidden).size).toBe(q.hidden.length);
      expect(answer.split('; ').map(Number)).toEqual(q.hidden.map((i) => q.start + i * q.step));
  }
}

describe('generate', () => {
  it('đáp án đúng, không âm, trong phạm vi, không trùng câu trên 1.000 seed', () => {
    const rng = createRng(5);
    for (let seed = 0; seed < 1000; seed++) {
      const range = rng.pick(RANGES);
      for (const { questions } of generate(KINDS, rng.int(1, 10), range, seed)) {
        expect(questions.length).toBeGreaterThan(0);
        expect(new Set(questions.map((q) => JSON.stringify(q))).size).toBe(questions.length);
        for (const q of questions) check(q, range);
      }
    }
  }, 60_000);

  it('cùng seed ra cùng đề', () => {
    expect(generate(KINDS, 4, 100, 13)).toEqual(generate(KINDS, 4, 100, 13));
    expect(generate(KINDS, 4, 100, 13)).not.toEqual(generate(KINDS, 4, 100, 14));
  });
});
