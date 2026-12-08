import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { LEVELS, parsePoints, show, totals, toTopics } from './matrix';

describe('totals', () => {
  it('1.000 ma trận: tổng khớp từng dòng, tỉ lệ cộng đúng 100', () => {
    const rng = createRng(1);
    for (let i = 0; i < 1000; i++) {
      const topics = toTopics(
        Array.from({ length: rng.int(1, 30) }, () => ({ nb: rng.int(0, 9), th: rng.int(0, 9), vd: rng.int(0, 9) })),
      );
      const points = { nb: rng.pick([0.25, 0.5, 1]), th: rng.pick([0.25, 0.5, 1]), vd: rng.pick([0.5, 1, 2]) };
      const t = totals(topics, points);
      expect(totals(topics, points).ratios).toEqual(t.ratios);
      expect(topics.reduce((s, row) => s + t.rowCount(row), 0)).toBe(t.questions);
      expect(topics.reduce((s, row) => s + t.rowScore(row), 0)).toBeCloseTo(t.score, 6);
      for (const l of LEVELS) {
        expect(t.scores[l]).toBeCloseTo(t.counts[l] * points[l], 6);
        if (t.score) expect(Math.abs(t.ratios[l] - (t.scores[l] / t.score) * 100)).toBeLessThan(1);
      }
      expect(LEVELS.reduce((s, l) => s + t.ratios[l], 0)).toBe(t.score ? 100 : 0);
    }
  });

  it('ba mức bằng điểm nhau vẫn cộng đủ 100', () => {
    const t = totals(toTopics([{ nb: 1, th: 1, vd: 1 }]), { nb: 1, th: 1, vd: 1 });
    expect(t.ratios).toEqual({ nb: 34, th: 33, vd: 33 });
  });

  it('dữ liệu hỏng và điểm nhập lẻ', () => {
    expect(toTopics('x')).toEqual([]);
    expect(toTopics([null, { nb: -3, th: 'a', vd: 500 }])[1]).toMatchObject({ nb: 0, th: 0, vd: 99 });
    expect([parsePoints('0,25'), parsePoints('0.5'), parsePoints('-1'), parsePoints('abc')]).toEqual([0.25, 0.5, 0, 0]);
    expect(show(0.1 + 0.2)).toBe('0,3');
  });
});
