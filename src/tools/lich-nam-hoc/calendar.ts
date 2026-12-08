/** Ngày lễ, nghỉ Tết và số tuần học của một năm học. */
import { fromLunar } from './lunar';

const DAY = 86_400_000;
export const addDays = (date: Date, n: number) => new Date(date.getTime() + n * DAY);
export const keyOf = (date: Date) => date.toISOString().slice(0, 10);
export const utc = (year: number, month: number, day: number) => new Date(Date.UTC(year, month - 1, day));
const mondayOf = (date: Date) => addDays(date, -((date.getUTCDay() + 6) % 7));

export type Event = { date: Date; name: string; off: boolean };

/** `before`, `after`: số ngày nghỉ trước mùng 1 và tính từ mùng 1. */
export function holidays(year: number, before: number, after: number, secondDay = 1): Event[] {
  const tet = fromLunar(1, 1, year + 1);
  const off = (date: Date, name: string): Event => ({ date, name, off: true });
  return [
    // Quốc khánh nghỉ 2 ngày: 2/9 và một ngày liền trước (1) hoặc liền sau (3).
    off(utc(year, 9, secondDay), 'Quốc khánh'),
    off(utc(year, 9, 2), 'Quốc khánh'),
    off(utc(year + 1, 1, 1), 'Tết Dương lịch'),
    ...Array.from({ length: before + after }, (_, i) => off(addDays(tet, i - before), 'Nghỉ Tết Nguyên đán')),
    off(fromLunar(10, 3, year + 1), 'Giỗ Tổ Hùng Vương'),
    off(utc(year + 1, 4, 30), 'Ngày Giải phóng miền Nam'),
    off(utc(year + 1, 5, 1), 'Quốc tế Lao động'),
  ];
}

/** "ngày/tháng" thành ngày UTC; ngày không tồn tại (31/02) trả về undefined. */
export function parseDay(text: string, year: number) {
  const match = /^\s*(\d{1,2})\/(\d{1,2})\s*$/.exec(text);
  if (!match) return undefined;
  const [day, month] = [Number(match[1]), Number(match[2])];
  const date = utc(year, month, day);
  return date.getUTCDate() === day && date.getUTCMonth() === month - 1 ? date : undefined;
}

/** "20/11 | Ngày Nhà giáo": tháng 9–12 thuộc năm đầu, còn lại thuộc năm sau. */
export function customEvents(lines: string[], year: number): Event[] {
  return lines.flatMap((line) => {
    const match = /^(\d{1,2}\/(\d{1,2}))\s*[|:-]?\s*(.+)$/.exec(line);
    if (!match) return [];
    const [, day, month, name] = match;
    const date = parseDay(day!, Number(month) >= 9 ? year : year + 1);
    return date ? [{ date, name: name!.slice(0, 40), off: false }] : [];
  });
}

/** Số tuần học theo thứ Hai đầu tuần; tuần nghỉ cả năm ngày không đánh số. */
export function schoolWeeks(opening: Date, offDays: Set<string>, total = 35) {
  const weeks = new Map<string, number>();
  // Khai giảng cuối tuần thì tuần 1 là tuần sau.
  const weekend = opening.getUTCDay() % 6 === 0;
  let monday = mondayOf(addDays(opening, weekend ? 2 : 0));
  for (let guard = 0; weeks.size < total && guard < 52; guard++, monday = addDays(monday, 7)) {
    const allOff = [0, 1, 2, 3, 4].every((i) => offDays.has(keyOf(addDays(monday, i))));
    if (!allOff) weeks.set(keyOf(monday), weeks.size + 1);
  }
  return weeks;
}
