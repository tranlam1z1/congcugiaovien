/** Tùy chọn, lưới ô ly và cách xếp chữ vào dòng, trang. Mọi kích thước là mm. */
import { orientPage, packByHeight, paginate, type Orientation } from '@/core/print/paper';
import { PAGE_SIZES, headerHeight } from '../giay-o-ly/options';
import { fit, Pen } from '../giay-o-ly/pen';
import type { Shaper } from './glyphs';

/** Phần dòng chừa trên và dưới đường chân, theo chiều cao chữ "x": đủ cho "Ễ" và "g". */
export const ASCENT_X = 3.6;
export const DESCENT_X = 1.7;

export const CELLS = [2, 2.5, 3, 4, 5, 6, 8];
export const SIZES = [1, 1.5, 2, 3];
export const FONTS = [
  { id: 'playwrite-vn', label: 'Chữ viết (Playwrite VN)' },
  { id: 'andika', label: 'Chữ in (Andika)' },
] as const;
export const COLORS = [
  { id: 'xam', label: 'Xám đen', value: '#374151' },
  { id: 'xanh-duong', label: 'Xanh dương', value: '#1e3a8a' },
  { id: 'do', label: 'Đỏ', value: '#dc2626' },
  { id: 'xanh-la', label: 'Xanh lá', value: '#15803d' },
] as const;

export const MAX_SHEET_PAGES = 30;
const MAX_SAMPLES = 100;
const MAX_SAMPLE_LENGTH = 300;
const FOOTER_MM = 5;

export const DEFAULTS = {
  text: 'a ă â\nbà ngoại\nEm yêu trường em',
  font: 'playwrite-vn' as (typeof FONTS)[number]['id'],
  cell: 2.5,
  /** Chiều cao chữ thường, tính bằng ô. */
  size: 2,
  slant: false,
  style: 'faint' as 'faint' | 'dotted' | 'outline' | 'solid',
  repeat: 'fill' as 'fill' | 'once' | 'fade',
  firstSolid: true,
  /** Phần trăm. */
  opacity: 65,
  color: 'xam',
  rowsPerSample: 1,
  blankRows: 1,
  paper: 'o-ly' as 'o-ly' | 'dong-ke' | 'trang',
  /** Kẻ đậm mỗi N ô: vở 4 ô ly hoặc 5 ô ly; 0 là không. */
  major: 4,
  verticals: true,
  redMargin: true,
  lineColor: '#7c93c4',
  page: 'a4' as 'a4' | 'a5',
  orientation: 'portrait' as Orientation,
  margin: 10,
  pageNumbers: true,
  title: '',
  school: '',
  showNameLine: true,
};

export type Options = typeof DEFAULTS;

const clamp = (value: number, min: number, max: number, fallback: number) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

export function resolve(options: Options) {
  const paper = PAGE_SIZES.find((p) => p.id === options.page) ?? PAGE_SIZES[0]!;
  const orientation: Orientation = options.orientation === 'landscape' ? 'landscape' : 'portrait';
  const { width, height } = orientPage(paper, orientation);
  const margin = clamp(options.margin, 5, 25, DEFAULTS.margin);
  const header = headerHeight(options, width - 2 * margin);
  const footer = options.pageNumbers ? FOOTER_MM : 0;
  const cell = CELLS.includes(options.cell) ? options.cell : DEFAULTS.cell;
  const size = SIZES.includes(options.size) ? options.size : DEFAULTS.size;

  // Chỉ kẻ ô trọn vẹn.
  const columns = fit(width - 2 * margin, cell);
  const lines = fit(height - 2 * margin - header - footer, cell);
  const area = {
    x: margin + (width - 2 * margin - columns * cell) / 2,
    y: margin + header,
    width: columns * cell,
    height: lines * cell,
  };
  const ascent = Math.ceil(ASCENT_X * size);
  const pitch = ascent + Math.ceil(DESCENT_X * size);
  // Lề đỏ cách mép lưới chừng 15 mm; chữ bắt đầu sau lề một ô.
  const redColumn = options.redMargin ? Math.round(15 / cell) : 0;
  const indent = (redColumn + 1) * cell;

  return {
    paper,
    orientation,
    width,
    height,
    margin,
    header,
    area,
    cell,
    columns,
    lines,
    ascent,
    pitch,
    redColumn,
    indent,
    lineWidth: area.width - indent - cell,
    /** Chiều cao chữ "x" (mm). */
    xHeight: size * cell,
    rowsPerPage: Math.max(1, Math.floor(lines / pitch)),
    rowsPerSample: Math.round(clamp(options.rowsPerSample, 1, 10, 1)),
    blankRows: Math.round(clamp(options.blankRows, 0, 10, 1)),
    major: Math.round(clamp(options.major, 0, 10, DEFAULTS.major)),
    opacity: clamp(options.opacity, 15, 100, DEFAULTS.opacity) / 100,
    color: (COLORS.find((c) => c.id === options.color) ?? COLORS[0]).value,
    fontId: (FONTS.find((f) => f.id === options.font) ?? FONTS[0]).id,
  };
}

