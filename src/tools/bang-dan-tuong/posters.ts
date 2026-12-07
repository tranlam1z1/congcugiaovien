import type { PosterItem } from '@/core/print/Poster';
import { textWidthEm } from '@/core/print/textWidth';
import { fitText } from '@/core/print/wrap';

export const KINDS = ['noi-quy', 'chu-cai', 'cuu-chuong', 'khau-hieu'] as const;
export type Kind = (typeof KINDS)[number];

const ALPHABET = ['a', 'ă', 'â', 'b', 'c', 'd', 'đ', 'e', 'ê', 'g', 'h', 'i', 'k', 'l', 'm', 'n', 'o', 'ô', 'ơ', 'p', 'q', 'r', 's', 't', 'u', 'ư', 'v', 'x', 'y'];

const sizeFor = (text: string, width: number, max: number, factor: number) =>
  Math.min(max, width / (Math.max(0.5, textWidthEm(text)) * factor * 1.1));

export function posterItems(kind: Kind, title: string, lines: string[], color: string, factor: number): PosterItem[] {
  const heading: PosterItem = { text: title, x: 105, y: 24, size: sizeFor(title, 185, 18, factor), color };
  if (kind === 'chu-cai') {
    return [
      heading,
      ...ALPHABET.map((letter, i) => ({
        text: `${letter.toLocaleUpperCase('vi')} ${letter}`,
        x: 24 + (i % 5) * 40.5,
        y: 58 + Math.floor(i / 5) * 40,
        size: 17 / factor,
        color: 'aăâeêioôơuưy'.includes(letter) ? color : '#1c4e80',
      })),
    ];
  }
  if (kind === 'cuu-chuong') {
    return [
      heading,
      ...[2, 3, 4, 5, 6, 7, 8, 9].flatMap((n, i) =>
        Array.from({ length: 10 }, (_, k) => ({
          text: `${n} × ${k + 1} = ${n * (k + 1)}`,
          x: 30 + (i % 4) * 50,
          y: 52 + Math.floor(i / 4) * 122 + k * 10.8,
          size: 7 / factor,
          color: i % 2 ? '#1c4e80' : color,
        })),
      ),
    ];
  }
  if (kind === 'khau-hieu') {
    const fit = fitText(lines.join(' ') || title, 180, 220, { max: 48, factor, leading: 1.35 });
    const top = 160 - ((fit.lines.length - 1) * fit.size * 1.35) / 2;
    return fit.lines.map((text, i) => ({ text, x: 105, y: top + i * fit.size * 1.35, size: fit.size, color }));
  }
  const rules = lines.slice(0, 10).map((line, i) => `${i + 1}. ${line}`);
  const step = Math.min(30, 235 / Math.max(1, rules.length));
  const size = Math.min(11, ...rules.map((rule) => sizeFor(rule, 185, 11, factor)));
  return [heading, ...rules.map((text, i) => ({ text, x: 105, y: 52 + i * step, size }))];
}
