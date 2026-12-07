/** Font dựng chữ mẫu thành đường nét (`cursive.ts`): 6 font mẫu XTT KCM, 3 font nét chấm và Playwrite VN. */
import playwrite from '@expo-google-fonts/playwrite-vn/400Regular/PlaywriteVN_400Regular.ttf?url';
import { getPrintFont } from '@/core/print/fonts';
import { X_HEIGHT } from './cursive';
import { XTT_FONTS, xttFont } from './xtt';

export type HandwritingFont = {
  value: string;
  label: string;
  url: string;
  /** Chiều cao chữ thường (đơn vị font). */
  xHeight: number;
  /** Font XTT: chữ cao đúng 2 ô li khi đặt cỡ chữ 2 ô. */
  xtt: boolean;
  /** Font nét chấm cùng kiểu, dùng cho dòng tô "nét chấm" thay cho chấm tự dựng. */
  dotted?: string;
};

/** Chữ thường XTT cao 400 đơn vị = 2 ô li. */
const XTT_X_HEIGHT = 400;

const xtt = (id: string) => getPrintFont(id).files[0]!.url;

/** Font chọn được làm chữ mẫu. Mặc định là font đầu tiên. */
export const HANDWRITING_FONTS: HandwritingFont[] = [
  ...XTT_FONTS.filter((f) => f.nhom !== 'cham').map((f) => ({
    value: f.id,
    label: `XTT ${f.ten.toLowerCase()}`,
    url: xtt(f.id),
    xHeight: XTT_X_HEIGHT,
    xtt: true,
    dotted: xttFont('cham', f.kieu).id,
  })),
  {
    value: 'playwrite',
    label: 'Playwrite VN (giấy phép mở)',
    url: playwrite,
    xHeight: X_HEIGHT,
    xtt: false,
  },
];

const DOTTED_FONTS: HandwritingFont[] = XTT_FONTS.filter((f) => f.nhom === 'cham').map((f) => ({
  value: f.id,
  label: `XTT ${f.ten.toLowerCase()}`,
  url: xtt(f.id),
  xHeight: XTT_X_HEIGHT,
  xtt: true,
}));

/** Font mẫu theo mã đã lưu; mã lạ về font mặc định. */
export const findHandwritingFont = (value: string) =>
  HANDWRITING_FONTS.find((f) => f.value === value) ?? HANDWRITING_FONTS[0]!;

/** Mọi font dựng được, kể cả font nét chấm. */
export const anyHandwritingFont = (value: string) =>
  [...HANDWRITING_FONTS, ...DOTTED_FONTS].find((f) => f.value === value) ??
  HANDWRITING_FONTS.find((f) => f.value === 'playwrite')!;
