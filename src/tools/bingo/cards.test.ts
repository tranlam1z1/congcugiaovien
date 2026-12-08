import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { cellsNeeded, itemsOf, makeCards, SOURCES } from './cards';

const evaluate = (call: string) => Function(`return ${call.replace('×', '*').replace('−', '-')}`)() as number;

describe('bingo', () => {
  it('phép tính đúng, thẻ đủ ô, không trùng trên 1.000 seed', () => {
    const rng = createRng(12);
    for (let seed = 0; seed < 1000; seed++) {
      const from = rng.int(0, 100);
      const source = rng.pick(SOURCES);
      const words = Array.from({ length: rng.int(30, 60) }, (_, i) => `từ ${i}`).join('\n');
      const items = itemsOf(source, from, from + rng.int(29, 80), words, seed);
      expect(new Set(items.map((i) => i.label)).size).toBe(items.length);
      if (source === 'phep-tinh') {
        for (const { label, call } of items) {
          expect(evaluate(call)).toBe(Number(label));
          for (const operand of call.match(/\d+/g)!) expect(Number(operand)).toBeGreaterThanOrEqual(0);
        }
      }
      const size = rng.pick([3, 4, 5]);
      const free = rng.next() < 0.5;
      const count = rng.int(1, 20);
      const cards = makeCards(items, size, free, count, seed);
      expect(cards).toHaveLength(count);
      expect(new Set(cards.map((c) => c.join('|'))).size).toBe(count);
      for (const card of cards) {
        expect(card).toHaveLength(size * size);
        const labels = card.filter((v) => v !== null);
        expect(labels).toHaveLength(cellsNeeded(size, free));
        expect(new Set(labels).size).toBe(labels.length);
        if (free && size % 2) expect(card[(size * size - 1) / 2]).toBeNull();
      }
    }
  });

  it('thiếu mục thì không tạo thẻ', () => {
    expect(makeCards(itemsOf('so', 1, 8, '', 1), 4, false, 3, 1)).toEqual([]);
  });

  it('cùng seed ra cùng thẻ', () => {
    const make = (seed: number) => makeCards(itemsOf('phep-tinh', 1, 50, '', seed), 5, true, 4, seed);
    expect(make(2)).toEqual(make(2));
    expect(make(2)).not.toEqual(make(3));
  });
});
