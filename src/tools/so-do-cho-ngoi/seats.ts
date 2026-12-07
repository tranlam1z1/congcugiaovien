/** Xếp chỗ ngồi: mỗi chỗ giữ chỉ số học sinh hoặc null. Logic thuần. */
import { createRng } from '@/core/rng';

export const ORDERS = ['thu-tu', 'ngau-nhien'] as const;
export type Order = (typeof ORDERS)[number];

export type Swap = [number, number];

export function arrange(students: number, seats: number, order: Order, seed: number, swaps: readonly Swap[]) {
  const ids = Array.from({ length: students }, (_, i) => i);
  const list = order === 'ngau-nhien' ? createRng(seed).shuffle(ids) : ids;
  const result: (number | null)[] = Array.from({ length: seats }, (_, i) => list[i] ?? null);
  for (const [a, b] of swaps) {
    if (a >= 0 && b >= 0 && a < seats && b < seats) [result[a], result[b]] = [result[b]!, result[a]!];
  }
  return result;
}
