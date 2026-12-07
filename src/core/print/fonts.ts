/**
 * Font chọn được trên phiếu in, tự host. Đều giấy phép OFL, trừ các font XTTKCM
 * (thư mục `font/`): bản quyền Xa Trục Thảo (Thủy Nguyễn), cấm thương mại dưới
 * mọi hình thức.
 * Xem trước và PDF dùng chung file TTF nên khớp nhau.
 * HP001 chờ file và giấy phép của tác giả (PRD "Các điểm cần chốt").
 */
import andika from '@expo-google-fonts/andika/400Regular/Andika_400Regular.ttf?url';
import andikaBold from '@expo-google-fonts/andika/700Bold/Andika_700Bold.ttf?url';
import itim from '@expo-google-fonts/itim/400Regular/Itim_400Regular.ttf?url';
import mali from '@expo-google-fonts/mali/400Regular/Mali_400Regular.ttf?url';
import maliBold from '@expo-google-fonts/mali/700Bold/Mali_700Bold.ttf?url';
import pangolin from '@expo-google-fonts/pangolin/400Regular/Pangolin_400Regular.ttf?url';
import patrickHand from '@expo-google-fonts/patrick-hand/400Regular/PatrickHand_400Regular.ttf?url';
import playpen from '@expo-google-fonts/playpen-sans/400Regular/PlaypenSans_400Regular.ttf?url';
import playpenBold from '@expo-google-fonts/playpen-sans/700Bold/PlaypenSans_700Bold.ttf?url';
import playwrite from '@expo-google-fonts/playwrite-vn/400Regular/PlaywriteVN_400Regular.ttf?url';
import quicksand from '@expo-google-fonts/quicksand/400Regular/Quicksand_400Regular.ttf?url';
import quicksandBold from '@expo-google-fonts/quicksand/700Bold/Quicksand_700Bold.ttf?url';
import tvndc from '../../../font/XTTKCM-TVNDC.ttf?url';
import tvndg from '../../../font/XTTKCM-TVNDG.ttf?url';
import tvndkh from '../../../font/XTTKCM-TVNDKH.ttf?url';
import tvtdc from '../../../font/XTTKCM-TVTDC.ttf?url';
import tvtdg from '../../../font/XTTKCM-TVTDG.ttf?url';
import tvtdkh from '../../../font/XTTKCM-TVTDKH.ttf?url';
import tdc from '../../../font/XTTKCM-TDC.ttf?url';
import tdg from '../../../font/XTTKCM-TDG.ttf?url';
import tdkh from '../../../font/XTTKCM-TDKH.ttf?url';

export type PrintFont = {
  id: string;
  label: string;
  family: string;
  /** Bề rộng chữ số tính theo em, để ước lượng số cột vừa trang. */
  digitWidth: number;
  /** Hệ số giãn dòng thêm cho font nét cao (chữ viết tay). */
  leading?: number;
  /** Phóng font có chữ nhỏ so với cỡ chữ khai báo, để ngang với các font khác. */
  scale?: number;
  /** Chữ nối nét bằng `calt` (font XTT): trang A4 bật `font-variant-ligatures: contextual`. */
  joined?: boolean;
  /** Rỗng: font đã nạp sẵn cho giao diện. */
  files: { weight: number; url: string }[];
};

const faces = (regular: string, bold?: string) => [
  { weight: 400, url: regular },
  ...(bold ? [{ weight: 700, url: bold }] : []),
];

/** Font XTT khai báo chữ nhỏ trong em: phóng 2,2 lần bằng size-adjust (cả xem trước lẫn PDF). */
export const XTT_SCALE = 2.2;

