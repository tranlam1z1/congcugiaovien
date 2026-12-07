/** Tám mẫu viền tự vẽ trên khung A4 ngang 297 × 210. */
import type { ReactNode } from 'react';

export const BORDERS = [
  { id: 'khung-doi', name: 'Khung đôi cổ điển' },
  { id: 'goc-vuong', name: 'Góc vuông lồng nhau' },
  { id: 'hoa-van', name: 'Hoa văn uốn lượn' },
  { id: 'hoa', name: 'Hoa bốn góc' },
  { id: 'ngoi-sao', name: 'Viền ngôi sao' },
  { id: 'song', name: 'Viền sóng' },
  { id: 'co-day', name: 'Cờ dây' },
  { id: 'cham', name: 'Chuỗi chấm tròn' },
] as const;
export type BorderId = (typeof BORDERS)[number]['id'];

const W = 297;
const H = 210;

const frame = (inset: number, color: string, width: number, rx = 0) => (
  <rect x={inset} y={inset} width={W - inset * 2} height={H - inset * 2} rx={rx} fill="none" stroke={color} strokeWidth={width} />
);

const star = (cx: number, cy: number, r: number) => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const radius = i % 2 ? r * 0.45 : r;
    return `${(cx + radius * Math.cos(angle)).toFixed(2)} ${(cy + radius * Math.sin(angle)).toFixed(2)}`;
  });
  return `M${points.join('L')}Z`;
};

/** Các điểm cách đều dọc bốn cạnh của khung cách mép `inset`. */
function around(inset: number, gap: number) {
  const points: [number, number][] = [];
  const across = Math.round((W - inset * 2) / gap);
  const down = Math.round((H - inset * 2) / gap);
  for (let i = 0; i <= across; i++) {
    const x = inset + (i * (W - inset * 2)) / across;
    points.push([x, inset], [x, H - inset]);
  }
  for (let i = 1; i < down; i++) {
    const y = inset + (i * (H - inset * 2)) / down;
    points.push([inset, y], [W - inset, y]);
  }
  return points;
}

/** Lật một họa tiết góc trên trái sang cả bốn góc. */
const corners = (children: ReactNode) =>
  [
    'matrix(1 0 0 1 0 0)',
    `matrix(-1 0 0 1 ${W} 0)`,
    `matrix(1 0 0 -1 0 ${H})`,
    `matrix(-1 0 0 -1 ${W} ${H})`,
  ].map((transform) => (
    <g key={transform} transform={transform}>
      {children}
    </g>
  ));

export function Border({ id, color, gold }: { id: BorderId; color: string; gold: string }) {
  switch (id) {
    case 'khung-doi':
      return (
        <>
          {frame(6, color, 3)}
          {frame(11, gold, 1)}
          {frame(13, color, 0.5)}
        </>
      );
    case 'goc-vuong':
      return (
        <>
          {frame(10, color, 1.2)}
          {corners(
            <>
              <path d="M5 5H30V10H10V30H5Z" fill={color} />
              <rect x="13" y="13" width="9" height="9" fill="none" stroke={gold} strokeWidth="1.5" />
              <rect x="18" y="18" width="9" height="9" fill="none" stroke={gold} strokeWidth="1.5" />
            </>,
          )}
        </>
      );
    case 'hoa-van':
      return (
        <>
          {frame(8, color, 0.8, 4)}
          {corners(
            <g fill="none" stroke={gold} strokeWidth="1.4" strokeLinecap="round">
              <path d="M12 55C12 28 28 12 55 12" />
              <path d="M12 38C24 38 38 24 38 12C38 24 24 26 24 18C24 14 30 14 29 19" />
              <path d="M55 12C70 12 70 22 61 22C56 22 56 16 61 17M12 55C12 70 22 70 22 61C22 56 16 56 17 61" />
              <circle cx="17" cy="17" r="3" fill={color} stroke="none" />
            </g>,
          )}
        </>
      );
    case 'hoa':
      return (
        <>
          {frame(9, color, 1)}
          {frame(12, gold, 0.5)}
          {corners(
            <g>
              {Array.from({ length: 8 }, (_, i) => {
                const angle = (i * Math.PI) / 4;
                return (
                  <circle key={i} cx={20 + 8 * Math.cos(angle)} cy={20 + 8 * Math.sin(angle)} r="4.6" fill="#fff" stroke={color} strokeWidth="0.9" />
                );
              })}
              <circle cx="20" cy="20" r="5" fill={gold} />
            </g>,
          )}
        </>
      );
    case 'ngoi-sao':
      return (
        <>
          {around(11, 14).map(([x, y], i) => (
            <path key={i} d={star(x, y, i % 2 ? 4 : 5)} fill={i % 3 ? gold : color} />
          ))}
          {frame(18, color, 0.6)}
        </>
      );
    case 'song': {
      const wave = (length: number) => {
        const count = Math.round(length / 12);
        const step = length / count;
        return `M0 0${Array.from({ length: count }, (_, i) => `q${step / 4} ${i % 2 ? 4 : -4} ${step / 2} 0t${step / 2} 0`).join('')}`;
      };
      return (
        <g fill="none" stroke={color} strokeWidth="1.4">
          <path d={wave(W - 20)} transform="translate(10 10)" />
          <path d={wave(W - 20)} transform={`translate(10 ${H - 10})`} />
          <path d={wave(H - 20)} transform="translate(10 10) rotate(90)" />
          <path d={wave(H - 20)} transform={`translate(${W - 10} 10) rotate(90)`} />
          {frame(15, gold, 0.8)}
        </g>
      );
    }
    case 'co-day': {
      const flags = 15;
      const step = (W - 20) / flags;
      return (
        <>
          {frame(6, color, 1)}
          <path d={`M10 10H${W - 10}`} stroke={color} strokeWidth="0.6" />
          {Array.from({ length: flags }, (_, i) => (
            <path key={i} d={`M${10 + i * step + 1} 10h${step - 2}l${-(step - 2) / 2} 14z`} fill={i % 2 ? gold : color} />
          ))}
        </>
      );
    }
    case 'cham':
      return (
        <>
          {around(9, 7).map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % 2 ? 1.4 : 2.4} fill={i % 2 ? gold : color} />
          ))}
          {frame(15, color, 0.6, 3)}
        </>
      );
  }
}
