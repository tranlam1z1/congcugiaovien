import { A4Page } from '@/core/print/A4Page';
import { SheetHeader } from '@/core/print/SheetHeader';
import { toPaths, type Segment, type Stroke } from '../giay-o-ly/pen';
import type { Shaper } from './glyphs';
import { baselineY, type Item, type Options, type Row, type Settings } from './layout';

const STROKES: Record<Stroke, { width: number; opacity: number }> = {
  faint: { width: 0.1, opacity: 0.45 },
  minor: { width: 0.12, opacity: 0.5 },
  major: { width: 0.25, opacity: 0.9 },
  margin: { width: 0.4, opacity: 1 },
  dot: { width: 0.6, opacity: 1 },
};
const MARGIN_RED = '#dc2626';
const SLANT_DEGREES = 15;
/** Bề rộng nét viền chữ (mm). */
const OUTLINE_MM = 0.18;

function Sample({
  item,
  y,
  options,
  settings,
  shape,
}: {
  item: Item;
  y: number;
  options: Options;
  settings: Settings;
  shape: Shaper;
}) {
  const run = shape(item.text);
  const scale = settings.xHeight / run.xHeight;
  // Chỉ ép ngang khi một từ dài hơn cả dòng.
  const squeeze = Math.min(1, item.width / (run.width * settings.xHeight));
  const x = settings.area.x + settings.indent + item.x;
  const skew = options.slant ? ` skewX(-${SLANT_DEGREES})` : '';
  const style = item.model ? 'solid' : options.style;
  const outlined = style === 'dotted' || style === 'outline';
  const stroke = OUTLINE_MM / scale;
  return (
    <path
      data-sample={item.text}
      d={run.d}
      transform={`translate(${x} ${y})${skew} scale(${scale * squeeze} ${-scale})`}
      fill={outlined ? 'none' : settings.color}
      fillOpacity={item.opacity}
      stroke={outlined ? settings.color : 'none'}
      strokeOpacity={item.opacity}
      strokeWidth={outlined ? stroke : 0}
      strokeDasharray={style === 'dotted' ? `${stroke * 2} ${stroke * 2.5}` : undefined}
    />
  );
}

export function WorksheetPage({
  rows,
  grid,
  page,
  pageCount,
  options,
  settings,
  shape,
}: {
  rows: Row[];
  grid: Segment[];
  page: number;
  pageCount: number;
  options: Options;
  settings: Settings;
  shape: Shaper;
}) {
  const { width, height, margin, header } = settings;
  return (
    <A4Page margin={0}>
      <svg
        className="block"
        width={`${width}mm`}
        height={`${height}mm`}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Trang luyện viết ${page + 1}`}
      >
        {toPaths(grid).map(({ stroke, dashed, d }) => (
          <path
            key={`${stroke}-${dashed}`}
            d={d}
            fill="none"
            stroke={stroke === 'margin' ? MARGIN_RED : options.lineColor}
            strokeWidth={STROKES[stroke].width}
            strokeOpacity={STROKES[stroke].opacity}
            strokeDasharray={dashed ? '1 1' : undefined}
          />
        ))}
        {rows.map((row, index) =>
          row.map((item, i) => (
            <Sample
              key={`${index}-${i}`}
              item={item}
              y={baselineY(settings, index)}
              options={options}
              settings={settings}
              shape={shape}
            />
          )),
        )}
      </svg>
      {header > 0 && (
        <div
          className="absolute break-words"
          style={{ left: `${margin}mm`, top: `${margin}mm`, width: `${width - 2 * margin}mm` }}
        >
          <SheetHeader
            title={options.title.trim()}
            school={options.school.trim()}
            showNameLine={options.showNameLine}
          />
        </div>
      )}
      {options.pageNumbers && (
        <p
          className="absolute text-center"
          style={{ left: 0, width: '100%', bottom: `${margin - 3}mm`, fontSize: '9pt' }}
        >
          Trang {page + 1}/{pageCount}
        </p>
      )}
    </A4Page>
  );
}
