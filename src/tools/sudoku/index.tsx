import { useMemo } from 'react';
import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { CheckboxField, SelectField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { Shape } from '@/core/art/Shape';
import { oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { AnswerGrids, ANSWER_GRID_MM } from '@/core/print/AnswerGrids';
import { bodyHeights, BODY_WIDTH_MM } from '@/core/print/BlockPages';
import { getPrintFont } from '@/core/print/fonts';
import { SheetHeader } from '@/core/print/SheetHeader';
import { deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { BOX, generate, LEVELS, SIZES, type Level, type Size } from './generator';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  size: 4,
  level: 'de' as Level,
  perPage: 2,
  shapes: false,
};

const PER_PAGE = [1, 2, 4, 6] as const;
const LEVEL_LABEL: Record<Level, string> = { de: 'Dễ', vua: 'Vừa', kho: 'Khó' };
const FALLBACK_TITLE = 'Sudoku';

function Grid({ values, size, side, shapes }: { values: number[]; size: Size; side: number; shapes: boolean }) {
  const cell = side / size;
  const { rows, columns } = BOX[size];
  return (
    <div className="mx-auto grid" style={{ width: `${side + 1}mm`, gridTemplateColumns: `repeat(${size}, ${cell}mm)` }}>
      {values.map((value, i) => {
        const row = Math.floor(i / size);
        const column = i % size;
        const edge = (thick: boolean) => `${thick ? 0.8 : 0.25}mm solid #000`;
        return (
          <div
            key={i}
            className="flex items-center justify-center"
            style={{
              height: `${cell}mm`,
              borderTop: edge(row % rows === 0),
              borderLeft: edge(column % columns === 0),
              borderRight: column === size - 1 ? edge(true) : undefined,
              borderBottom: row === size - 1 ? edge(true) : undefined,
              fontSize: `${cell * 0.6}mm`,
              lineHeight: 1.2,
            }}
          >
            {value ? shapes ? <Shape index={value - 1} size={cell * 0.65} /> : value : ''}
          </div>
        );
      })}
    </div>
  );
}

export default function Sudoku({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const size = oneOf(options.size, SIZES, 4) as Size;
  const level = oneOf(options.level, LEVELS, 'de');
  const perPage = oneOf(options.perPage, PER_PAGE, 2);
  // Chỉ có sáu hình nên lưới 9×9 dùng số.
  const shapes = options.shapes === true && size !== 9;
  const font = getPrintFont(options.font);

  const sheets = useMemo(
    () =>
      sheetNames(options).map((studentName, index) => ({
        studentName,
        puzzles: Array.from({ length: perPage }, (_, i) => generate(size, level, deriveSeed(options.seed, index * 6 + i))),
      })),
    [options.students, options.copies, options.seed, size, level, perPage],
  );

  const title = options.title.trim() || FALLBACK_TITLE;
  const header = { title, school: options.school, showNameLine: options.showNameLine };
  const columns = perPage >= 4 ? 2 : 1;
  const rows = perPage / columns;
  const height = bodyHeights(header, options.largeText, font).first - 10;
  const side = Math.min(BODY_WIDTH_MM / columns - 8, height / rows - 8, 160);
  const hint = shapes
    ? 'Vẽ hình vào ô trống: mỗi hàng, mỗi cột, mỗi khung đậm có đủ các hình, không lặp.'
    : `Điền số 1–${size} vào ô trống: mỗi hàng, mỗi cột, mỗi khung đậm không lặp số.`;

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      seed={{ value: options.seed, onChange: (seed) => patch({ seed }) }}
      answerKey={{ checked: options.answerKey, onChange: (answerKey) => patch({ answerKey }) }}
      options={[
        {
          title: 'Bài sudoku',
          content: (
            <>
              <SelectField
                label="Cỡ lưới"
                value={String(size)}
                options={SIZES.map((s) => ({ value: String(s), label: `${s} × ${s}` }))}
                onChange={(value) => patch({ size: Number(value) })}
              />
              <SelectField
                label="Độ khó"
                value={level}
                options={LEVELS.map((l) => ({ value: l, label: LEVEL_LABEL[l] }))}
                onChange={(value) => patch({ level: value })}
              />
              <SelectField
                label="Số bài mỗi trang"
                value={String(perPage)}
                options={PER_PAGE.map((n) => ({ value: String(n), label: `${n} bài` }))}
                onChange={(value) => patch({ perPage: Number(value) })}
              />
              {size !== 9 && <CheckboxField label="Dùng hình thay số" checked={options.shapes} onChange={(value) => patch({ shapes: value })} />}
            </>
          ),
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
        { title: 'Đầu phiếu', content: <HeaderFields value={options} onChange={patch} defaultTitle={FALLBACK_TITLE} /> },
        { title: 'Số phiếu và học sinh', content: <SheetCountFields value={options} onChange={patch} /> },
      ]}
    >
      {sheets.map((sheet, index) => (
        <A4Page key={index} large={options.largeText}>
          <SheetHeader {...header} studentName={sheet.studentName} />
          <p className="mb-[3mm] text-center" style={{ fontSize: '3.4mm' }}>
            {hint}
          </p>
          <div className="grid gap-y-[6mm]" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {sheet.puzzles.map((p, i) => (
              <Grid key={i} values={p.puzzle} size={size} side={side} shapes={shapes} />
            ))}
          </div>
        </A4Page>
      ))}
      {options.answerKey && (
        <AnswerGrids
          title={title}
          seed={options.seed}
          blocks={sheets.flatMap((sheet, index) =>
            sheet.puzzles.map((p, i) => ({
              label: `Phiếu ${index + 1} · Bài ${i + 1}`,
              content: <Grid values={p.solution} size={size} side={ANSWER_GRID_MM.width - 6} shapes={shapes} />,
            })),
          )}
        />
      )}
    </ToolLayout>
  );
}
