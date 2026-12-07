/**
 * Đổi chữ thành đường vẽ SVG bằng fontkit: nối nét và đặt dấu đúng như font,
 * xem trước, bản in và PDF cùng vẽ một đường nên không lệch nhau.
 */
import fontkit from '@pdf-lib/fontkit';

export type Run = {
  /** Đường chữ theo đơn vị của font, trục y hướng lên, gốc ở đầu đường chân. */
  d: string;
  /** Bề rộng, đỉnh và đáy tính theo chiều cao chữ "x". */
  width: number;
  top: number;
  bottom: number;
  /** Chiều cao chữ "x" theo đơn vị font. */
  xHeight: number;
  /** Ký tự font không có. */
  missing: string[];
};

export type Shaper = (text: string) => Run;

type Glyph = {
  id: number;
  codePoints: number[];
  path: { translate: (x: number, y: number) => { toSVG: () => string } };
  bbox: { minY: number; maxY: number };
};
type Font = {
  layout: (text: string) => {
    glyphs: Glyph[];
    positions: { xAdvance: number; xOffset: number; yOffset: number }[];
  };
};

export function createShaper(data: Uint8Array): Shaper {
  const font = fontkit.create(data) as unknown as Font;
  const xHeight = font.layout('x').glyphs[0]!.bbox.maxY;
  const cache = new Map<string, Run>();

  return (text) => {
    const value = text.normalize('NFC');
    let run = cache.get(value);
    if (run) return run;

    const { glyphs, positions } = font.layout(value);
    const d: string[] = [];
    const missing: string[] = [];
    let x = 0;
    let top = 0;
    let bottom = 0;
    glyphs.forEach((glyph, i) => {
      const { xAdvance, xOffset, yOffset } = positions[i]!;
      if (glyph.id === 0) missing.push(String.fromCodePoint(...glyph.codePoints));
      const path = glyph.path.translate(x + xOffset, yOffset).toSVG();
      if (path) {
        d.push(path);
        top = Math.max(top, glyph.bbox.maxY + yOffset);
        bottom = Math.min(bottom, glyph.bbox.minY + yOffset);
      }
      x += xAdvance;
    });
    run = {
      d: d.join(''),
      width: x / xHeight,
      top: top / xHeight,
      bottom: bottom / xHeight,
      xHeight,
      missing,
    };
    cache.set(value, run);
    return run;
  };
}
