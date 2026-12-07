/** Sáu hình cơ bản khác nhau rõ khi in đen trắng, vẽ trong khung 0–10. */
export const SHAPE_NAMES = ['hình tròn', 'hình vuông', 'hình tam giác', 'ngôi sao', 'hình thoi', 'trái tim'];

const PATHS = [
  'M 5 1 C 7.2 1 9 2.8 9 5 C 9 7.2 7.2 9 5 9 C 2.8 9 1 7.2 1 5 C 1 2.8 2.8 1 5 1 Z',
  'M 1.5 1.5 L 8.5 1.5 L 8.5 8.5 L 1.5 8.5 Z',
  'M 5 1 L 9.2 8.5 L 0.8 8.5 Z',
  'M 5 0.6 L 6.2 3.7 L 9.5 3.9 L 6.9 6 L 7.8 9.2 L 5 7.4 L 2.2 9.2 L 3.1 6 L 0.5 3.9 L 3.8 3.7 Z',
  'M 5 0.7 L 8.6 5 L 5 9.3 L 1.4 5 Z',
  'M 5 9 C 2 6.8 0.8 5.2 0.8 3.4 C 0.8 2 1.9 1.2 3 1.2 C 3.9 1.2 4.6 1.7 5 2.5 C 5.4 1.7 6.1 1.2 7 1.2 C 8.1 1.2 9.2 2 9.2 3.4 C 9.2 5.2 8 6.8 5 9 Z',
];

export function Shape({ index, size, color = '#fff' }: { index: number; size: number; color?: string }) {
  return (
    <svg width={`${size}mm`} height={`${size}mm`} viewBox="0 0 10 10" className="block">
      <path d={PATHS[index]!} fill={color} stroke="#000" strokeWidth={0.4} strokeLinejoin="round" />
    </svg>
  );
}
