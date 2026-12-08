import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { generate as advanced } from '../phieu-toan-lop-4-5/generator';
import { SPELLING, weeklyMath, WEEKS, withBlank, type WeekGrade, grade1Language } from './plan';

const evaluate = (text: string) =>
  Function(`return ${text.replace(/\s/g, '').replace(/×/g, '*').replace(/:/g, '/').replace(/−/g, '-')}`)() as number;
const SIGN = { add: '+', sub: '−', mul: '×', div: ':' } as const;

function check(grade: WeekGrade, week: number, seed: number) {
  const { calculations, comparisons, sections, problems } = weeklyMath(grade, week, seed);
  if (grade < 4) {
    expect(calculations, `lớp ${grade} tuần ${week} seed ${seed}`).toHaveLength(12);
    expect(comparisons).toHaveLength(6);
  } else {
    expect(sections).toHaveLength(2);
    for (const s of sections) expect(s.questions).toHaveLength(4);
  }
  for (const q of calculations) {
    if (q.kind !== 'calc') throw new Error('phải là phép tính');
    expect(evaluate(`${q.a}${SIGN[q.op]}${q.b}`)).toBe(q.result);
    expect(Number.isInteger(q.result) && q.result >= 0).toBe(true);
    // Lớp 1 trong phạm vi 100 không nhớ.
    if (grade === 1) {
      const carry = q.op === 'add' ? (q.a % 10) + (q.b % 10) >= 10 : q.a % 10 < q.b % 10;
      if (week > 24) expect(carry).toBe(false);
      expect(Math.max(q.a, q.result)).toBeLessThanOrEqual(week <= 14 ? 10 : week <= 24 ? 20 : 100);
    }
  }
  for (const q of comparisons) {
    if (q.kind !== 'compare' || typeof q.left !== 'number') throw new Error('phải là so sánh số');
    expect(q.sign).toBe(q.left < q.right ? '<' : q.left > q.right ? '>' : '=');
  }
  expect(problems).toHaveLength(2);
  for (const p of problems) {
    expect(evaluate(p.calculation)).toBe(p.result);
    expect(p.result).toBeGreaterThan(0);
  }
}

describe('phiếu cuối tuần lớp 1–2', () => {
  it('đủ bài, đáp án đúng trên 1.000 seed, mọi tuần', () => {
    const rng = createRng(3);
    for (let seed = 0; seed < 1000; seed++) check(rng.pick([1, 2] as const), (seed % WEEKS) + 1, seed);
  }, 60_000);

  it('chính tả đúng quy tắc: k, gh, ngh chỉ đứng trước i, e, ê', () => {
    for (const [word, letter] of SPELLING) {
      const next = word.split('…')[1]!.normalize('NFD')[0]!;
      if (['k', 'gh', 'ngh'].includes(letter)) expect('ie').toContain(next);
      else expect('ie').not.toContain(next);
    }
  });

  it('câu đã có chỗ chấm hoặc dấu bằng thì không thêm "= ……"', () => {
    expect(withBlank('12 + 5')).toBe('12 + 5 = ……');
    expect(withBlank('x + 12 = 50')).toBe('x + 12 = 50');
    expect(withBlank('3 m = ……… cm')).toBe('3 m = ……… cm');
    for (const { questions } of advanced(['tim-x'], 12, 4, 1)) {
      for (const q of questions) expect(withBlank(q.parts.join('')).match(/=/g)).toHaveLength(1);
    }
  });

  it('cùng seed ra cùng phiếu', () => {
    expect(weeklyMath(2, 10, 4)).toEqual(weeklyMath(2, 10, 4));
    expect(weeklyMath(2, 10, 4)).not.toEqual(weeklyMath(2, 10, 5));
  });
});

describe('Tiếng Việt lớp 1 theo tuần', () => {
  it('tuần 1 và tuần 35 khác ngân hàng từ và câu', () => {
    const [first, last] = [grade1Language(1), grade1Language(35)];
    expect(first.spelling.every(([, letter]) => ['c', 'k'].includes(letter))).toBe(true);
    expect(last.spelling.some(([, letter]) => letter === 'ngh')).toBe(true);
    expect(first.sentences).not.toEqual(last.sentences);
    for (let week = 1; week <= 35; week++) {
      expect(grade1Language(week).spelling.length).toBeGreaterThanOrEqual(6);
      expect(grade1Language(week).sentences.length).toBeGreaterThanOrEqual(3);
    }
  });
});
