/** Tách khỏi stamp.ts để giao diện không phải tải pdf-lib và fontkit. */
export const POSITIONS = [
  'tren-trai', 'tren-giua', 'tren-phai',
  'giua-trai', 'giua', 'giua-phai',
  'duoi-trai', 'duoi-giua', 'duoi-phai',
] as const;
export type Position = (typeof POSITIONS)[number];

export const NUMBER_FORMATS = ['Trang {n}/{N}', '{n}/{N}', 'Trang {n}', '{n}', '- {n} -'] as const;
