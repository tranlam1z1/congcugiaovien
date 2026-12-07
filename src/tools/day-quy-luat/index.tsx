import { useMemo } from 'react';
import { CheckGroup } from '@/components/CheckGroup';
import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { NumberField, SelectField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { Shape, SHAPE_NAMES } from '@/core/art/Shape';
import { intIn, oneOf, someOf } from '@/core/options';
import { AnswerPages } from '@/core/print/AnswerPages';
import { BlockPages, type Block } from '@/core/print/BlockPages';
import { getPrintFont } from '@/core/print/fonts';
import { wrapText } from '@/core/print/wrap';
import { deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { COLORS, CYCLES, generate, KIND_LABEL, KINDS, type Cycle, type Kind, type Row } from './generator';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  kinds: ['cong', 'tru', 'hinh'] as Kind[],
  cycles: ['AB', 'ABC'] as Cycle[],
  range: 20,
  count: 8,
};

const RANGES = [20, 50, 100, 1000] as const;
const FALLBACK_TITLE = 'Tìm quy luật rồi điền tiếp';

function blockFor(row: Row, number: number): Block {
  const picture = row.kind === 'hinh' || row.kind === 'mau';
  return {
    height: 24,
    node: (
      <>
        <p className="font-bold" style={{ height: '7mm', fontSize: '4.2mm' }}>
          Câu {number}
        </p>
        <div className="flex gap-[2mm]">
          {row.items.map((item, i) => (
            <div key={i} className="flex items-center justify-center border border-black" style={{ width: '20mm', height: '14mm', fontSize: '5.5mm' }}>
              {row.blanks.includes(i) ? '' : picture ? (
                <Shape index={row.kind === 'mau' ? 0 : item} size={10} color={row.kind === 'mau' ? COLORS[item]!.value : undefined} />
              ) : (
                item
              )}
            </div>
          ))}
        </div>
      </>
    ),
  };
}

const answerOf = (row: Row) =>
  row.blanks
    .map((i) => {
      const item = row.items[i]!;
      return row.kind === 'hinh' ? SHAPE_NAMES[item] : row.kind === 'mau' ? `màu ${COLORS[item]!.name}` : String(item);
    })
    .join(', ');

export default function DayQuyLuat({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const kinds = someOf(options.kinds, KINDS, DEFAULTS.kinds);
  const cycles = someOf(options.cycles, CYCLES, DEFAULTS.cycles);
  const range = oneOf(options.range, RANGES, 20);
  const count = intIn(options.count, 2, 30, 8);

  const sheets = useMemo(
    () =>
      sheetNames(options).map((studentName, index) => ({
        studentName,
        rows: generate(kinds, count, range, cycles, deriveSeed(options.seed, index)),
      })),
    [options.students, options.copies, options.seed, options.kinds, options.cycles, count, range],
  );

  const font = getPrintFont(options.font);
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
          title: 'Dạng dãy',
          content: (
            <>
              <CheckGroup label="Các dạng" value={kinds} options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))} onChange={(next) => patch({ kinds: next })} />
              <SelectField label="Phạm vi số" value={String(range)} options={RANGES.map((r) => ({ value: String(r), label: `Trong ${r}` }))} onChange={(value) => patch({ range: Number(value) })} />
              <CheckGroup label="Kiểu lặp hình, màu" value={cycles} options={CYCLES.map((c) => ({ value: c, label: c }))} onChange={(next) => patch({ cycles: next })} />
              <NumberField label="Số câu mỗi phiếu" value={count} min={2} max={30} onChange={(value) => patch({ count: value })} />
            </>
          ),
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
        { title: 'Đầu phiếu', content: <HeaderFields value={options} onChange={patch} defaultTitle={FALLBACK_TITLE} /> },
        { title: 'Số phiếu và học sinh', content: <SheetCountFields value={options} onChange={patch} /> },
      ]}
    >
      {sheets.map((sheet, index) => (
        <BlockPages
          key={index}
          blocks={sheet.rows.map((row, i) => blockFor(row, i + 1))}
          header={{ title, school: options.school, showNameLine: options.showNameLine }}
          studentName={sheet.studentName}
          large={options.largeText}
          font={font}
        />
      ))}
      {options.answerKey && (
        <AnswerPages
          title={title}
          seed={options.seed}
          columns={1}
          blocks={sheets.map((sheet, index) => ({
            label: `Phiếu ${index + 1}${sheet.studentName ? ` · ${sheet.studentName}` : ''}`,
            answers: sheet.rows.flatMap((row, i) => wrapText(`Câu ${i + 1}: ${answerOf(row)}`, 48)),
          }))}
        />
      )}
    </ToolLayout>
  );
}
