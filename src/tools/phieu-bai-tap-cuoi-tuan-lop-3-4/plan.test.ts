import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { weeklyMath, WEEKS, type WeekGrade } from '../phieu-bai-tap-cuoi-tuan-lop-1-2/plan';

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

describe('phiếu cuối tuần lớp 3–4', () => {
  it('đủ bài, đáp án đúng trên 1.000 seed, mọi tuần', () => {
    const rng = createRng(4);
    for (let seed = 0; seed < 1000; seed++) check(rng.pick([3, 4] as const), (seed % WEEKS) + 1, seed);
  }, 60_000);

  it('cùng seed ra cùng phiếu', () => {
    expect(weeklyMath(4, 30, 4)).toEqual(weeklyMath(4, 30, 4));
    expect(weeklyMath(4, 30, 4)).not.toEqual(weeklyMath(4, 30, 5));
  });
});
