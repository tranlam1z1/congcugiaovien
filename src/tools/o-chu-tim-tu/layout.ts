/**
 * Cỡ ô và chia trang. Lưới luôn nằm trọn ở trang đầu; danh sách từ và gợi ý xếp tiếp
 * bên dưới, hết chỗ thì sang trang sau, không cắt đôi dòng nào.
 */
import type { PrintFont } from '@/core/print/fonts';
import { A4, DEFAULT_MARGIN_MM, MM_PER_PX, packByHeight, paginate } from '@/core/print/paper';

export const CONTENT_WIDTH = A4.portrait.width - 2 * DEFAULT_MARGIN_MM;
const CONTENT_HEIGHT = A4.portrait.height - 2 * DEFAULT_MARGIN_MM;

/** [chữ thường, chữ to] */
const FONT_PT = [13, 17];
const LINE_MM = [7, 9];
/** Đầu phiếu (trường, họ tên, tiêu đề hai dòng) và câu lệnh tối đa hai dòng. */
const HEADER_MM = [62, 80];
const HEADER_MM_PER_LEADING = 45;
export const GAP_MM = 4;
const MAX_CELL_MM = 13;
const CROSSWORD_MAX_CELL_MM = 11;
/** Phần trang đầu tối đa dành cho lưới ô chữ, còn lại cho gợi ý. */
const CROSSWORD_GRID_SHARE = 0.55;
/** Phần trang đầu tối đa danh sách từ được chiếm khi thu nhỏ lưới tìm từ. */
const WORD_LIST_SHARE = 0.4;
/** Thêm chỗ cho số thứ tự trong cột danh sách từ. */
const WORD_EXTRA_CHARS = 3;
const MAX_LIST_COLUMNS = 4;

export type Style = { font: PrintFont; large: boolean };

const size = ({ large }: Style) => (large ? 1 : 0);
const leading = ({ font }: Style) => font.leading ?? 1;
const em = (style: Style) => ((FONT_PT[size(style)]! * 96) / 72) * MM_PER_PX;
/** Bề rộng ước lượng dư của một ký tự (mm). */
const charWidth = (style: Style) => style.font.digitWidth * 0.95 * em(style);

export const lineHeight = (style: Style) => LINE_MM[size(style)]! * leading(style);

const available = (style: Style) =>
  CONTENT_HEIGHT - HEADER_MM[size(style)]! - (leading(style) - 1) * HEADER_MM_PER_LEADING;

export type Block =
  | { kind: 'grid'; height: number }
  | { kind: 'words'; words: string[]; start: number; height: number }
  | { kind: 'heading'; text: string; height: number }
  | { kind: 'clue'; text: string; height: number };

/** Số cột danh sách từ sao cho từ dài nhất nằm trên một dòng. */
export function listColumns(words: string[], style: Style) {
  const longest = Math.max(1, ...words.map((w) => w.length)) + WORD_EXTRA_CHARS;
  const width = longest * charWidth(style);
  const fit = Math.floor((CONTENT_WIDTH + GAP_MM) / (width + GAP_MM));
  return Math.max(1, Math.min(MAX_LIST_COLUMNS, fit));
}

export function wordSearchLayout(gridSize: number, words: string[], style: Style) {
  const room = available(style);
  const line = lineHeight(style);
  const columns = listColumns(words, style);
  const rows = paginate(words, columns);
  const listHeight = rows.length ? GAP_MM + rows.length * line : 0;
  const cell = Math.min(
    MAX_CELL_MM,
    CONTENT_WIDTH / gridSize,
    (room - Math.min(listHeight, room * WORD_LIST_SHARE)) / gridSize,
  );
  const blocks: Block[] = [
    { kind: 'grid', height: cell * gridSize + GAP_MM },
    ...rows.map((row, i) => ({
      kind: 'words' as const,
      words: row,
      start: i * columns,
      height: line,
    })),
  ];
  return { cell, columns, pages: packByHeight(blocks, (b) => b.height, room) };
}

export type ClueSection = { title: string; clues: string[] };

export function crosswordLayout(
  width: number,
  height: number,
  sections: ClueSection[],
  style: Style,
) {
  const room = available(style);
  const line = lineHeight(style);
  const perLine = Math.max(1, Math.floor(CONTENT_WIDTH / charWidth(style)));
  const cell =
    width && height
      ? Math.min(
          CROSSWORD_MAX_CELL_MM,
          CONTENT_WIDTH / width,
          (room * CROSSWORD_GRID_SHARE) / height,
        )
      : 0;
  const blocks: Block[] = [
    { kind: 'grid', height: cell * height + GAP_MM },
    ...sections.flatMap((section) => [
      { kind: 'heading' as const, text: section.title, height: line + GAP_MM / 2 },
      ...section.clues.map((text) => ({
        kind: 'clue' as const,
        text,
        height: Math.ceil(text.length / perLine) * line,
      })),
    ]),
  ];
  return { cell, pages: packByHeight(blocks, (b) => b.height, room) };
}
