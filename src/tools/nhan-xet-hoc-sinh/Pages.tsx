/** Bảng nhận xét in A4: STT, họ tên, mức học tập, phẩm chất, lời nhận xét. */
import { A4Page } from '@/core/print/A4Page';
import type { PrintFont } from '@/core/print/fonts';
import { A4, DEFAULT_MARGIN_MM, MM_PER_PX, packByHeight } from '@/core/print/paper';
import { SheetHeader } from '@/core/print/SheetHeader';
import { LEARNING_SHORT, QUALITY_SHORT, type Row } from './comment';

const CONTENT_HEIGHT = A4.portrait.height - 2 * DEFAULT_MARGIN_MM;
const FONT_PT = 11;
const LINE_MM = 5.5;
const CELL_PADDING_MM = 1.5;
/** Trường lớp, tiêu đề hai dòng và dòng chú thích viết tắt. */
const HEADER_MM = 50;
const HEADER_MM_PER_LEADING = 45;
const HEAD_ROW_LINES = 2;
/** Bề rộng cột (mm), tổng bằng bề rộng vùng in 186 mm. */
const COLUMNS = [12, 44, 16, 16, 98] as const;
const BORDER = '0.25mm solid #000';

const charWidth = (font: PrintFont) =>
  font.digitWidth * 0.95 * ((FONT_PT * 96) / 72) * MM_PER_PX;

const linesFor = (text: string, width: number, font: PrintFont) =>
  Math.max(1, Math.ceil((text.length * charWidth(font)) / (width - 2 * CELL_PADDING_MM)));

const lineHeight = (font: PrintFont) => LINE_MM * (font.leading ?? 1);

const rowHeight = (row: Row, font: PrintFont) =>
  Math.max(linesFor(row.name, COLUMNS[1], font), linesFor(row.comment, COLUMNS[4], font)) *
    lineHeight(font) +
  2 * CELL_PADDING_MM;

export function layoutRows(rows: Row[], font: PrintFont) {
  const leading = font.leading ?? 1;
  const room =
    CONTENT_HEIGHT -
    HEADER_MM -
    (leading - 1) * HEADER_MM_PER_LEADING -
    HEAD_ROW_LINES * lineHeight(font) -
    2 * CELL_PADDING_MM;
  const indexed = rows.map((row, index) => ({ row, index }));
  return packByHeight(indexed, ({ row }) => rowHeight(row, font), room);
}

function Cells({ cells, head = false }: { cells: string[]; head?: boolean }) {
  return (
    <div
      data-item
      className={`grid ${head ? 'font-bold' : ''}`}
      style={{ gridTemplateColumns: COLUMNS.map((w) => `${w}mm`).join(' ') }}
    >
      {cells.map((text, i) => (
        <div
          key={i}
          className={`[overflow-wrap:anywhere] ${i >= 2 && i <= 3 ? 'text-center' : i === 0 ? 'text-right' : ''}`}
          style={{
            padding: `${CELL_PADDING_MM}mm`,
            borderRight: BORDER,
            borderBottom: BORDER,
            borderLeft: i === 0 ? BORDER : undefined,
            borderTop: head ? BORDER : undefined,
          }}
        >
          {text}
        </div>
      ))}
    </div>
  );
}

export function CommentPages({
  rows,
  font,
  title,
  school,
}: {
  rows: Row[];
  font: PrintFont;
  title: string;
  school: string;
}) {
  return layoutRows(rows, font).map((page, p) => (
    <A4Page key={p}>
      <SheetHeader title={p ? `${title} (tiếp theo)` : title} school={school} showNameLine={false} />
      <p className="mb-[2mm] text-[9pt]">
        Học tập: HTT Hoàn thành tốt, HT Hoàn thành, CHT Chưa hoàn thành · Phẩm chất: T Tốt, Đ Đạt,
        CCG Cần cố gắng
      </p>
      <div style={{ fontSize: `${FONT_PT}pt`, lineHeight: `${lineHeight(font)}mm` }}>
        <Cells head cells={['STT', 'Họ và tên', 'Học tập', 'Phẩm chất', 'Nhận xét']} />
        {page.map(({ row, index }) => (
          <Cells
            key={index}
            cells={[
              String(index + 1),
              row.name,
              LEARNING_SHORT[row.learning],
              QUALITY_SHORT[row.quality],
              row.comment,
            ]}
          />
        ))}
      </div>
    </A4Page>
  ));
}
