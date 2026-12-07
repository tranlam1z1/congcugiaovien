import { createRng } from '@/core/rng';
import { ANTONYMS, GROUPS, PATTERNS, PUNCTUATION, SYNONYMS, type Group } from './bank';

export const KINDS = ['tu-loai', 'dau-cau', 'mau-cau', 'trai-nghia', 'dong-nghia'] as const;
export type Kind = (typeof KINDS)[number];

export const KIND_LABEL: Record<Kind, string> = {
  'tu-loai': 'Xếp từ: sự vật, hoạt động, đặc điểm',
  'dau-cau': 'Điền dấu câu',
  'mau-cau': 'Đặt câu theo mẫu',
  'trai-nghia': 'Từ trái nghĩa',
  'dong-nghia': 'Từ đồng nghĩa',
};

/** Tách danh sách từ cách nhau bằng dấu phẩy hoặc xuống dòng; bỏ trùng, giới hạn độ dài. */
export const wordList = (text: string) => [
  ...new Set(
    String(text)
      .normalize('NFC')
      .split(/[,;\n]/)
      .map((word) => word.replace(/\s+/g, ' ').trim().slice(0, 24))
      .filter(Boolean),
  ),
];

export function generate(kinds: readonly Kind[], words: Record<Group, string[]>, count: number, seed: number) {
  const rng = createRng(seed);
  const picked = Object.fromEntries(
    GROUPS.map((group) => [group, rng.shuffle(words[group]).slice(0, count)]),
  ) as Record<Group, string[]>;
  return kinds.map((kind) => {
    switch (kind) {
      case 'tu-loai':
        return { kind, mixed: rng.shuffle(GROUPS.flatMap((g) => picked[g])), groups: picked };
      case 'dau-cau':
        return { kind, sentences: rng.shuffle(PUNCTUATION).slice(0, count) };
      case 'mau-cau':
        return { kind, patterns: PATTERNS.map((p) => ({ ...p, hint: rng.pick(p.hints) })) };
      case 'trai-nghia':
        return { kind, pairs: rng.shuffle(ANTONYMS).slice(0, count * 2) };
      case 'dong-nghia':
        return { kind, pairs: rng.shuffle(SYNONYMS).slice(0, count * 2) };
    }
  });
}

export type Exercise = ReturnType<typeof generate>[number];
