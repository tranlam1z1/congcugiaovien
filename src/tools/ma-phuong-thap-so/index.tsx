import { useMemo } from 'react';
import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { NumberField, SelectField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { intIn, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { AnswerGrids } from '@/core/print/AnswerGrids';
import { bodyHeights } from '@/core/print/BlockPages';
import { getPrintFont } from '@/core/print/fonts';
import { SheetHeader } from '@/core/print/SheetHeader';
import { deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { generate, type Puzzle } from './generator';

const DEFAULTS = { ...COMMON_DEFAULTS, kind: 'tron' as 'ma-phuong' | 'thap' | 'tron', floors: 3, range: 20, blanks: 3, count: 4 };
const FALLBACK_TITLE = 'Ma phương và tháp số';

function Cell({ text, width, height }: { text: number | ''; width: number; height: number }) {
  return (
    <div
      className="flex items-center justify-center border border-black"
      style={{ width: `${width}mm`, height: `${height}mm`, fontSize: `${Math.min(height * 0.5, width * 0.35)}mm`, lineHeight: 1.2 }}
    >
      {text}
    </div>
  );
}

function Figure({ puzzle, answer = false }: { puzzle: Puzzle; answer?: boolean }) {
  const show = (i: number) => (!answer && puzzle.hidden[i] ? '' : puzzle.values[i]!);
  if (puzzle.kind === 'ma-phuong') {
    return (
      <div className="flex flex-col items-center">
        <p style={{ fontSize: '3.4mm' }}>Tổng mỗi hàng, cột, chéo: {puzzle.sum}</p>
        {[0, 1, 2].map((r) => (
          <div key={r} className="flex">
            {[0, 1, 2].map((c) => (
              <Cell key={c} text={show(r * 3 + c)} width={17} height={15} />
            ))}
          </div>
        ))}
      </div>
    );
  }
  const { floors } = puzzle;
  const start = (r: number) => (r * (2 * floors - r + 1)) / 2;
  return (
    <div className="flex flex-col items-center">
      {Array.from({ length: floors }, (_, i) => floors - 1 - i).map((r) => (
        <div key={r} className="flex">
          {Array.from({ length: floors - r }, (_, c) => (
            <Cell key={c} text={show(start(r) + c)} width={15} height={12} />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function MaPhuong({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const kind = oneOf(options.kind, ['ma-phuong', 'thap', 'tron'] as const, 'tron');
  const floors = intIn(options.floors, 3, 5, 3);
  const range = oneOf(options.range, [20, 100, 1000] as const, 20);
  const blanks = intIn(options.blanks, 1, 10, 3);
  const count = intIn(options.count, 1, 6, 4);
  const sheets = useMemo(
    () =>
      sheetNames(options).map((studentName, index) => ({
        studentName,
        puzzles: generate({ kind, floors, range, blanks, count }, deriveSeed(options.seed, index)),
      })),
    [options.students, options.copies, options.seed, kind, floors, range, blanks, count],
  );

  const title = options.title.trim() || FALLBACK_TITLE;
  const header = { title, school: options.school, showNameLine: options.showNameLine };
  const height = (bodyHeights(header, options.largeText, getPrintFont(options.font)).first - 8) / Math.ceil(count / 2);

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      seed={{ value: options.seed, onChange: (seed) => patch({ seed }) }}
      answerKey={{ checked: options.answerKey, onChange: (answerKey) => patch({ answerKey }) }}
      options={[
        {
          title: 'Bài toán',
          content: (
            <>
              <SelectField
                label="Dạng"
                value={kind}
                options={[
                  { value: 'tron', label: 'Cả hai' },
                  { value: 'ma-phuong', label: 'Ma phương 3×3' },
                  { value: 'thap', label: 'Tháp số' },
                ]}
                onChange={(value) => patch({ kind: value })}
              />
              <NumberField label="Số tầng tháp" value={floors} min={3} max={5} onChange={(value) => patch({ floors: value })} />
              <SelectField
                label="Phạm vi số"
                value={String(range)}
                options={[20, 100, 1000].map((r) => ({ value: String(r), label: `Trong ${r}` }))}
                onChange={(value) => patch({ range: Number(value) })}
              />
              <NumberField label="Số ô trống mỗi bài" value={blanks} min={1} max={10} hint="Tự giảm nếu che nhiều quá thì không giải được." onChange={(value) => patch({ blanks: value })} />
              <NumberField label="Số bài mỗi trang" value={count} min={1} max={6} onChange={(value) => patch({ count: value })} />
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
          <div className="grid grid-cols-2">
            {sheet.puzzles.map((puzzle, i) => (
              <div key={i} className="flex items-center justify-center" style={{ height: `${height}mm` }}>
                <Figure puzzle={puzzle} />
              </div>
            ))}
          </div>
        </A4Page>
      ))}
      {options.answerKey && (
        <AnswerGrids
          title={title}
          seed={options.seed}
          blocks={sheets.flatMap((sheet, s) =>
            sheet.puzzles.map((puzzle, i) => ({ label: `Phiếu ${s + 1} · Bài ${i + 1}`, content: <Figure puzzle={puzzle} answer /> })),
          )}
        />
      )}
    </ToolLayout>
  );
}