export const PRINT_FONTS = [
  { id: 'be-vietnam-pro', label: 'Be Vietnam Pro', family: 'Be Vietnam Pro', digitWidth: 0.68, files: [] },
  { id: 'andika', label: 'Andika', family: 'Andika', digitWidth: 0.59, files: faces(andika, andikaBold) },
  { id: 'mali', label: 'Mali', family: 'Mali', digitWidth: 0.62, files: faces(mali, maliBold) },
  { id: 'playpen-sans', label: 'Playpen Sans', family: 'Playpen Sans', digitWidth: 0.74, files: faces(playpen, playpenBold) },
  { id: 'quicksand', label: 'Quicksand', family: 'Quicksand', digitWidth: 0.6, files: faces(quicksand, quicksandBold) },
  { id: 'itim', label: 'Itim', family: 'Itim', digitWidth: 0.62, files: faces(itim) },
  { id: 'patrick-hand', label: 'Patrick Hand', family: 'Patrick Hand', digitWidth: 0.5, files: faces(patrickHand) },
  { id: 'pangolin', label: 'Pangolin', family: 'Pangolin', digitWidth: 0.69, files: faces(pangolin) },
  { id: 'playwrite-vn', label: 'Playwrite VN (viết tay)', family: 'Playwrite VN', digitWidth: 1.02, leading: 1.35, files: faces(playwrite) },
  { id: 'xtt-tvndc', label: 'XTT nét đều – Kiểu C', family: 'XTTKCM-TVNDC', digitWidth: 0.64, leading: 1.35, scale: XTT_SCALE, joined: true, files: faces(tvndc) },
  { id: 'xtt-tvndg', label: 'XTT nét đều – Kiểu G', family: 'XTTKCM-TVNDG', digitWidth: 0.64, leading: 1.35, scale: XTT_SCALE, joined: true, files: faces(tvndg) },
  { id: 'xtt-tvndkh', label: 'XTT nét đều – Kiểu KH', family: 'XTTKCM-TVNDKH', digitWidth: 0.64, leading: 1.35, scale: XTT_SCALE, joined: true, files: faces(tvndkh) },
  { id: 'xtt-tvtdc', label: 'XTT nét thanh đậm – Kiểu C', family: 'XTTKCM-TVTDC', digitWidth: 0.64, leading: 1.35, scale: XTT_SCALE, joined: true, files: faces(tvtdc) },
  { id: 'xtt-tvtdg', label: 'XTT nét thanh đậm – Kiểu G', family: 'XTTKCM-TVTDG', digitWidth: 0.64, leading: 1.35, scale: XTT_SCALE, joined: true, files: faces(tvtdg) },
  { id: 'xtt-tvtdkh', label: 'XTT nét thanh đậm – Kiểu KH', family: 'XTTKCM-TVTDKH', digitWidth: 0.64, leading: 1.35, scale: XTT_SCALE, joined: true, files: faces(tvtdkh) },
  { id: 'xtt-tdc', label: 'XTT nét chấm (tô) – Kiểu C', family: 'XTTKCM-TDC', digitWidth: 0.64, leading: 1.35, scale: XTT_SCALE, joined: true, files: faces(tdc) },
  { id: 'xtt-tdg', label: 'XTT nét chấm (tô) – Kiểu G', family: 'XTTKCM-TDG', digitWidth: 0.64, leading: 1.35, scale: XTT_SCALE, joined: true, files: faces(tdg) },
  { id: 'xtt-tdkh', label: 'XTT nét chấm (tô) – Kiểu KH', family: 'XTTKCM-TDKH', digitWidth: 0.64, leading: 1.35, scale: XTT_SCALE, joined: true, files: faces(tdkh) },
] as const satisfies readonly PrintFont[];

export type PrintFontId = (typeof PRINT_FONTS)[number]['id'];

/** Giá trị đã lưu mà không còn font đó thì về font mặc định. */
export const getPrintFont = (id: string): PrintFont =>
  PRINT_FONTS.find((font) => font.id === id) ?? PRINT_FONTS[0];

/** Trình duyệt chỉ tải file khi trang A4 thật sự dùng tới font. */
export const PRINT_FONT_FACE_CSS = (PRINT_FONTS as readonly PrintFont[]).flatMap((font) =>
  font.files.map(
    (file) =>
      `@font-face{font-family:'${font.family}';font-weight:${file.weight};font-display:block;src:url('${file.url}') format('truetype')${font.scale ? `;size-adjust:${font.scale * 100}%` : ''}}`,
  ),
).join('');
