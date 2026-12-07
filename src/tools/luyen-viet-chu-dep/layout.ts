/** Chia nội dung thành cụm "mẫu + tô + trống" và xếp vào trang A4. Kích thước tính bằng mm. */
import type { DongKhung } from '@/core/handwriting/KhungOLi';
import { MAX_PAGES, parseLines } from '@/core/handwriting/lines';
import { OLI, wrapXtt } from '@/core/handwriting/xtt';
import { sheetHeaderHeight } from '@/core/print/SheetHeader';
import type { PhieuLuyenViet } from './options';

/** Lề trên dưới 12 mm; vùng chữ rộng 180 mm, cao 273 mm. */
export const PAGE = { margin: 12, width: 180, height: 273 } as const;

/** Phần chừa cho dòng "Thứ … ngày … tháng … năm …". */
export const DATE_HEIGHT = 8;

/**
 * Bảng bề rộng tính chữ chưa nối nét; nét nối (calt) làm dòng dài thêm tới khoảng 2 ô li,
 * nên chừa thêm cho chữ không chạm mép phải.
 */
const CALT_SLACK = 3;

export const headerHeight = (phieu: PhieuLuyenViet) =>
  sheetHeaderHeight({ title: phieu.tieuDe, school: '', showNameLine: phieu.hoTen }, PAGE.width) +
  (phieu.ngay ? DATE_HEIGHT : 0);

/** Số ô li theo chiều ngang của khung (bội của một ô lớn). */
export const colsOf = ({ u }: PhieuLuyenViet) =>
  Math.floor(PAGE.width / (u * OLI.block)) * OLI.block;

/** Bề rộng chữ tối đa (ô li): trừ một ô lớn thụt đầu dòng. */
const textCells = (phieu: PhieuLuyenViet) => colsOf(phieu) - OLI.block - CALT_SLACK;

/** Số dòng chữ (mỗi dòng cao 12u) vừa một trang. */
export const rowsPerPage = (phieu: PhieuLuyenViet) =>
  Math.max(
    1,
    Math.floor((PAGE.height - headerHeight(phieu) - OLI.top * phieu.u) / (OLI.line * phieu.u)),
  );

export function buildClusters(phieu: PhieuLuyenViet) {
  const lines = parseLines(phieu.noiDung);
  /** Dòng mẫu dài hơn một dòng kẻ (đánh số từ 1). */
  const long: number[] = [];
  const clusters = lines.map((line, index) => {
    const pieces = wrapXtt(line, textCells(phieu));
    if (pieces.length > 1) long.push(index + 1);
    const { fontMau, fontTo, mauMau, mauTo } = phieu;
    return [
      ...pieces.map((text): DongKhung => ({ text, kind: 'mau', family: fontMau.family, color: mauMau })),
      ...Array.from({ length: phieu.soDongTo }, () =>
        pieces.map((text): DongKhung => ({ text, kind: 'to', family: fontTo.family, color: mauTo })),
      ).flat(),
      ...Array.from({ length: phieu.soDongTrong }, (): DongKhung => ({ text: '', kind: 'trong' })),
    ];
  });
  return { clusters, long };
}

/**
 * Xếp cụm vào trang: cụm vừa một trang thì không bị tách; cụm dài hơn cả trang mới chia dòng.
 * `dropped` là số dòng vượt giới hạn trang.
 */
export function layoutPages(clusters: DongKhung[][], perPage: number) {
  const pages: DongKhung[][] = [];
  let current: DongKhung[] = [];
  const flush = () => {
    if (current.length) pages.push(current);
    current = [];
  };
  for (const cluster of clusters) {
    if (current.length + cluster.length > perPage) flush();
    for (const row of cluster) {
      if (current.length === perPage) flush();
      current.push(row);
    }
  }
  flush();
  const kept = pages.slice(0, MAX_PAGES);
  const dropped = pages.slice(MAX_PAGES).reduce((sum, page) => sum + page.length, 0);
  return { pages: kept, dropped };
}
