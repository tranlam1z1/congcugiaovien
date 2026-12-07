/**
 * Trang bài tập ghép từ các khối cao cố định (mm). Biết trước chiều cao nên chia trang
 * không cắt ngang câu hỏi.
 */
import type { ReactNode } from 'react';
import { A4Page } from './A4Page';
import { FitLine } from './FitLine';
import type { PrintFont } from './fonts';
import { A4, DEFAULT_MARGIN_MM } from './paper';
import { SheetHeader, sheetHeaderHeight } from './SheetHeader';
import { textMetrics } from './wrap';

export type Block = {
  /** Chiều cao (mm), gồm cả khoảng cách dưới. */
  height: number;
  node: ReactNode;
  /** Câu lệnh: không để đứng một mình cuối trang. */
  keepWithNext?: boolean;
};

export const BODY_WIDTH_MM = A4.portrait.width - 2 * DEFAULT_MARGIN_MM;
export const BODY_HEIGHT_MM = A4.portrait.height - 2 * DEFAULT_MARGIN_MM;

export type HeaderOptions = { title: string; school: string; showNameLine: boolean };

/** Phần chiều cao còn lại cho nội dung ở trang đầu và các trang sau. */
export function bodyHeights(
  header: HeaderOptions,
  large: boolean,
  { leading = 1 }: Pick<PrintFont, 'leading'>,
  width = BODY_WIDTH_MM,
  height = BODY_HEIGHT_MM,
) {
  const scale = (large ? 1.35 : 1) * (1 + (leading - 1) * 0.9);
  return {
    first: height - sheetHeaderHeight(header, width) * scale - 2,
    rest: height - 14 * scale,
  };
}

export function packBlocks(blocks: readonly Block[], first: number, rest: number) {
  const pages: Block[][] = [[]];
  let used = 0;
  blocks.forEach((block, index) => {
    const limit = pages.length === 1 ? first : rest;
    let need = block.height;
    for (let i = index; blocks[i]?.keepWithNext; i++) need += blocks[i + 1]?.height ?? 0;
    // Chuỗi dài hơn cả trang thì không giữ liền được: xếp từng khối.
    if (need > rest) need = block.height;
    if (pages.at(-1)!.length && used + need > limit) {
      pages.push([]);
      used = 0;
    }
    pages.at(-1)!.push(block);
    used += block.height;
  });
  return pages;
}

export function BlockPages({
  blocks,
  header,
  studentName,
  large,
  font,
}: {
  blocks: readonly Block[];
  header: HeaderOptions;
  studentName?: string;
  large: boolean;
  font: PrintFont;
}) {
  const { first, rest } = bodyHeights(header, large, font);
  return packBlocks(blocks, first, rest).map((page, index) => (
    <A4Page key={index} large={large}>
      {index === 0 ? (
        <SheetHeader {...header} studentName={studentName} />
      ) : (
        <div className="sheet-header">
          <FitLine
            text={`${studentName ? `${studentName} · ` : ''}${header.title} (tiếp theo)`}
            width={BODY_WIDTH_MM}
            size={textMetrics(large, font).em}
            factor={textMetrics(large, font).factor}
          />
        </div>
      )}
      {page.map((block, i) => (
        <div data-item data-block key={i} style={{ height: `${block.height}mm` }}>
          {block.node}
        </div>
      ))}
    </A4Page>
  ));
}
