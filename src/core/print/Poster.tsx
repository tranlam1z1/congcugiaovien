/**
 * Poster chữ lớn ghép từ nhiều tờ A4. Bố cục tính trên khung 210 × 297, phóng theo khổ ghép;
 * mỗi tờ in một phần, phần ngoài tờ bị mép giấy cắt đi.
 */
import { A4Page } from './A4Page';
import { A4 } from './paper';

export type PosterItem = {
  text: string;
  /** Tâm dòng chữ trên khung 210 × 297 (mm). */
  x: number;
  y: number;
  size: number;
  color?: string;
};

export const POSTER_SIZES = ['a4', 'a3', 'a2'] as const;
export type PosterSize = (typeof POSTER_SIZES)[number];

export const POSTER_LABEL: Record<PosterSize, string> = {
  a4: 'A4 (1 tờ)',
  a3: 'A3 (ghép 2 tờ A4 ngang)',
  a2: 'A2 (ghép 4 tờ A4 dọc)',
};

const LAYOUT = {
  a4: { scale: 1, columns: 1, rows: 1, orientation: 'portrait' },
  a3: { scale: Math.SQRT2, columns: 1, rows: 2, orientation: 'landscape' },
  a2: { scale: 2, columns: 2, rows: 2, orientation: 'portrait' },
} as const;

export const posterOrientation = (size: PosterSize) => LAYOUT[size].orientation;

export function PosterPages({ items, size }: { items: PosterItem[]; size: PosterSize }) {
  const { scale, columns, rows, orientation } = LAYOUT[size];
  const page = A4[orientation];
  return Array.from({ length: columns * rows }, (_, index) => {
    const left = (index % columns) * page.width;
    const top = Math.floor(index / columns) * page.height;
    return (
      <A4Page key={index} margin={0}>
        <svg width={`${page.width}mm`} height={`${page.height}mm`} viewBox={`0 0 ${page.width} ${page.height}`}>
          {items.map((item, i) => {
            const y = item.y * scale - top;
            const height = item.size * scale;
            if (y < -height || y > page.height + height) return null;
            return (
              <text
                key={i}
                x={item.x * scale - left}
                y={y + height * 0.35}
                fontSize={height}
                fontWeight={700}
                textAnchor="middle"
                fill={item.color ?? '#000000'}
              >
                {item.text}
              </text>
            );
          })}
        </svg>
      </A4Page>
    );
  });
}
