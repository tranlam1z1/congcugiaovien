/** Ghép lời nhận xét từ kho câu, xuất CSV và văn bản để chép. Logic thuần. */
import { createRng } from '@/core/rng';
import { ADVICE, BODY, OPENING, QUALITY, type Focus, type Learning, type Quality } from './bank';

export type { Focus, Learning, Quality };
export type Address = 'em' | 'con' | 'ten';

export const LEARNING_LABEL: Record<Learning, string> = {
  htt: 'Hoàn thành tốt',
  ht: 'Hoàn thành',
  cht: 'Chưa hoàn thành',
};
export const LEARNING_SHORT: Record<Learning, string> = { htt: 'HTT', ht: 'HT', cht: 'CHT' };

export const QUALITY_LABEL: Record<Quality, string> = { t: 'Tốt', d: 'Đạt', ccg: 'Cần cố gắng' };
export const QUALITY_SHORT: Record<Quality, string> = { t: 'T', d: 'Đ', ccg: 'CCG' };

export const LEARNINGS = Object.keys(LEARNING_LABEL) as Learning[];
export const QUALITIES = Object.keys(QUALITY_LABEL) as Quality[];

/** Riêng từng em: mức khác mức chung, lần viết lại, lời đã sửa tay. */
export type StudentNote = {
  learning?: Learning;
  quality?: Quality;
  variant?: number;
  text?: string;
};

export type Settings = {
  address: Address;
  focus: Focus;
  learning: Learning;
  quality: Quality;
  seed: number;
};

/** Tên gọi: chữ cuối của họ tên ("Nguyễn Minh An" thành "An"). */
export const givenName = (fullName: string) => fullName.trim().split(/\s+/).at(-1) ?? fullName;

function subject(address: Address, fullName: string) {
  if (address === 'ten') {
    const name = givenName(fullName);
    return { start: name, middle: name };
  }
  const word = address === 'con' ? 'con' : 'em';
  return { start: word[0]!.toUpperCase() + word.slice(1), middle: word };
}

/** Băm chuỗi để mỗi em có lời khác nhau dù cùng mức. */
function hash(text: string) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return h >>> 0;
}

export function levelsOf(note: StudentNote | undefined, settings: Settings) {
  return {
    learning: note?.learning ?? settings.learning,
    quality: note?.quality ?? settings.quality,
  };
}

/** Lời nhận xét tự sinh, chưa tính phần sửa tay. */
export function writeComment(name: string, note: StudentNote | undefined, settings: Settings) {
  const { learning, quality } = levelsOf(note, settings);
  const rng = createRng(hash(name) ^ (settings.seed + (note?.variant ?? 0) * 7919));
  const { start, middle } = subject(settings.address, name);
  return [
    rng.pick(OPENING[learning]),
    rng.pick(BODY[settings.focus][learning]),
    rng.pick(QUALITY[quality]),
    rng.pick(ADVICE[learning]),
  ]
    .join(' ')
    .replaceAll('{S}', start)
    .replaceAll('{s}', middle);
}

export type Row = { name: string; learning: Learning; quality: Quality; comment: string };

export function buildRows(
  names: string[],
  notes: Record<string, StudentNote>,
  settings: Settings,
): Row[] {
  return names.map((name) => {
    const note = notes[name];
    return {
      name,
      ...levelsOf(note, settings),
      comment: note?.text ?? writeComment(name, note, settings),
    };
  });
}

const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();

/** Ô CSV an toàn: bọc ngoặc kép, chặn công thức khi mở bằng Excel. */
export function csvCell(value: string | number) {
  let text = oneLine(String(value));
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

const HEADER = ['STT', 'Họ và tên', 'Học tập', 'Phẩm chất', 'Nhận xét'];

/** CSV có BOM để Excel đọc đúng tiếng Việt. */
export function toCsv(rows: Row[]) {
  const lines = [
    HEADER,
    ...rows.map((r, i) => [
      i + 1,
      r.name,
      LEARNING_LABEL[r.learning],
      QUALITY_LABEL[r.quality],
      r.comment,
    ]),
  ].map((cells) => cells.map(csvCell).join(','));
  return `﻿${lines.join('\r\n')}\r\n`;
}

/** Văn bản chép: cột cách nhau bằng tab, dán vào Excel thành từng cột. */
export function toClipboardText(rows: Row[]) {
  return rows
    .map((r) =>
      [r.name, LEARNING_LABEL[r.learning], QUALITY_LABEL[r.quality], oneLine(r.comment)].join('\t'),
    )
    .join('\n');
}
