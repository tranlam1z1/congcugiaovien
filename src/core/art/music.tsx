/** Ký hiệu âm nhạc tự vẽ. Đơn vị là mm; `gap` là khoảng cách hai dòng kẻ. */

export type Clef = 'sol' | 'fa';

export function StaffLines({ x, y, width, gap }: { x: number; y: number; width: number; gap: number }) {
  return (
    <g stroke="#000" strokeWidth={0.2}>
      {[0, 1, 2, 3, 4].map((i) => (
        <line key={i} x1={x} x2={x + width} y1={y + i * gap} y2={y + i * gap} />
      ))}
    </g>
  );
}

/** `y` là dòng trên cùng của khuông. */
export function ClefSign({ clef, x, y, gap }: { clef: Clef; x: number; y: number; gap: number }) {
  const p = (dx: number, dy: number) => `${(x + dx * gap).toFixed(2)} ${(y + dy * gap).toFixed(2)}`;
  if (clef === 'fa') {
    return (
      <g>
        <circle cx={x + 0.5 * gap} cy={y + gap} r={0.28 * gap} fill="#000" />
        <path
          d={`M ${p(0.3, 0.9)} C ${p(0.5, -0.1)} ${p(2.1, -0.1)} ${p(2.1, 1.2)} C ${p(2.1, 2.4)} ${p(1.2, 3.1)} ${p(0.2, 3.5)}`}
          fill="none"
          stroke="#000"
          strokeWidth={0.22 * gap}
        />
        <circle cx={x + 2.6 * gap} cy={y + 0.5 * gap} r={0.15 * gap} fill="#000" />
        <circle cx={x + 2.6 * gap} cy={y + 1.5 * gap} r={0.15 * gap} fill="#000" />
      </g>
    );
  }
  // Khóa Sol: vòng xoắn quanh dòng thứ hai từ dưới lên.
  return (
    <g>
      <path
        d={`M ${p(1.3, 3)} C ${p(1.3, 2.5)} ${p(2, 2.5)} ${p(2, 3.1)} C ${p(2, 3.8)} ${p(1.4, 4)} ${p(1, 4)} C ${p(0.3, 4)} ${p(0, 3.4)} ${p(0, 2.9)} C ${p(0, 1.6)} ${p(1.9, 0.9)} ${p(1.9, -0.4)} C ${p(1.9, -1.6)} ${p(0.9, -1.2)} ${p(0.9, 0)} L ${p(1.5, 4.8)} C ${p(1.6, 5.8)} ${p(0.5, 5.8)} ${p(0.4, 5.1)}`}
        fill="none"
        stroke="#000"
        strokeWidth={0.17 * gap}
        strokeLinecap="round"
      />
      <circle cx={x + 0.65 * gap} cy={y + 5.1 * gap} r={0.25 * gap} fill="#000" />
    </g>
  );
}

export function NoteHead({ x, y, gap, filled }: { x: number; y: number; gap: number; filled: boolean }) {
  return <ellipse cx={x} cy={y} rx={0.65 * gap} ry={0.46 * gap} fill={filled ? '#000' : 'none'} stroke="#000" strokeWidth={0.14 * gap} />;
}
