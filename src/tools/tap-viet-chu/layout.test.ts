import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createShaper } from './glyphs';
import { ASCENT_X, DEFAULTS, DESCENT_X, layoutPages, resolve, type Options } from './layout';
import { PRESETS } from './presets';

const font = (path: string) =>
  createShaper(readFileSync(`node_modules/@expo-google-fonts/${path}.ttf`));
const SHAPERS = {
  'playwrite-vn': font('playwrite-vn/400Regular/PlaywriteVN_400Regular'),
  andika: font('andika/400Regular/Andika_400Regular'),
};

const pagesFor = (patch: Partial<Options>) => {
  const options = { ...DEFAULTS, ...patch };
  const settings = resolve(options);
  return { settings, pages: layoutPages(options, settings, SHAPERS['playwrite-vn']) };
};

const VIETNAMESE =
  'aăâbcdđeêghiklmnoôơpqrstuưvxy0123456789' +
  'áàảãạắằẳẵặấầẩẫậéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ';
const ALL = VIETNAMESE + VIETNAMESE.toUpperCase();

describe.each(Object.entries(SHAPERS))('font %s', (_, shaper) => {
  it('đủ mọi chữ và dấu tiếng Việt', () => {
    expect(shaper(ALL).missing).toEqual([]);
  });

  it('không chữ nào cao hoặc thấp quá phần dòng đã chừa', () => {
    for (const char of ALL) {
      const run = shaper(char);
      expect(run.top, char).toBeLessThanOrEqual(ASCENT_X);
      expect(run.bottom, char).toBeGreaterThanOrEqual(-DESCENT_X);
    }
  });
});

it('chữ dạng tổ hợp (NFD) cho cùng kết quả với dạng dựng sẵn', () => {
  const shaper = SHAPERS['playwrite-vn'];
  expect(shaper('ướt đẫm'.normalize('NFD'))).toEqual(shaper('ướt đẫm'.normalize('NFC')));
});

describe('layoutPages', () => {
  it('không có chữ thì ra một trang vở trống', () => {
    const { pages } = pagesFor({ text: '  \n ' });
    expect(pages).toEqual([[]]);
  });

  it('mọi cỡ, mọi kiểu lặp: chữ không tràn dòng, dòng không tràn trang', () => {
    const text = `${PRESETS.map((preset) => preset.text).join('\n')}\n${'n'.repeat(150)}`;
    for (const cell of [2, 2.5, 4, 8]) {
      for (const size of [1, 2, 3]) {
        for (const repeat of ['fill', 'once', 'fade'] as const) {
          const { settings, pages } = pagesFor({ text, cell, size, repeat, page: 'a5' });
          const label = `${cell} ${size} ${repeat}`;
          for (const rows of pages) {
            expect(rows.length, label).toBeLessThanOrEqual(settings.rowsPerPage);
            for (const item of rows.flat()) {
              expect(item.x + item.width, label).toBeLessThanOrEqual(settings.lineWidth + 1e-6);
            }
          }
        }
      }
    }
  });

  it('câu dài xuống dòng, không mất từ', () => {
    const text = 'Công cha như núi Thái Sơn, nghĩa mẹ như nước trong nguồn chảy ra.';
    const { pages } = pagesFor({ text, repeat: 'once', rowsPerSample: 1, cell: 4 });
    const rows = pages.flat().filter((row) => row.length);
    expect(rows.length).toBeGreaterThan(1);
    expect(rows.map((row) => row[0]!.text).join(' ')).toBe(text);
  });

  it('lặp đầy dòng, chữ mẫu đầu dòng đậm, dòng trống theo sau', () => {
    const { pages } = pagesFor({ text: 'a', rowsPerSample: 2, blankRows: 1 });
    const [first, second, third] = pages[0]!;
    expect(first!.length).toBeGreaterThan(3);
    expect(first!.map((item) => item.model)).toEqual(first!.map((_, i) => i === 0));
    expect(second).toHaveLength(first!.length);
    expect(third).toEqual([]);
  });

  it('mờ dần: độ đậm giảm, không về 0', () => {
    const { pages } = pagesFor({ text: 'a', repeat: 'fade' });
    const alphas = pages[0]![0]!.slice(1).map((item) => item.opacity);
    expect(alphas).toEqual([...alphas].sort((a, b) => b - a));
    expect(alphas.at(-1)).toBeGreaterThan(0);
  });

  it('giá trị đã lưu bị hỏng thì về hợp lệ', () => {
    const broken = {
      ...DEFAULTS,
      cell: 0,
      size: -4,
      rowsPerSample: NaN,
      color: 'x',
      font: 'x',
      text: null,
    } as unknown as Options;
    const settings = resolve(broken);
    expect(settings.cell).toBe(DEFAULTS.cell);
    expect(settings.rowsPerPage).toBeGreaterThan(0);
    expect(() => layoutPages(broken, settings, SHAPERS.andika)).not.toThrow();
  });
});
