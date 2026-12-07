import { CheckGroup } from '@/components/CheckGroup';
import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { CheckboxField, NumberField, SelectField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { intIn, oneOf, someOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { BODY_WIDTH_MM, bodyHeights } from '@/core/print/BlockPages';
import { getPrintFont } from '@/core/print/fonts';
import { paginate } from '@/core/print/paper';
import { SheetHeader } from '@/core/print/SheetHeader';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { STROKE_LABEL, strokePaths, STROKES, type Stroke } from './strokes';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  strokes: ['ngang', 'doc', 'cong', 'song', 'rang-cua', 'vong'] as Stroke[],
  thickness: 'vua' as 'manh' | 'vua' | 'dam',
  rows: 6,
  pictures: true,
};

const THICKNESS = { manh: 0.5, vua: 0.9, dam: 1.5 };

/** Con ong, vẽ trong khung 20×20. */
function Bee() {
  return (
    <g fill="none" stroke="#000" strokeWidth="0.7">
      <ellipse cx="8" cy="6" rx="3" ry="4.5" />
      <ellipse cx="13" cy="6" rx="3" ry="4.5" />
      <ellipse cx="10.5" cy="12.5" rx="7" ry="5" fill="#fff" />
      <path d="M8.5 7.8V17.2M12.5 7.8V17.2M3.5 12.5L1 12.5M16 9.5L18 7M18.2 9.3L19.5 8" />
      <circle cx="15" cy="11.5" r="0.8" fill="#000" />
    </g>
  );
}

/** Bông hoa, vẽ trong khung 20×20. */
function Flower() {
  return (
    <g fill="#fff" stroke="#000" strokeWidth="0.7">
      {[
        [10, 4.5],
        [15.5, 8.5],
        [13.4, 15],
        [6.6, 15],
        [4.5, 8.5],
      ].map(([x, y]) => (
        <circle key={`${x}`} cx={x} cy={y} r="4" />
      ))}
      <circle cx="10" cy="10.2" r="3.4" />
    </g>
  );
}

function Row({
  stroke,
  height,
  thickness,
  pictures,
}: {
  stroke: Stroke;
  height: number;
  thickness: number;
  pictures: boolean;
}) {
  const art = pictures ? Math.min(18, height - 4) : 0;
  const pad = art ? art + 4 : 2;
  const width = BODY_WIDTH_MM - pad * 2;
  const tall = stroke === 'ngang' ? 4 : height * (stroke === 'xoan-oc' ? 0.86 : 0.7);
  const top = (height - tall) / 2;
  return (
    <svg data-item width={`${BODY_WIDTH_MM}mm`} height={`${height}mm`} viewBox={`0 0 ${BODY_WIDTH_MM} ${height}`}>
      <g transform={`translate(${pad} ${top})`}>
        {strokePaths(stroke, width, tall).map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke="#555"
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={`0.1 ${thickness * 2.6}`}
          />
        ))}
      </g>
      {art > 0 && (
        <>
          <g transform={`translate(0 ${(height - art) / 2}) scale(${art / 20})`}>
            <Bee />
          </g>
          <g transform={`translate(${BODY_WIDTH_MM - art - 0.5} ${(height - art) / 2}) scale(${art / 20})`}>
            <Flower />
          </g>
        </>
      )}
    </svg>
  );
}

export default function TapToNet({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const strokes = someOf(options.strokes, STROKES, DEFAULTS.strokes);
  const rows = intIn(options.rows, 3, 10, 6);
  const thickness = oneOf(options.thickness, ['manh', 'vua', 'dam'] as const, 'vua');
  const font = getPrintFont(options.font);
  const fallbackTitle = 'Bé tập tô nét cơ bản';
  const header = { title: options.title.trim() || fallbackTitle, school: options.school, showNameLine: options.showNameLine };
  const { first } = bodyHeights(header, options.largeText, font);
  // Mỗi dạng nét có ít nhất một hàng; ít dạng thì lặp lại cho đầy trang.
  const list = Array.from({ length: Math.max(rows, strokes.length) }, (_, i) => strokes[i % strokes.length]!);
  if (strokes.length < rows) list.sort((a, b) => strokes.indexOf(a) - strokes.indexOf(b));
  const height = Math.floor(((first - 2) / rows) * 10) / 10;

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      options={[
        {
          title: 'Nét',
          content: (
            <>
              <CheckGroup
                label="Dạng nét"
                value={strokes}
                options={STROKES.map((s) => ({ value: s, label: STROKE_LABEL[s] }))}
                onChange={(next) => patch({ strokes: next })}
              />
              <NumberField label="Số dòng mỗi trang" value={rows} min={3} max={10} onChange={(v) => patch({ rows: v })} />
              <SelectField
                label="Độ dày nét"
                value={thickness}
                options={[
                  { value: 'manh', label: 'Mảnh' },
                  { value: 'vua', label: 'Vừa' },
                  { value: 'dam', label: 'Đậm' },
                ]}
                onChange={(value) => patch({ thickness: value })}
              />
              <CheckboxField label="Con ong và bông hoa ở hai đầu" checked={options.pictures} onChange={(pictures) => patch({ pictures })} />
            </>
          ),
        },
        { title: 'Đầu phiếu', content: <HeaderFields value={options} onChange={patch} defaultTitle={fallbackTitle} /> },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
        { title: 'Số phiếu và học sinh', content: <SheetCountFields value={options} onChange={patch} /> },
      ]}
    >
      {sheetNames(options).flatMap((studentName, s) =>
        paginate(list, rows).map((page, p) => (
          <A4Page key={`${s}-${p}`} large={options.largeText}>
            <SheetHeader {...header} studentName={studentName} />
            {page.map((stroke, i) => (
              <div key={i} style={{ height: `${height}mm` }}>
                <Row stroke={stroke} height={height} thickness={THICKNESS[thickness]} pictures={options.pictures} />
              </div>
            ))}
          </A4Page>
        )),
      )}
    </ToolLayout>
  );
}
