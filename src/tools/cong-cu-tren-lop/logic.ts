/** Logic thuần của bộ công cụ trên lớp: bốc không lặp, đồng hồ, mức tiếng ồn. */

/** Mục chưa bốc. Tính theo số lần xuất hiện nên hai bạn trùng tên vẫn được gọi đủ. */
export function remaining(items: readonly string[], drawn: readonly string[]): string[] {
  const left = new Map<string, number>();
  for (const item of drawn) left.set(item, (left.get(item) ?? 0) + 1);
  return items.filter((item) => {
    const count = left.get(item) ?? 0;
    if (count === 0) return true;
    left.set(item, count - 1);
    return false;
  });
}

/** Bốc ngẫu nhiên đều một mục chưa bốc; hết thì null. */
export function drawNext(
  items: readonly string[],
  drawn: readonly string[],
  random: () => number = Math.random,
): string | null {
  const left = remaining(items, drawn);
  return left.length ? left[Math.floor(random() * left.length)]! : null;
}

/** Mỗi dòng một mục, bỏ dòng trống. */
export const parseItems = (text: string) =>
  text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

export const numberItems = (count: number) =>
  Array.from({ length: count }, (_, i) => String(i + 1)).join('\n');

/** 65_000 ms thành "01:05"; làm tròn lên để không hiện 00:00 khi còn chưa tới 1 giây. */
export function formatTime(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export const MIN_SENSITIVITY = 1;
export const MAX_SENSITIVITY = 10;
/** Âm lượng (dB so với mức tối đa của micro) ứng với thang 0 khi độ nhạy ở giữa. */
const FLOOR_DB = -60;
/** Mỗi nấc độ nhạy dịch thang bao nhiêu dB. */
const DB_PER_STEP = 4;

/** Mức ồn 0–100 từ một khung mẫu âm thanh (−1..1). Độ nhạy cao thì tiếng nhỏ cũng lên mức cao. */
export function noiseLevel(samples: ArrayLike<number>, sensitivity: number) {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i]! * samples[i]!;
  const rms = Math.sqrt(sum / Math.max(1, samples.length));
  if (rms === 0) return 0;
  const db = 20 * Math.log10(rms) + (sensitivity - (MIN_SENSITIVITY + MAX_SENSITIVITY) / 2) * DB_PER_STEP;
  return Math.round(Math.min(100, Math.max(0, ((db - FLOOR_DB) / -FLOOR_DB) * 100)));
}

export type Light = 'xanh' | 'vang' | 'do';

export const YELLOW_FROM = 50;
export const RED_FROM = 75;

export const lightFor = (level: number): Light =>
  level >= RED_FROM ? 'do' : level >= YELLOW_FROM ? 'vang' : 'xanh';
