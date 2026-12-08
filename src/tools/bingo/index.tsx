import { useMemo } from 'react';
import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { StudentListInput } from '@/components/StudentListInput';
import { CheckboxField, NumberField, SelectField, TextAreaField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { intIn, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { FitLine } from '@/core/print/FitLine';
import { getPrintFont, PRINT_FONTS } from '@/core/print/fonts';
import { paginate } from '@/core/print/paper';
import { MAX_HEADING_LENGTH } from '@/core/print/SheetHeader';
import { fitText, fontFactor } from '@/core/print/wrap';
import { MAX_STUDENTS, parseStudentList } from '@/core/studentList';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { cellsNeeded, itemsOf, makeCards, SOURCES, type Item, type Source } from './cards';
import { Stage } from './Stage';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  size: 4,
  source: 'so' as Source,
  from: 1,
  to: 50,
  words: 'cat\ndog\nfish\nbird\nrabbit\nduck\ncow\npig\nhorse\nsheep\ngoat\nhen\ntiger\nlion\nbear\nmonkey\nelephant\nsnake\nfrog\nzebra\ngiraffe\npanda\nfox\nwolf\ndeer',
  free: true,
  cards: 8,
  perPage: 4 as 1 | 2 | 4,
  callSheet: true,
};

/** Khung (mm) của một thẻ trên trang, theo số thẻ mỗi trang. */
const SLOTS = {
  1: { width: 180, height: 230, columns: 1, landscape: false },
  2: { width: 126, height: 175, columns: 2, landscape: true },
  4: { width: 88, height: 130, columns: 2, landscape: false },
} as const;

function Card({
  cells,
  size,
  perPage,
  title,
  number,
  factor,
  large,
  name,
}: {
  large: boolean;
  /** Chuỗi rỗng là dòng chấm để học sinh tự ghi; undefined là không in dòng tên. */
  name?: string;
  cells: (string | null)[];
  size: number;
  perPage: 1 | 2 | 4;
  title: string;
  number: number;
  factor: number;
}) {
  const slot = SLOTS[perPage];
  const cell = Math.min(slot.width / size, (slot.height - 29) / size);
  return (
    <section data-item data-card className="mx-auto" style={{ width: `${cell * size + 1}mm` }}>
      <div className="text-center" style={{ height: '12mm' }}>
        <FitLine text={title} width={cell * size} size={perPage === 4 ? 5 : 8} factor={factor} bold />
      </div>
      <div className="grid w-max border-t-2 border-l-2 border-black" style={{ gridTemplateColumns: `repeat(${size}, ${cell}mm)` }}>
        {cells.map((label, i) => {
          const fitted = fitText(label ?? 'FREE', cell - 3, cell - 3, { max: cell * (large ? 0.65 : 0.45), factor });
          return (
            <div
              key={i}
              data-cell
              className="flex flex-col items-center justify-center overflow-hidden border-r-2 border-b-2 border-black font-bold"
              style={{
                height: `${cell}mm`,
                fontSize: `${fitted.size}mm`,
                lineHeight: 1.25,
                background: label === null ? '#ffe08a' : undefined,
              }}
            >
              {fitted.lines.map((line, j) => (
                <p key={j} className="whitespace-nowrap">
                  {line}
                </p>
              ))}
            </div>
          );
        })}
      </div>
      <p className="text-right text-[9pt]">Thẻ số {number}</p>
      {name !== undefined && (
        <FitLine text={`Họ và tên: ${name || '………………………'}`} width={cell * size} size={4} factor={factor} />
      )}
    </section>
  );
}

/** Thẻ gọi: mọi mục để giáo viên cắt rời hoặc đánh dấu. */
function CallSheets({ items, landscape }: { items: Item[]; landscape: boolean }) {
  // Mọi trang in chung một khổ nên thẻ gọi xếp theo hướng giấy của thẻ chơi.
  const columns = landscape ? 7 : 5;
  const rows = landscape ? 8 : 12;
  const cell = (landscape ? 272 : 185) / columns;
  return paginate(items, columns * rows).map((page, index) => (
    <A4Page key={index} plain>
      <h2 className="sheet-title mb-[4mm]">Thẻ gọi cho giáo viên (cắt rời hoặc đánh dấu)</h2>
      <div
        className="grid w-max border-t border-l border-dashed border-black"
        style={{ gridTemplateColumns: `repeat(${columns}, ${cell}mm)` }}
      >
        {page.map((item) => {
          const text = item.call === item.label ? item.label : `${item.call} = ${item.label}`;
          const fitted = fitText(text, cell - 4, 17, { max: 6 });
          return (
            <div
              data-item
              key={item.label}
              className="flex h-[20mm] flex-col items-center justify-center overflow-hidden border-r border-b border-dashed border-black font-bold"
              style={{ fontSize: `${fitted.size}mm`, lineHeight: 1.25 }}
            >
              {fitted.lines.map((line, j) => (
                <p key={j} className="whitespace-nowrap">
                  {line}
                </p>
              ))}
            </div>
          );
        })}
      </div>
    </A4Page>
  ));
}

export default function Bingo({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const size = oneOf(options.size, [3, 4, 5], 4);
  const source = oneOf(options.source, SOURCES, 'so');
  const from = intIn(options.from, 0, 9999, 1);
  const to = intIn(options.to, 0, 9999, 50);
  const students = parseStudentList(options.students).slice(0, MAX_STUDENTS);
  // Có danh sách học sinh thì mỗi em một thẻ.
  const count = students.length || intIn(options.cards, 1, 60, 8);
  const perPage = oneOf(options.perPage, [1, 2, 4] as const, 4);
  const items = useMemo(
    () => itemsOf(source, from, to, options.words, options.seed),
    [source, from, to, options.words, options.seed],
  );
  const cards = makeCards(items, size, options.free, count, options.seed);
  const need = cellsNeeded(size, options.free);
  const title = options.title.trim() || 'BINGO';
  const slot = SLOTS[perPage];
  const factor = fontFactor(getPrintFont(options.font));

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      orientation={slot.landscape ? 'landscape' : 'portrait'}
      onReset={reset}
      seed={{ value: options.seed, onChange: (seed) => patch({ seed }) }}
      stage={<Stage key={`${source}-${from}-${to}-${options.words}`} items={items} hideLabel={source === 'phep-tinh'} />}
      editor={
        items.length < need && (
          <p role="alert" className="rounded-lg border-2 border-accent bg-surface p-3">
            Thẻ {size}×{size} cần ít nhất {need} mục khác nhau, đang có {items.length}.
          </p>
        )
      }
      options={[
        {
          title: 'Nội dung',
          content: (
            <>
              <SelectField
                label="Nội dung thẻ"
                value={source}
                options={[
                  { value: 'so', label: 'Dãy số' },
                  { value: 'tu', label: 'Danh sách từ' },
                  { value: 'phep-tinh', label: 'Phép tính (thẻ ghi kết quả)' },
                ]}
                onChange={(value) => patch({ source: value })}
              />
              {source === 'tu' ? (
                <TextAreaField label="Danh sách từ (mỗi dòng một từ)" rows={10} value={options.words} onChange={(words) => patch({ words })} />
              ) : (
                <>
                  <NumberField label="Từ số" value={from} min={0} max={9999} onChange={(v) => patch({ from: v })} />
                  <NumberField label="Đến số" hint="Tối đa 200 số." value={to} min={0} max={9999} onChange={(v) => patch({ to: v })} />
                </>
              )}
            </>
          ),
        },
        {
          title: 'Thẻ',
          content: (
            <>
              <SelectField
                label="Lưới"
                value={String(size)}
                options={[3, 4, 5].map((s) => ({ value: String(s), label: `${s} × ${s}` }))}
                onChange={(value) => patch({ size: Number(value) })}
              />
              {size % 2 === 1 && (
                <CheckboxField label="Ô FREE ở giữa" checked={options.free} onChange={(free) => patch({ free })} />
              )}
              {students.length === 0 ? (
                <NumberField label="Số thẻ" value={count} min={1} max={60} onChange={(v) => patch({ cards: v })} />
              ) : (
                <p>In {count} thẻ theo danh sách học sinh.</p>
              )}
              <StudentListInput value={options.students} onChange={(students) => patch({ students })} />
              <CheckboxField label='Dòng "Họ và tên"' checked={options.showNameLine} onChange={(showNameLine) => patch({ showNameLine })} />
              <SelectField
                label="Số thẻ mỗi trang"
                value={String(perPage)}
                options={[1, 2, 4].map((n) => ({ value: String(n), label: `${n} thẻ` }))}
                onChange={(value) => patch({ perPage: Number(value) as 1 | 2 | 4 })}
              />
              <CheckboxField label="In thẻ gọi cho giáo viên" checked={options.callSheet} onChange={(callSheet) => patch({ callSheet })} />
            </>
          ),
        },
        {
          title: 'Tiêu đề và chữ',
          content: (
            <>
              <TextField label="Tiêu đề thẻ" value={options.title} placeholder="BINGO" maxLength={MAX_HEADING_LENGTH / 2} onChange={(title) => patch({ title })} />
              <SelectField label="Font chữ" value={options.font} options={PRINT_FONTS.map((f) => ({ value: f.id, label: f.label }))} onChange={(font) => patch({ font })} />
              <CheckboxField label="Chữ to cho lớp 1" checked={options.largeText} onChange={(largeText) => patch({ largeText })} />
            </>
          ),
        },
      ]}
    >
      {paginate(cards, perPage).map((page, p) => (
        <A4Page key={p}>
          <div className="grid gap-x-[6mm] gap-y-[2mm]" style={{ gridTemplateColumns: `repeat(${slot.columns}, minmax(0, 1fr))` }}>
            {page.map((cells, i) => (
              <Card key={i} cells={cells} size={size} perPage={perPage} title={title} number={p * perPage + i + 1} factor={factor} large={options.largeText} name={students[p * perPage + i] ?? (options.showNameLine ? '' : undefined)} />
            ))}
          </div>
        </A4Page>
      ))}
      {options.callSheet && cards.length > 0 && <CallSheets items={items} landscape={slot.landscape} />}
    </ToolLayout>
  );
}