export type Settings = ReturnType<typeof resolve>;

/** Đường chân của dòng chữ thứ `row` trên trang (mm tính từ mép trên giấy). */
export const baselineY = ({ area, cell, pitch, ascent }: Settings, row: number) =>
  area.y + (row * pitch + ascent) * cell;

export function drawGrid(options: Options, settings: Settings) {
  const pen = new Pen();
  const { area, cell, columns, lines, major, xHeight, redColumn } = settings;
  const strokeOf = (index: number) => (major && index % major === 0 ? 'major' : 'minor');

  if (options.paper === 'o-ly') {
    // Đường đậm canh theo đường chân của dòng đầu.
    for (let i = 0; i <= lines; i++) {
      pen.horizontal(area.x, area.y + i * cell, area.width, strokeOf(Math.abs(i - settings.ascent)));
    }
    if (options.verticals) {
      for (let i = 0; i <= columns; i++) {
        pen.vertical(area.x + i * cell, area.y, area.height, strokeOf(i));
      }
    }
  }
  if (options.paper !== 'trang') {
    for (let row = 0; row < settings.rowsPerPage; row++) {
      const base = baselineY(settings, row);
      if (base > area.y + area.height) break;
      pen.horizontal(area.x, base, area.width, 'major');
      if (options.paper === 'dong-ke') {
        pen.horizontal(area.x, base - xHeight, area.width, 'minor', true);
        pen.horizontal(area.x, base - 2.5 * xHeight, area.width, 'faint');
        pen.horizontal(area.x, base + 1.5 * xHeight, area.width, 'faint');
      }
    }
  }
  if (redColumn) {
    pen.vertical(area.x + redColumn * cell, area.y, area.height, 'margin');
  }
  return pen.drawing.segments;
}

export type Item = {
  text: string;
  /** Tính từ chỗ bắt đầu viết (mm). */
  x: number;
  width: number;
  /** Chữ mẫu đầu dòng, tô đậm. */
  model: boolean;
  opacity: number;
};
export type Row = Item[];

export const samplesOf = (text: string) =>
  String(text ?? '')
    .normalize('NFC')
    .split('\n')
    .map((line) => line.trim().replace(/\s+/g, ' ').slice(0, MAX_SAMPLE_LENGTH))
    .filter(Boolean)
    .slice(0, MAX_SAMPLES);

/** Xuống dòng theo từ; một từ dài hơn cả dòng thì để riêng rồi thu nhỏ khi vẽ. */
function wrap(sample: string, widthOf: (text: string) => number, max: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of sample.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && widthOf(next) > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  lines.push(line);
  return lines;
}

function fillRow(text: string, width: number, options: Options, settings: Settings): Row {
  const { lineWidth, cell, xHeight, opacity } = settings;
  const gap = Math.max(2 * cell, xHeight);
  const used = Math.min(width, lineWidth);
  const count =
    options.repeat === 'once' ? 1 : Math.max(1, Math.floor((lineWidth + gap) / (used + gap)));
  return Array.from({ length: count }, (_, i) => {
    const model = options.firstSolid && i === 0;
    const faded = options.repeat === 'fade' ? Math.max(0.2, 1 - Math.max(0, i - 1) * 0.2) : 1;
    return { text, x: i * (used + gap), width: used, model, opacity: model ? 1 : opacity * faded };
  });
}

/** Mỗi trang là danh sách dòng; dòng rỗng để học sinh tự viết. */
export function layoutPages(options: Options, settings: Settings, shape: Shaper): Row[][] {
  const widthOf = (text: string) => shape(text).width * settings.xHeight;
  const blocks = samplesOf(options.text).flatMap((sample) => {
    const rows: Row[] = [];
    for (const line of wrap(sample, widthOf, settings.lineWidth)) {
      const row = fillRow(line, widthOf(line), options, settings);
      for (let i = 0; i < settings.rowsPerSample; i++) rows.push(row);
      for (let i = 0; i < settings.blankRows; i++) rows.push([]);
    }
    // Mẫu dài hơn một trang mới phải cắt.
    return paginate(rows, settings.rowsPerPage);
  });
  const pages = packByHeight(blocks, (block) => block.length, settings.rowsPerPage);
  return pages.length ? pages.slice(0, MAX_SHEET_PAGES).map((page) => page.flat()) : [[]];
}
