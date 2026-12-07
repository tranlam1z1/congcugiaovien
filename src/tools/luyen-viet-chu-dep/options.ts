/** Tùy chọn của phiếu luyện viết chữ đẹp và cách ép giá trị đã lưu về hợp lệ. */
import { isKieu, xttFont, type FontXTT, type KieuFont } from '@/core/handwriting/xtt';

export const CAP_DO = [
  { value: 'coBan', label: 'Cơ bản (nét đều)' },
  { value: 'nangCao', label: 'Nâng cao (nét thanh đậm)' },
] as const;
export type CapDo = (typeof CAP_DO)[number]['value'];

/** Cạnh một ô li (mm). 2 mm là vở ô li chuẩn. */
export const O_LI = [
  { value: '2', label: '2 mm (vở chuẩn)' },
  { value: '2.5', label: '2,5 mm (to hơn)' },
] as const;

export const MAX_DONG = 6;

export const SAMPLES = [
  { label: 'Câu mẫu', text: ['Trường học Bác Hồ', 'Uống nước nhớ nguồn', 'Bé chăm ngoan, học giỏi.'].join('\n') },
  { label: 'Vần', text: ['ăn ăng', 'ân âng', 'ôn ông', 'ơn ơt'].join('\n') },
  { label: 'Ca dao', text: ['Công cha như núi Thái Sơn', 'Nghĩa mẹ như nước trong nguồn chảy ra'].join('\n') },
  { label: 'Chữ hoa', text: ['A Ă Â B C D Đ', 'E Ê G H I K L', 'M N O Ô Ơ P Q', 'R S T U Ư V X Y'].join('\n') },
] as const;

export const DEFAULT_TITLE = 'Luyện viết chữ đẹp';

export const DEFAULTS = {
  tieuDe: '',
  /** Mỗi dòng là một dòng mẫu. */
  noiDung: SAMPLES[0].text as string,
  capDo: 'coBan' as CapDo,
  /** Dùng chung cho dòng mẫu và dòng tô. */
  kieu: 'C' as KieuFont,
  soDongTo: 2,
  soDongTrong: 2,
  u: 2,
  mauMau: '#1c3faa',
  mauTo: '#9aa0aa',
  keOLi: true,
  hoTen: true,
  ngay: true,
};

export type Options = typeof DEFAULTS;

const within = (value: number, min: number, max: number, fallback: number) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;

const color = (value: unknown, fallback: string) =>
  typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;

/** Phiếu đã chuẩn hoá (mục 5.1 của tài liệu font XTT KCM). */
export type PhieuLuyenViet = {
  tieuDe: string;
  noiDung: string;
  capDo: CapDo;
  kieu: KieuFont;
  soDongTo: number;
  soDongTrong: number;
  /** Cạnh một ô li (mm). */
  u: 2 | 2.5;
  mauMau: string;
  mauTo: string;
  keOLi: boolean;
  hoTen: boolean;
  ngay: boolean;
  /** Font dòng mẫu: nét đều (cơ bản) hoặc nét thanh đậm (nâng cao). */
  fontMau: FontXTT;
  /** Font dòng tô: nét chấm cùng kiểu. */
  fontTo: FontXTT;
};

export function resolve(options: Options): PhieuLuyenViet {
  const capDo: CapDo = options.capDo === 'nangCao' ? 'nangCao' : 'coBan';
  const kieu: KieuFont = isKieu(options.kieu) ? options.kieu : DEFAULTS.kieu;
  return {
    tieuDe: String(options.tieuDe ?? '').trim() || DEFAULT_TITLE,
    noiDung: String(options.noiDung ?? ''),
    capDo,
    kieu,
    soDongTo: within(options.soDongTo, 0, MAX_DONG, DEFAULTS.soDongTo),
    soDongTrong: within(options.soDongTrong, 0, MAX_DONG, DEFAULTS.soDongTrong),
    u: Number(options.u) === 2.5 ? 2.5 : 2,
    mauMau: color(options.mauMau, DEFAULTS.mauMau),
    mauTo: color(options.mauTo, DEFAULTS.mauTo),
    keOLi: options.keOLi !== false,
    hoTen: Boolean(options.hoTen),
    ngay: Boolean(options.ngay),
    fontMau: xttFont(capDo === 'nangCao' ? 'thanhDam' : 'deu', kieu),
    fontTo: xttFont('cham', kieu),
  };
}
