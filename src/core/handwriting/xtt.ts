/**
 * Bộ 9 font XTT KCM và công thức canh ô li.
 *
 * Số đo chung của cả 9 font: unitsPerEm 2048, ascent/descent 1400/−600, chữ thường cao 400,
 * nên 1 ô li = 200 đơn vị font. Gọi `u` là cạnh một ô li:
 * - cỡ chữ 10,24u: khối chữ (1400 + 600)/2048 × 10,24u = 10u;
 * - cao dòng 12u (3 ô lớn): nửa khoảng dư 1u, chân chữ ở 1u + 7u = 8u tính từ đỉnh dòng;
 * - đệm trên 4u: chân chữ dòng đầu ở 12u. Chân chữ luôn trùng dòng kẻ đậm (mỗi 4u).
 * Cao dòng phải là bội của 4u. Đừng chỉnh các hệ số này cho "đẹp": lệch là sai ô li.
 *
 * Font đăng ký ở `core/print/fonts.ts` có `size-adjust` = XTT_SCALE, nên cỡ chữ CSS chia lại.
 */
import { getPrintFont, XTT_SCALE, type PrintFontId } from '@/core/print/fonts';
import { wrap } from './lines';
import { XTT_WIDTHS } from './xttWidths';

export type NhomFont = 'cham' | 'deu' | 'thanhDam';
export type KieuFont = 'C' | 'G' | 'KH';

export const NHOM_FONT = [
  { value: 'cham', ma: 'td', label: 'Nét chấm (tô)' },
  { value: 'deu', ma: 'tvnd', label: 'Nét đều' },
  { value: 'thanhDam', ma: 'tvtd', label: 'Nét thanh đậm' },
] as const satisfies readonly { value: NhomFont; ma: string; label: string }[];

/** Chưa rõ nghĩa C / G / KH nên chỉ hiện đúng ký hiệu. */
export const KIEU_FONT = [
  { value: 'C', label: 'Kiểu C' },
  { value: 'G', label: 'Kiểu G' },
  { value: 'KH', label: 'Kiểu KH' },
] as const satisfies readonly { value: KieuFont; label: string }[];

export type FontXTT = {
  id: PrintFontId;
  /** font-family đã đăng ký. */
  family: string;
  nhom: NhomFont;
  kieu: KieuFont;
  ten: string;
};

export const XTT_FONTS: FontXTT[] = NHOM_FONT.flatMap((nhom) =>
  KIEU_FONT.map((kieu) => {
    const id = `xtt-${nhom.ma}${kieu.value.toLowerCase()}` as PrintFontId;
    return {
      id,
      family: getPrintFont(id).family,
      nhom: nhom.value,
      kieu: kieu.value,
      ten: `${nhom.label} – ${kieu.label}`,
    };
  }),
);

export const xttFont = (nhom: NhomFont, kieu: KieuFont) =>
  XTT_FONTS.find((f) => f.nhom === nhom && f.kieu === kieu)!;

export const findXttFont = (id: string) => XTT_FONTS.find((f) => f.id === id) ?? XTT_FONTS[3]!;

export const isKieu = (value: unknown): value is KieuFont =>
  KIEU_FONT.some((k) => k.value === value);

/** Hệ số theo `u` (xem đầu file). */
export const OLI = {
  fontSize: 10.24,
  line: 12,
  top: 4,
  /** Một ô lớn: dòng kẻ đậm và kẻ dọc. */
  block: 4,
} as const;

/** Cỡ chữ CSS (cùng đơn vị với `u`) cho font XTT đã phóng bằng size-adjust. */
export const xttFontSize = (u: number) => (OLI.fontSize * u) / XTT_SCALE;

/** Bề rộng ký tự lạ (không có trong font) tính dư. */
const UNKNOWN_WIDTH = 3;

/** Bề rộng một đoạn chữ, tính bằng ô li. */
export const xttWidth = (text: string) =>
  [...text.normalize('NFC')].reduce((sum, char) => sum + (XTT_WIDTHS.get(char) ?? UNKNOWN_WIDTH), 0);

/** Các ký tự font XTT không có (sẽ hiện ô vuông hoặc font khác). */
export const xttMissing = (text: string) =>
  [...new Set(text.normalize('NFC'))].filter((char) => !/\s/.test(char) && !XTT_WIDTHS.has(char));

/** Ngắt câu thành các dòng rộng không quá `cells` ô li. */
export const wrapXtt = (line: string, cells: number) =>
  wrap(line, (text) => xttWidth(text) <= cells);

/** Chờ font tải xong trước khi in hay xuất PDF. */
export async function taiFont(families: string[]) {
  await Promise.all(families.map((family) => document.fonts.load(`20px "${family}"`, 'Ăâđ')));
  await document.fonts.ready;
}
