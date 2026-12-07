/** Hoa và ong tự vẽ, tính tọa độ trực tiếp (PDF không nhận CSS transform). */
type Props = { x: number; y: number; size: number; color?: string };

export function Flower({ x, y, size, color = '#fff' }: Props) {
  const r = size / 2;
  return (
    <g fill={color} stroke="#000" strokeWidth={size * 0.025}>
      {Array.from({ length: 6 }, (_, i) => {
        const angle = (i * Math.PI) / 3;
        return <circle key={i} cx={x + Math.cos(angle) * r * 0.62} cy={y + Math.sin(angle) * r * 0.62} r={r * 0.36} />;
      })}
      <circle cx={x} cy={y} r={r * 0.34} fill="#ffd54a" />
    </g>
  );
}

export function Bee({ x, y, size, color = '#ffd54a' }: Props) {
  const r = size / 2;
  return (
    <g stroke="#000" strokeWidth={size * 0.025}>
      <ellipse cx={x - r * 0.15} cy={y - r * 0.48} rx={r * 0.26} ry={r * 0.4} fill="#fff" />
      <ellipse cx={x + r * 0.3} cy={y - r * 0.48} rx={r * 0.26} ry={r * 0.4} fill="#fff" />
      <ellipse cx={x} cy={y + r * 0.12} rx={r * 0.72} ry={r * 0.5} fill={color} />
      <path d={`M ${x - r * 0.12} ${y - r * 0.36} L ${x - r * 0.12} ${y + r * 0.6}`} strokeWidth={size * 0.09} />
      <path d={`M ${x + r * 0.26} ${y - r * 0.33} L ${x + r * 0.26} ${y + r * 0.57}`} strokeWidth={size * 0.09} />
      <circle cx={x - r * 0.46} cy={y} r={r * 0.07} fill="#000" />
      <path d={`M ${x + r * 0.7} ${y + r * 0.12} L ${x + r * 0.95} ${y + r * 0.12}`} />
    </g>
  );
}
