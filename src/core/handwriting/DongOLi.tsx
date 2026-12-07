import type { CSSProperties } from 'react';
import { PRINT_FONT_FACE_CSS, XTT_SCALE } from '@/core/print/fonts';
import { OLI } from './xtt';
import './o-li.css';

/** Khai báo @font-face của các font in (gồm 9 font XTT), cho trang không có phiếu A4. */
export function PrintFontFaces() {
  return <style dangerouslySetInnerHTML={{ __html: PRINT_FONT_FACE_CSS }} />;
}

/**
 * Khối chữ trên ô li xem trên màn hình: chữ tự xuống dòng, chân chữ luôn nằm trên dòng kẻ đậm.
 * Phiếu in và PDF dùng `KhungOLi`.
 */
export function DongOLi({
  text = '',
  family,
  u = '8px',
  mau = '#1c3faa',
  soDong = 1,
  keOLi = true,
}: {
  text?: string;
  /** font-family của một font XTT. */
  family: string;
  /** Cạnh một ô li: '8px' trên màn hình, '2mm' khi in. */
  u?: string;
  mau?: string;
  /** Số dòng kẻ tối thiểu, để có dòng trống. */
  soDong?: number;
  keOLi?: boolean;
}) {
  const style = {
    '--u': u,
    '--scale': XTT_SCALE,
    fontFamily: `"${family}", cursive`,
    color: mau,
    minHeight: `calc(${u} * ${OLI.top + OLI.line * soDong})`,
  } as CSSProperties;
  return (
    <span
      className={`o-li${keOLi ? '' : ' o-li--khong-ke'}`}
      style={style}
      lang="vi"
    >
      {text}
    </span>
  );
}
