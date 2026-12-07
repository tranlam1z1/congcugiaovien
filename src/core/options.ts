/** Tùy chọn lưu trên máy có thể cũ hoặc hỏng: ép về giá trị hợp lệ. */

export const oneOf = <T>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

export function intIn(value: unknown, min: number, max: number, fallback: number) {
  const number = Math.floor(Number(value));
  return value !== '' && Number.isFinite(number)
    ? Math.min(max, Math.max(min, number))
    : fallback;
}

/** Giữ thứ tự của `allowed`; rỗng thì lấy mặc định. */
export function someOf<T>(
  value: unknown,
  allowed: readonly T[],
  fallback: readonly NoInfer<T>[],
): T[] {
  const list = allowed.filter((item) => Array.isArray(value) && value.includes(item));
  return list.length ? list : [...fallback];
}

/** Các dòng đã bỏ khoảng trắng thừa, bỏ dòng trống. */
export const linesOf = (text: string) =>
  String(text)
    .normalize('NFC')
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
