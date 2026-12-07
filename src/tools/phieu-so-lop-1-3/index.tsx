import { useMemo, type ReactNode } from 'react';
import { CheckGroup } from '@/components/CheckGroup';
import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { NumberField, SelectField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { intIn, oneOf, someOf } from '@/core/options';
import { AnswerPages } from '@/core/print/AnswerPages';
import { BlockPages, BODY_WIDTH_MM, type Block } from '@/core/print/BlockPages';
import { getPrintFont, type PrintFont } from '@/core/print/fonts';
import { paginate } from '@/core/print/paper';
import { textMetrics } from '@/core/print/wrap';
import { deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { readNumber } from '@/core/vi/numbers';
import {
  answerOf,
  generate,
  KIND_INFO,
  KINDS,
  RANGES,
  TICKS,
  type Kind,
  type Question,
  type Range,
  type Section,
  type Shape,
} from './generator';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  range: 20 as Range,
  kinds: ['dem-hinh', 'lien-ke', 'tach-so', 'tia-so'] as Kind[],
  count: 4,
};

const SHAPE_PATHS: Record<Shape, string> = {
  tron: 'M1 5a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z',
  vuong: 'M1.5 1.5H8.5V8.5H1.5Z',
  'tam-giac': 'M5 1L9 8.5H1Z',
  sao: 'M5 .8L6.2 3.7L9.3 3.9L6.9 5.9L7.7 8.9L5 7.2L2.3 8.9L3.1 5.9L.7 3.9L3.8 3.7Z',
  tim: 'M5 9C1 6 .6 4.3 1.1 3C1.8 1.2 4 1 5 2.8C6 1 8.2 1.2 8.9 3C9.4 4.3 9 6 5 9Z',
};

const dots = (text = '') => <span>{text}………</span>;
const box = 'inline-block border border-black rounded-[1mm]';

function NumberLine({ q, em }: { q: Extract<Question, { kind: 'tia-so' }>; em: number }) {
  const step = BODY_WIDTH_MM / (TICKS + 0.4);
  const size = Math.min(em * 0.9, step * 0.32);
  return (
    <svg width={`${BODY_WIDTH_MM}mm`} height="20mm" viewBox={`0 0 ${BODY_WIDTH_MM} 20`}>
      <path
        d={`M2 6H${BODY_WIDTH_MM - 1}M${BODY_WIDTH_MM - 4} 4L${BODY_WIDTH_MM - 1} 6L${BODY_WIDTH_MM - 4} 8`}
        fill="none"
        stroke="#000"
        strokeWidth="0.4"
      />
      {Array.from({ length: TICKS }, (_, i) => {
        const x = step * (i + 0.5);
        return (
          <g key={i}>
            <line x1={x} y1="3.5" x2={x} y2="8.5" stroke="#000" strokeWidth="0.4" />
            {q.hidden.includes(i) ? (
              <rect
                x={x - step * 0.4}
                y="10.5"
                width={step * 0.8}
                height="8.5"
                rx="1"
                fill="none"
                stroke="#000"
                strokeWidth="0.3"
              />
            ) : (
              <text x={x} y="16.5" textAnchor="middle" fontSize={size} fill="#000">
                {q.start + i * q.step}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function layoutFor(kind: Kind, large: boolean, font: PrintFont, range: Range) {
  const { line, factor } = textMetrics(large, font);
  const wide = factor > 1.15 || large;
  return {
    'dem-hinh': { columns: 2, height: 30 },
    'lien-ke': { columns: wide ? 1 : 2, height: line + 7 },
    'tach-so': { columns: 1, height: line + 4 },
    'doc-viet': { columns: 1, height: line * (range > 100 && factor > 1.15 ? 2 : 1) + 5 },
    'sap-xep': { columns: 1, height: line * 2 + 7 },
    'tia-so': { columns: 1, height: 25 },
  }[kind];
}

function render(q: Question, number: number, em: number): ReactNode {
  const label = <span className="mr-[1.5mm]">{number})</span>;
  switch (q.kind) {
    case 'dem-hinh': {
      const columns = 7;
      return (
        <div className="flex items-center gap-[2mm]">
          {label}
          <svg width="56mm" height="24mm" viewBox="0 0 70 30" className="shrink-0">
            {Array.from({ length: q.count }, (_, i) => (
              <path
                key={i}
                d={SHAPE_PATHS[q.shape]}
                transform={`translate(${(i % columns) * 10} ${Math.floor(i / columns) * 10})`}
                fill="none"
                stroke="#000"
                strokeWidth="0.6"
              />
            ))}
          </svg>
          <span className={`${box} h-[12mm] w-[14mm]`} />
        </div>
      );
    }
    case 'lien-ke':
      return (
        <div className="flex items-center gap-[2mm] whitespace-nowrap">
          {label}
          <span className={`${box} h-[10mm] w-[16mm]`} />
          <span>←</span>
          <b className="min-w-[14mm] text-center">{q.value}</b>
          <span>→</span>
          <span className={`${box} h-[10mm] w-[16mm]`} />
        </div>
      );
    case 'tach-so':
      return (
        <p className="whitespace-nowrap">
          {label}Số {q.value} gồm {q.value >= 100 && <>{dots()} trăm, </>}
          {dots()} chục và {dots()} đơn vị.
        </p>
      );
    case 'doc-viet':
      return q.toWords ? (
        <p>
          {label}
          <b>{q.value}</b> đọc là: ……………………………………
        </p>
      ) : (
        <p>
          {label}“{readNumber(q.value)}” viết là: …………
        </p>
      );
    case 'sap-xep':
      return (
        <div>
          <p className="whitespace-nowrap">
            {label}
            <b>{q.values.join('; ')}</b> — từ {q.ascending ? 'bé đến lớn' : 'lớn đến bé'}:
          </p>
          <p>…………………………………………………</p>
        </div>
      );
    case 'tia-so':
      return <NumberLine q={q} em={em} />;
  }
}

function blocksFor(sections: Section[], large: boolean, font: PrintFont, range: Range): Block[] {
  const { line, em } = textMetrics(large, font);
  return sections.flatMap(({ kind, questions }, s) => {
    const { columns, height } = layoutFor(kind, large, font, range);
    return [
      {
        height: line + 3,
        keepWithNext: true,
        node: (
          <p className="font-bold">
            Bài {s + 1}. {KIND_INFO[kind].instruction}
          </p>
        ),
      },
      ...paginate(questions, columns).map(
        (row, r): Block => ({
          height,
          node: (
            <ol className="grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
              {row.map((q, i) => (
                <li key={i}>{render(q, r * columns + i + 1, em)}</li>
              ))}
            </ol>
          ),
        }),
      ),
    ];
  });
}

export default function PhieuSo({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const range = oneOf(options.range, RANGES, 20);
  const kinds = someOf(options.kinds, KINDS, DEFAULTS.kinds);
  const count = intIn(options.count, 1, 10, 4);

  const sheets = useMemo(
    () =>
      sheetNames(options).map((studentName, index) => ({
        studentName,
        sections: generate(kinds, count, range, deriveSeed(options.seed, index)),
      })),
    [options.students, options.copies, options.seed, options.kinds, options.count, options.range],
  );

  const font = getPrintFont(options.font);
  const fallbackTitle = `Phiếu số trong phạm vi ${range}`;
  const title = options.title.trim() || fallbackTitle;

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      seed={{ value: options.seed, onChange: (seed) => patch({ seed }) }}
      answerKey={{ checked: options.answerKey, onChange: (answerKey) => patch({ answerKey }) }}
      options={[
        {
          title: 'Dạng bài',
          content: (
            <>
              <SelectField
                label="Phạm vi số"
                value={String(range)}
                options={RANGES.map((r) => ({ value: String(r), label: `Trong ${r}` }))}
                onChange={(value) => patch({ range: Number(value) as Range })}
              />
              <CheckGroup
                label="Các dạng"
                value={kinds}
                options={KINDS.map((kind) => ({ value: kind, label: KIND_INFO[kind].label }))}
                onChange={(next) => patch({ kinds: next })}
              />
              <NumberField
                label="Số câu mỗi dạng"
                value={count}
                min={1}
                max={10}
                onChange={(value) => patch({ count: value })}
              />
            </>
          ),
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
        {
          title: 'Đầu phiếu',
          content: <HeaderFields value={options} onChange={patch} defaultTitle={fallbackTitle} />,
        },
        {
          title: 'Số phiếu và học sinh',
          content: <SheetCountFields value={options} onChange={patch} />,
        },
      ]}
    >
      {sheets.map((sheet, index) => (
        <BlockPages
          key={index}
          blocks={blocksFor(sheet.sections, options.largeText, font, range)}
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
          blocks={sheets.flatMap((sheet, index) =>
            sheet.sections.map((section, s) => ({
              label: `Phiếu ${index + 1}${sheet.studentName ? ` · ${sheet.studentName}` : ''} · Bài ${s + 1}`,
              answers: section.questions.map(answerOf),
            })),
          )}
        />
      )}
    </ToolLayout>
  );
}
