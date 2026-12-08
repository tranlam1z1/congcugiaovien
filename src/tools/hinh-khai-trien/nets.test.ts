import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { bounds, makeNet, SOLIDS, type Net } from './nets';

/** Mép dán là đường bốn điểm hình thang. */
const tabs = (net: Net) => net.cut.filter((path) => path.length === 4).length;

describe('makeNet', () => {
  it('1.000 kích thước: toạ độ hữu hạn, nằm trong khung bao, cùng đầu vào cùng hình', () => {
    const rng = createRng(11);
    for (let i = 0; i < 1000; i++) {
      const solid = rng.pick(SOLIDS);
      const size = [rng.int(1, 15) * 10, rng.int(1, 15) * 10, rng.int(1, 20) * 10] as const;
      const net = makeNet(solid, ...size);
      expect(makeNet(solid, ...size)).toEqual(net);
      const box = bounds(net);
      for (const [x, y] of [...net.cut.flat(), ...net.fold.flat()]) {
        expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
        expect(x).toBeGreaterThanOrEqual(box.x - 1e-6);
        expect(y).toBeLessThanOrEqual(box.y + box.height + 1e-6);
      }
    }
  });

  it('đúng tỉ lệ mm: hộp, trụ, nón', () => {
    const box = makeNet('hop', 40, 30, 60);
    expect(box.fold[0]).toEqual([[0, 0], [140, 0]]);
    const tube = makeNet('tru', 20, 0, 50);
    expect(tube.fold[0]![1]![0]).toBeCloseTo(2 * Math.PI * 20);
    const cone = makeNet('non', 20, 0, 60);
    const arc = cone.cut[1]!;
    const length = arc.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - arc[i]![0], p[1] - arc[i]![1]), 0);
    expect(length).toBeCloseTo(2 * Math.PI * 20, 0);
  });

  it('chóp tứ giác có đủ bốn mép dán cho bốn cạnh bên', () => {
    expect(tabs(makeNet('chop', 50, 0, 60))).toBe(4);
  });
});
