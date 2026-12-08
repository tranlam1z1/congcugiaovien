import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { ANTONYMS, GROUPS, PUNCTUATION, SYNONYMS, TOPICS, type Group } from './bank';
import { generate, KINDS, wordList } from './generator';

const wordsOf = (topic: keyof typeof TOPICS) =>
  Object.fromEntries(GROUPS.map((g) => [g, wordList(TOPICS[topic].words[g])])) as Record<Group, string[]>;

describe('generate', () => {
  it('từ xếp đúng nhóm, cặp từ đúng ngân hàng, không trùng trên 1.000 seed', () => {
    const rng = createRng(1);
    for (let seed = 0; seed < 1000; seed++) {
      const topic = rng.pick(Object.keys(TOPICS) as (keyof typeof TOPICS)[]);
      const words = wordsOf(topic);
      const count = rng.int(2, 8);
      for (const e of generate(KINDS, words, count, seed)) {
        if (e.kind === 'tu-loai') {
          for (const g of GROUPS) {
            expect(e.groups[g]).toHaveLength(count);
            for (const w of e.groups[g]) expect(words[g]).toContain(w);
          }
          expect([...e.mixed].sort()).toEqual(GROUPS.flatMap((g) => e.groups[g]).sort());
        } else if (e.kind === 'dau-cau') {
          expect(new Set(e.sentences).size).toBe(count);
          for (const s of e.sentences) expect(PUNCTUATION).toContain(s);
        } else if (e.kind === 'mau-cau') {
          for (const p of e.patterns) expect(p.hints).toContain(p.hint);
        } else {
          const bank = e.kind === 'trai-nghia' ? ANTONYMS : SYNONYMS;
          expect(new Set(e.pairs.map(([a]) => a)).size).toBe(count * 2);
          for (const pair of e.pairs) expect(bank).toContain(pair);
        }
      }
    }
  });

  it('danh sách từ tự nhập: bỏ trùng, bỏ trống', () => {
    expect(wordList('bàn,  bàn ; ghế\n\n,đọc  sách')).toEqual(['bàn', 'ghế', 'đọc sách']);
  });

  it('cùng seed ra cùng bài', () => {
    const words = wordsOf('gia-dinh');
    expect(generate(KINDS, words, 4, 5)).toEqual(generate(KINDS, words, 4, 5));
    expect(generate(KINDS, words, 4, 5)).not.toEqual(generate(KINDS, words, 4, 6));
  });
});
