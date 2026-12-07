import { OLI, xttFontSize } from './xtt';

export const KE_MANH = '#d8cdea';
export const KE_DAM = '#a996cf';

export type DongKhung = {
  /** Rỗng: dòng trống để tự viết. */
  text: string;
  family?: string;
  color?: string;
  kind: 'mau' | 'to' | 'trong';
};

/** Chiều cao (cùng đơn vị với `u`) của khung có `rows` dòng chữ. */
export const khungHeight = (u: number, rows: number) => (OLI.top + OLI.line * rows) * u;

/**
 * Khung ô li cho phiếu in, đơn vị mm. Dòng kẻ vẽ bằng SVG để bản in và PDF giống nhau.
 * Mỗi dòng chữ cao 12u, chân chữ ở 8u tính từ đỉnh dòng, tức luôn trên dòng kẻ đậm.
 */
export function KhungOLi({
  u,
  cols,
  rows,
  keOLi = true,
}: {
  /** Cạnh một ô li (mm). */
  u: number;
  /** Số ô li theo chiều ngang. */
  cols: number;
  rows: DongKhung[];
  keOLi?: boolean;
}) {
  const width = cols * u;
  const lines = OLI.top + OLI.line * rows.length;
  const height = lines * u;
  const across = (thick: boolean) =>
    Array.from({ length: lines + 1 }, (_, i) => i)
      .filter((i) => (i % OLI.block === 0) === thick)
      .map((i) => `M0 ${i * u}H${width}`)
      .join('');
  const down = Array.from(
    { length: Math.floor(cols / OLI.block) + 1 },
    (_, i) => `M${i * OLI.block * u} 0V${height}`,
  ).join('');

  return (
    <div className="relative" style={{ width: `${width}mm`, height: `${height}mm` }}>
      {keOLi && (
        <svg
          aria-hidden
          className="absolute inset-0 block"
          width={`${width}mm`}
          height={`${height}mm`}
          viewBox={`0 0 ${width} ${height}`}
        >
          <path data-grid="manh" d={across(false) + down} fill="none" stroke={KE_MANH} strokeWidth={0.15} />
          <path data-grid="dam" d={across(true)} fill="none" stroke={KE_DAM} strokeWidth={0.3} />
        </svg>
      )}
      {rows.map((row, i) =>
        row.text ? (
          <p
            key={i}
            data-dong={row.kind}
            lang="vi"
            className="absolute m-0 whitespace-pre"
            style={{
              left: `${OLI.block * u}mm`,
              top: `${(OLI.top + OLI.line * i) * u}mm`,
              height: `${OLI.line * u}mm`,
              fontFamily: `"${row.family}", cursive`,
              fontSize: `${xttFontSize(u)}mm`,
              lineHeight: `${OLI.line * u}mm`,
              fontVariantLigatures: 'contextual',
              color: row.color,
            }}
          >
            {row.text}
          </p>
        ) : null,
      )}
    </div>
  );
}
