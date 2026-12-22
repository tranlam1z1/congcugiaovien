/** Tranh tô màu do admin tải lên: chỉ giữ đường nét, không giữ mã SVG. Dạng lưu: dòng đầu viewBox, mỗi dòng sau một vùng. */
import type { BankRow } from '../bank';
import type { Picture } from './pictures';

const SHAPES = 'rect, circle, ellipse, polygon, polyline, line, use, image, text';

export function svgToText(source: string): string {
  const svg = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
  if (svg.nodeName !== 'svg') throw new Error('File không phải SVG.');
  if (svg.querySelector(SHAPES)) throw new Error('Tranh chỉ được dùng <path>. Chuyển các hình khác thành path trước khi xuất.');
  if (svg.querySelector('[transform]')) throw new Error('Tranh còn transform. Gộp transform vào path trước khi xuất.');
  const paths = [...svg.querySelectorAll('path')].filter((path) => !path.closest('defs, clipPath, mask, symbol'));
  if (!paths.length) throw new Error('Tranh không có vùng nào.');
  const missing = paths.filter((path) => !path.id).length;
  if (missing) throw new Error(`${missing} vùng chưa có id.`);
  const box = (svg.getAttribute('viewBox') ?? `0 0 ${parseFloat(svg.getAttribute('width') ?? '')} ${parseFloat(svg.getAttribute('height') ?? '')}`)
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (box.length !== 4 || !box.every(Number.isFinite) || box[2]! <= 0 || box[3]! <= 0) throw new Error('Tranh thiếu viewBox.');
  return [box.join(' '), ...paths.map((path) => (path.getAttribute('d') ?? '').replace(/\s+/g, ' ').trim())].join('\n');
}

export function toPicture({ group, text }: BankRow): Picture {
  const [box = '', ...paths] = text.split('\n');
  const [x = 0, y = 0, w = 100, h = 100] = box.split(' ').map(Number);
  const side = Math.max(w, h);
  return {
    id: `them-${group}`,
    name: group,
    theme: 'them',
    regions: paths.map((d) => ({ d, color: 'vang' })),
    // Khung vuông, tranh nằm giữa.
    box: { x: x - (side - w) / 2, y: y - (side - h) / 2, side },
  };
}
