import { textWidthEm } from './textWidth';

/**
 * Một dòng chữ tự thu nhỏ cho vừa bề rộng. PDF không cắt chữ tràn khung nên phải co cỡ chữ.
 */
export function FitLine({
  text,
  width,
  size,
  factor = 1,
  bold = false,
  className = '',
}: {
  text: string;
  /** Bề rộng được dùng (mm). */
  width: number;
  /** Cỡ chữ mong muốn (mm). */
  size: number;
  /** Font rộng hơn Be Vietnam Pro bao nhiêu lần. */
  factor?: number;
  bold?: boolean;
  className?: string;
}) {
  const fit = width / (Math.max(0.1, textWidthEm(text)) * factor * (bold ? 1.1 : 1.02));
  return (
    <p
      className={`whitespace-pre ${bold ? 'font-bold' : ''} ${className}`}
      style={{ fontSize: `${Math.min(size, fit)}mm`, lineHeight: `${size * 1.5}mm` }}
    >
      {text}
    </p>
  );
}
