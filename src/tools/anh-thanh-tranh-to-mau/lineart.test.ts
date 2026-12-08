import { describe, expect, it } from 'vitest';
import { toLineArt } from './lineart';

const SIZE = 40;
/** Hình vuông đen giữa nền trắng. */
const square = new Uint8ClampedArray(SIZE * SIZE * 4).fill(255);
for (let y = 10; y < 30; y++) for (let x = 10; x < 30; x++) square.fill(0, (y * SIZE + x) * 4, (y * SIZE + x) * 4 + 3);

const black = (out: Uint8ClampedArray) => out.filter((v, i) => i % 4 === 0 && v === 0).length;
const run = (detail: number, thickness: number, data = square) => toLineArt(data, SIZE, SIZE, { detail, thickness });

describe('toLineArt', () => {
  it('chỉ vẽ viền: pixel đen hoặc trắng đục, tâm và góc để trắng', () => {
    for (let detail = 1; detail <= 10; detail++) {
      const out = run(detail, 1);
      expect(out.every((v, i) => (i % 4 === 3 ? v === 255 : v === 0 || v === 255))).toBe(true);
      expect(out[0]).toBe(255);
      expect(out[(20 * SIZE + 20) * 4]).toBe(255);
      expect(black(out)).toBeGreaterThan(0);
      expect(run(detail, 1)).toEqual(out);
    }
  });

  it('nét dày hơn thì nhiều pixel đen hơn; ảnh trong suốt ra trang trắng', () => {
    expect(black(run(5, 4))).toBeGreaterThan(black(run(5, 1)));
    expect(black(run(5, 2, new Uint8ClampedArray(SIZE * SIZE * 4)))).toBe(0);
  });
});
