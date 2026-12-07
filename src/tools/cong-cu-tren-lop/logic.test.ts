import { describe, expect, test } from 'vitest';
import { mulberry32 } from '@/core/rng';
import {
  drawNext,
  formatTime,
  lightFor,
  noiseLevel,
  numberItems,
  parseItems,
  remaining,
} from './logic';

describe('bốc không lặp', () => {
  test('1.000 lần: gọi hết lớp, mỗi em đúng một lần rồi mới hết', () => {
    const items = ['An', 'Bình', 'Minh', 'Minh', 'Chi', 'Dũng', 'Hà'];
    for (let seed = 1; seed <= 1000; seed++) {
      const random = mulberry32(seed);
      const drawn: string[] = [];
      for (let i = 0; i < items.length; i++) {
        const next = drawNext(items, drawn, random);
        expect(next).not.toBeNull();
        drawn.push(next!);
      }
      expect([...drawn].sort()).toEqual([...items].sort());
      expect(drawNext(items, drawn, random)).toBeNull();
    }
  });

  test('ngẫu nhiên đều: mỗi em được gọi đầu tiên với tần suất gần bằng nhau', () => {
    const items = ['A', 'B', 'C', 'D'];
    const random = mulberry32(7);
    const counts = new Map<string, number>();
    for (let i = 0; i < 8000; i++) {
      const first = drawNext(items, [], random)!;
      counts.set(first, (counts.get(first) ?? 0) + 1);
    }
    for (const item of items) {
      expect(counts.get(item)).toBeGreaterThan(1800);
      expect(counts.get(item)).toBeLessThan(2200);
    }
  });

  test('sửa danh sách giữa chừng: em đã gọi bị xoá thì bỏ qua, em mới thêm thì còn', () => {
    expect(remaining(['An', 'Chi', 'Lan'], ['An', 'Bình'])).toEqual(['Chi', 'Lan']);
  });

  test('đọc danh sách, điền số', () => {
    expect(parseItems(' Câu  1 \n\n Câu 2\r\n')).toEqual(['Câu 1', 'Câu 2']);
    expect(numberItems(3)).toBe('1\n2\n3');
  });
});

describe('đồng hồ', () => {
  test('định dạng phút giây, làm tròn lên', () => {
    expect(formatTime(300_000)).toBe('05:00');
    expect(formatTime(65_000)).toBe('01:05');
    expect(formatTime(400)).toBe('00:01');
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(-5)).toBe('00:00');
  });
});

describe('đo tiếng ồn', () => {
  const tone = (amplitude: number) =>
    Float32Array.from({ length: 1024 }, (_, i) => amplitude * Math.sin(i / 5));

  test('im lặng là 0, càng to càng cao, tối đa 100', () => {
    expect(noiseLevel(new Float32Array(1024), 5)).toBe(0);
    const quiet = noiseLevel(tone(0.005), 5);
    const loud = noiseLevel(tone(0.3), 5);
    expect(quiet).toBeLessThan(loud);
    expect(noiseLevel(tone(1), 10)).toBe(100);
  });

  test('độ nhạy cao thì cùng tiếng lên mức cao hơn', () => {
    expect(noiseLevel(tone(0.05), 9)).toBeGreaterThan(noiseLevel(tone(0.05), 2));
  });

  test('đèn xanh, vàng, đỏ', () => {
    expect(lightFor(10)).toBe('xanh');
    expect(lightFor(50)).toBe('vang');
    expect(lightFor(75)).toBe('do');
  });
});
