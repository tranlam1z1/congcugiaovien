import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { makeDay, type Grade } from './days';

const evaluate = (text: string) =>
  Function(`return ${text.replace(/\s/g, '').replace(/,/g, '.').replace(/×/g, '*').replace(/:/g, '/').replace(/−/g, '-')}`)() as number;

describe('makeDay', () => {
  it('đủ bài, đáp án đúng, không trùng dòng trên 1.000 seed', () => {
    const rng = createRng(5);
    for (let seed = 0; seed < 1000; seed++) {
      const grade = rng.pick([1, 2, 3, 4, 5] as const) as Grade;
      const day = makeDay(grade, rng.pick(['he', 'tet'] as const), rng.int(1, 40), seed);
      expect(day.calculations.length).toBeGreaterThanOrEqual(6);
      for (const { text, answer } of day.calculations) {
        if (!text.endsWith(' = ……') || text.startsWith('Tìm x')) continue;
        expect(Number(answer.replace(/\s/g, '').replace(',', '.'))).toBeCloseTo(evaluate(text.slice(0, -5)), 6);
      }
      expect(evaluate(day.problem.calculation)).toBe(day.problem.result);

      expect(day.game.rows).toHaveLength(3);
      expect(new Set(day.game.rows.map((r) => r.text)).size, `lớp ${grade} seed ${seed}`).toBe(3);
      for (const row of day.game.rows) {
        if (day.game.title.includes('dãy')) {
          const shown = row.text.split(', ').slice(0, 4).map(Number);
          const step = shown[1]! - shown[0]!;
          expect(row.answer).toBe(`${shown[3]! + step}, ${shown[3]! + 2 * step}`);
        } else {
          const letters = row.text.split('  →')[0]!.split(' / ');
          expect(letters.sort()).toEqual([...row.answer].sort());
        }
      }
      if (grade === 1) {
        expect(day.spelling).toHaveLength(6);
        expect([...day.mixed].sort()).toEqual(day.sentence.slice(0, -1).split(' ').sort());
      } else {
        expect(day.exercise).toBeDefined();
      }
    }
  }, 60_000);

  it('cùng seed ra cùng ngày ôn', () => {
    expect(makeDay(3, 'he', 2, 6)).toEqual(makeDay(3, 'he', 2, 6));
    expect(makeDay(3, 'he', 2, 6)).not.toEqual(makeDay(3, 'he', 2, 7));
  });
});
