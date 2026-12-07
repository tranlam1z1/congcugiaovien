/** Đường dẫn SVG (đơn vị mm) của các nét cơ bản trong một hàng rộng × cao. */

export const STROKES = [
  'ngang',
  'doc',
  'xien-trai',
  'xien-phai',
  'cong',
  'song',
  'rang-cua',
  'vong',
  'xoan-oc',
] as const;
export type Stroke = (typeof STROKES)[number];

export const STROKE_LABEL: Record<Stroke, string> = {
  ngang: 'Nét ngang',
  doc: 'Nét thẳng đứng',
  'xien-trai': 'Nét xiên trái',
  'xien-phai': 'Nét xiên phải',
  cong: 'Nét cong',
  song: 'Nét sóng',
  'rang-cua': 'Nét răng cưa',
  vong: 'Nét vòng',
  'xoan-oc': 'Nét xoắn ốc',
};

const f = (v: number) => Math.round(v * 100) / 100;

/** Số lần lặp vừa bề rộng, mỗi lần rộng gần `size`. */
const repeat = (width: number, size: number) => {
  const count = Math.max(1, Math.round(width / size));
  return { count, step: width / count };
};

function spiral(cx: number, cy: number, radius: number) {
  const turns = 3;
  const points = Array.from({ length: turns * 36 + 1 }, (_, i) => {
    const angle = (i / 36) * Math.PI * 2;
    const r = (radius * i) / (turns * 36);
    return `${f(cx + r * Math.cos(angle))} ${f(cy + r * Math.sin(angle))}`;
  });
  return `M${points.join('L')}`;
}

export function strokePaths(stroke: Stroke, width: number, height: number): string[] {
  switch (stroke) {
    case 'ngang':
      return [`M0 ${f(height / 2)}H${f(width)}`];
    case 'doc':
    case 'xien-trai':
    case 'xien-phai': {
      const lean = stroke === 'doc' ? 0 : height * 0.6;
      const { count, step } = repeat(width - lean, 14);
      return Array.from({ length: count }, (_, i) => {
        const x = step * (i + 0.5);
        const [top, bottom] = stroke === 'xien-trai' ? [x, x + lean] : [x + lean, x];
        return `M${f(top)} 0L${f(bottom)} ${f(height)}`;
      });
    }
    case 'cong': {
      const { count, step } = repeat(width, height * 1.4);
      let d = `M0 ${f(height)}`;
      for (let i = 0; i < count; i++) d += `Q${f((i + 0.5) * step)} ${f(-height)} ${f((i + 1) * step)} ${f(height)}`;
      return [d];
    }
    case 'song': {
      const { count, step } = repeat(width, height * 2);
      let d = `M0 ${f(height / 2)}`;
      for (let i = 0; i < count; i++) {
        const x = i * step;
        d +=
          `C${f(x + step * 0.18)} ${f(-height * 0.16)} ${f(x + step * 0.32)} ${f(-height * 0.16)} ${f(x + step / 2)} ${f(height / 2)}` +
          `C${f(x + step * 0.68)} ${f(height * 1.16)} ${f(x + step * 0.82)} ${f(height * 1.16)} ${f(x + step)} ${f(height / 2)}`;
      }
      return [d];
    }
    case 'rang-cua': {
      const { count, step } = repeat(width, height);
      let d = `M0 ${f(height)}`;
      for (let i = 0; i < count; i++) d += `L${f((i + 0.5) * step)} 0L${f((i + 1) * step)} ${f(height)}`;
      return [d];
    }
    case 'vong': {
      const { count, step } = repeat(width, height * 0.9);
      let d = `M0 ${f(height)}`;
      for (let i = 0; i < count; i++) {
        const x = i * step;
        // Mỗi vòng là một nét thắt như chữ "e" viết hoa nối nhau.
        d +=
          `C${f(x + step * 1.15)} ${f(height)} ${f(x + step * 1.05)} 0 ${f(x + step * 0.5)} 0` +
          `C${f(x - step * 0.05)} 0 ${f(x - step * 0.15)} ${f(height)} ${f(x + step)} ${f(height)}`;
      }
      return [d];
    }
    case 'xoan-oc': {
      const { count, step } = repeat(width, height * 1.25);
      const radius = Math.min(height / 2, step / 2 - 1);
      return Array.from({ length: count }, (_, i) => spiral(step * (i + 0.5), height / 2, radius));
    }
  }
}
