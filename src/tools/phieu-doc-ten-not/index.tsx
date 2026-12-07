import { useMemo } from 'react';
import { HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { NumberField, SelectField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { ClefSign, NoteHead, StaffLines, type Clef } from '@/core/art/music';
import { intIn, oneOf } from '@/core/options';
import { AnswerPages } from '@/core/print/AnswerPages';
import { BlockPages, type Block } from '@/core/print/BlockPages';
import { getPrintFont } from '@/core/print/fonts';
import { createRng, deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';

const DEFAULTS = { ...COMMON_DEFAULTS, clef: 'sol' as Clef, span: 'khuong' as 'co-ban' | 'khuong' | 'rong', names: 'viet' as 'viet' | 'chu', rows: 6 };
const FALLBACK_TITLE = 'Đọc tên nốt nhạc';
const NAMES = { viet: ['Đô', 'Rê', 'Mi', 'Pha', 'Son', 'La', 'Si'], chu: ['C', 'D', 'E', 'F', 'G', 'A', 'B'] };
/** Bậc tính từ Đô giữa (0). Dòng dưới cùng: khóa Sol là Mi (2), khóa Fa là Son thấp (−10). */
const BOTTOM: Record<Clef, number> = { sol: 2, fa: -10 };
/** Khoảng bậc so với dòng dưới cùng: [thấp nhất, cao nhất]. */
const SPANS = { 'co-ban': [0, 5], khuong: [0, 8], rong: [-2, 10] } as const;
const PER_ROW = 8;
const GAP = 2.6;

function row(clef: Clef, steps: number[]): Block {
  const top = 11;
  const bottom = top + 4 * GAP;
  const y = (step: number) => bottom - (step * GAP) / 2;
  return {
    height: 40,
    node: (
      <svg width="186mm" height="38mm" viewBox="0 0 186 38">
        <StaffLines x={0} y={top} width={186} gap={GAP} />
        <ClefSign clef={clef} x={2} y={top} gap={GAP} />
        {steps.map((step, i) => {
          const x = 24 + i * 20.5;
          return (
            <g key={i}>
              {[-2, 10]
                .filter((line) => (line < 0 ? step <= line : step >= line))
                .map((line) => (
                  <line key={line} x1={x - 3.2} x2={x + 3.2} y1={y(line)} y2={y(line)} stroke="#000" strokeWidth={0.2} />
                ))}
              <NoteHead x={x} y={y(step)} gap={GAP} filled={false} />
              <line x1={x - 7} x2={x + 7} y1={35} y2={35} stroke="#000" strokeWidth={0.2} strokeDasharray="0.6 0.8" />
            </g>
          );
        })}
      </svg>
    ),
  };
}

export default function DocTenNot({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const clef = oneOf(options.clef, ['sol', 'fa'] as const, 'sol');
  const span = oneOf(options.span, ['co-ban', 'khuong', 'rong'] as const, 'khuong');
  const names = oneOf(options.names, ['viet', 'chu'] as const, 'viet');
  const rows = intIn(options.rows, 1, 12, 6);

  const sheets = useMemo(
    () =>
      sheetNames(options).map((studentName, index) => {
        const rng = createRng(deriveSeed(options.seed, index));
        const [low, high] = SPANS[span];
        let last: number = high + 1;
        return {
          studentName,
          rows: Array.from({ length: rows }, () =>
            Array.from({ length: PER_ROW }, () => {
              let step = rng.int(low, high);
              while (step === last) step = rng.int(low, high);
              return (last = step);
            }),
          ),
        };
      }),
    [options.students, options.copies, options.seed, span, rows],
  );
  const nameOf = (step: number) => NAMES[names][(((step + BOTTOM[clef]) % 7) + 7) % 7]!;
  const title = options.title.trim() || FALLBACK_TITLE;

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      seed={{ value: options.seed, onChange: (seed) => patch({ seed }) }}
      answerKey={{ checked: options.answerKey, onChange: (answerKey) => patch({ answerKey }) }}
      options={[
        {
          title: 'Nốt nhạc',
          content: (
            <>
              <SelectField label="Khóa" value={clef} options={[{ value: 'sol', label: 'Khóa Sol' }, { value: 'fa', label: 'Khóa Fa' }]} onChange={(value) => patch({ clef: value })} />
              <SelectField
                label="Phạm vi nốt"
                value={span}
                options={[
                  { value: 'co-ban', label: 'Sáu nốt thấp trên khuông' },
                  { value: 'khuong', label: 'Cả khuông' },
                  { value: 'rong', label: 'Có dòng kẻ phụ' },
                ]}
                onChange={(value) => patch({ span: value })}
              />
              <SelectField label="Cách gọi tên" value={names} options={[{ value: 'viet', label: 'Đô Rê Mi' }, { value: 'chu', label: 'C D E' }]} onChange={(value) => patch({ names: value })} />
              <NumberField label="Số dòng mỗi phiếu" value={rows} min={1} max={12} onChange={(value) => patch({ rows: value })} />
            </>
          ),
        },
        { title: 'Đầu phiếu', content: <HeaderFields value={options} onChange={patch} defaultTitle={FALLBACK_TITLE} /> },
        { title: 'Số phiếu và học sinh', content: <SheetCountFields value={options} onChange={patch} /> },
      ]}
    >
      {sheets.map((sheet, index) => (
        <BlockPages
          key={index}
          blocks={sheet.rows.map((steps) => row(clef, steps))}
          header={{ title, school: options.school, showNameLine: options.showNameLine }}
          studentName={sheet.studentName}
          large={false}
          font={getPrintFont(options.font)}
        />
      ))}
      {options.answerKey && (
        <AnswerPages
          title={title}
          seed={options.seed}
          columns={1}
          blocks={sheets.map((sheet, index) => ({
            label: `Phiếu ${index + 1}${sheet.studentName ? ` · ${sheet.studentName}` : ''}`,
            answers: sheet.rows.map((steps) => steps.map(nameOf).join(' · ')),
          }))}
        />
      )}
    </ToolLayout>
  );
}
