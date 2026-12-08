import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { arrange, ORDERS, type Swap } from './seats';

describe('arrange', () => {
  it('1.000 seed: không trùng, không mất học sinh, cùng seed cùng sơ đồ', () => {
    const rng = createRng(7);
    for (let seed = 0; seed < 1000; seed++) {
      const students = rng.int(0, 60);
      const seats = rng.int(1, 144);
      const order = rng.pick(ORDERS);
      const swaps = Array.from({ length: rng.int(0, 10) }, (): Swap => [rng.int(0, seats - 1), rng.int(0, seats - 1)]);
      const result = arrange(students, seats, order, seed, swaps);
      expect(arrange(students, seats, order, seed, swaps)).toEqual(result);
      expect(result).toHaveLength(seats);
      const ids = result.filter((id): id is number => id !== null);
      expect(ids).toHaveLength(Math.min(students, seats));
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.every((id) => id >= 0 && id < students)).toBe(true);
    }
  });

  it('lần đổi chỗ hỏng trong localStorage bị bỏ qua', () => {
    const bad = [null, 'x', [0.5, 1], [0, 99], [-1, 0], [0, 1]] as unknown as Swap[];
    expect(arrange(2, 3, 'thu-tu', 1, bad)).toEqual([1, 0, null]);
  });
});
