import type { Picture, Region } from './pictures';

/** Vẽ một tranh. SVG thuần nên in và PDF giữ nét vector. */
export function PictureSvg({
  picture,
  width,
  fill,
  label,
  background = true,
  stroke: strokeWidth = 0.6,
}: {
  picture: Picture;
  /** Cạnh hình vuông (mm). */
  width: number;
  /** Màu tô của một vùng tô được; bỏ trống thì để trắng. */
  fill?: (region: Region, index: number) => string;
  /** Số ghi trong vùng. */
  label?: (region: Region, index: number) => number | undefined;
  /** false: bỏ nền trời, mặt đất. */
  background?: boolean;
  stroke?: number;
}) {
  const regions = picture.regions.filter((r) => background || !r.background);
  const { x, y, side } = picture.box ?? { x: 0, y: 0, side: 100 };
  const unit = side / 100;
  const stroke = strokeWidth * unit;
  return (
    <svg data-picture={picture.id} width={`${width}mm`} height={`${width}mm`} viewBox={`${x - unit} ${y - unit} ${side + 2 * unit} ${side + 2 * unit}`}>
      {regions.map((region, index) => (
        <path
          key={index}
          // Một tranh có thể hiện nhiều lần trên trang nên không dùng thuộc tính id.
          data-region={`${picture.id}-${index}`}
          d={region.d}
          fill={region.color === 'den' ? '#000' : (fill?.(region, index) ?? '#fff')}
          stroke="#000"
          strokeWidth={stroke}
          strokeLinejoin="round"
        />
      ))}
      {picture.lines && (
        <path d={picture.lines} fill="none" stroke="#000" strokeWidth={stroke} strokeLinecap="round" />
      )}
      {label &&
        regions.map((region, index) => {
          const value = label(region, index);
          return value === undefined || !region.at ? null : (
            <text key={index} x={region.at[0]} y={region.at[1] + 1.4} textAnchor="middle" fontSize="4" fontWeight="700" fill="#000">
              {value}
            </text>
          );
        })}
    </svg>
  );
}
