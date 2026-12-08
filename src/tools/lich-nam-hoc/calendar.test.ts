import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { addDays, customEvents, holidays, keyOf, parseDay, schoolWeeks, utc } from './calendar';
import { fromLunar } from './lunar';

describe('âm lịch', () => {
  it('Tết và Giỗ Tổ khớp lịch đã biết', () => {
    const tet = [2024, 2025, 2026, 2027, 2028, 2029, 2030].map((y) => keyOf(fromLunar(1, 1, y)));
    expect(tet).toEqual(['2024-02-10', '2025-01-29', '2026-02-17', '2027-02-06', '2028-01-26', '2029-02-13', '2030-02-02']);
    expect([2025, 2026, 2027].map((y) => keyOf(fromLunar(10, 3, y)))).toEqual(['2025-04-07', '2026-04-26', '2027-04-16']);
  });

  it('mọi năm 2024–2091: Tết rơi từ 21/1 đến 21/2', () => {
    for (let y = 2025; y <= 2091; y++) {
      const date = fromLunar(1, 1, y);
      expect(date.getUTCFullYear()).toBe(y);
      expect(date >= utc(y, 1, 21) && date <= utc(y, 2, 21)).toBe(true);
    }
  });
});

describe('lịch năm học', () => {
  it('1.000 cấu hình: đủ 35 tuần liên tiếp, tuần nghỉ cả tuần không đánh số', () => {
    const rng = createRng(5);
    for (let i = 0; i < 1000; i++) {
      const year = rng.int(2024, 2090);
      const before = rng.int(0, 14);
      const after = rng.int(1, 14);
      const list = holidays(year, before, after);
      expect(list.filter((e) => e.name === 'Nghỉ Tết Nguyên đán')).toHaveLength(before + after);
      const off = new Set(list.map((e) => keyOf(e.date)));
      const opening = utc(year, rng.pick([8, 9]), rng.int(1, 30));
      const weeks = schoolWeeks(opening, off);
      expect(schoolWeeks(opening, off)).toEqual(weeks);
      expect([...weeks.values()]).toEqual(Array.from({ length: 35 }, (_, n) => n + 1));
      for (const key of weeks.keys()) {
        const monday = new Date(key);
        expect(monday.getUTCDay()).toBe(1);
        expect([0, 1, 2, 3, 4].every((d) => off.has(keyOf(addDays(monday, d))))).toBe(false);
        // Tuần 1 không được kết thúc trước ngày khai giảng.
        expect(addDays(monday, 4) >= opening).toBe(true);
      }
    }
  });

  it('Quốc khánh nghỉ hai ngày liền nhau', () => {
    const days = (second: number) => holidays(2026, 5, 5, second).filter((e) => e.name === 'Quốc khánh').map((e) => keyOf(e.date));
    expect(days(1)).toEqual(['2026-09-01', '2026-09-02']);
    expect(days(3)).toEqual(['2026-09-03', '2026-09-02']);
  });

  it('khai giảng thứ Bảy 5/9/2026 thì tuần 1 bắt đầu 7/9', () => {
    expect([...schoolWeeks(utc(2026, 9, 5), new Set()).keys()][0]).toBe('2026-09-07');
  });

  it('ngày không tồn tại bị bỏ, không tự nhảy sang tháng sau', () => {
    expect(parseDay('31/02', 2026)).toBeUndefined();
    expect(parseDay('0/9', 2026)).toBeUndefined();
    expect(parseDay('5', 2026)).toBeUndefined();
    expect(keyOf(parseDay('05/09', 2026)!)).toBe('2026-09-05');
    const events = customEvents(['20/11 | Nhà giáo', '31/4 | sai', '18/1 | Học kì II', '5/13 | sai', 'x'], 2026);
    expect(events.map((e) => keyOf(e.date))).toEqual(['2026-11-20', '2027-01-18']);
  });
});
