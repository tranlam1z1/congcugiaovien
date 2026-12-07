import { useMemo } from 'react';
import { CheckGroup } from '@/components/CheckGroup';
import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { NumberField, SelectField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { intIn, oneOf, someOf } from '@/core/options';
import { AnswerPages } from '@/core/print/AnswerPages';
import { BlockPages, BODY_WIDTH_MM, type Block } from '@/core/print/BlockPages';
import { getPrintFont } from '@/core/print/fonts';
import { paginate } from '@/core/print/paper';
import { textWidthEm } from '@/core/print/textWidth';
import { textMetrics } from '@/core/print/wrap';
import { deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { generate, KIND_INFO, KINDS, type Kind, type Part, type Section } from './generator';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  grade: 4 as 4 | 5,
  kinds: ['cong-tru', 'nhan', 'phan-so', 'tim-x'] as Kind[],
  count: 4,
};

/** Số cột mong muốn và số dòng chữ để trống cho bài làm. */
const SHAPE: Record<Kind, { columns: number; space: number; fraction?: boolean }> = {
  'cong-tru': { columns: 3, space: 4 },
  nhan: { columns: 3, space: 6 },
  chia: { columns: 3, space: 7 },
  'rut-gon': { columns: 3, space: 0.3, fraction: true },
  'quy-dong': { columns: 2, space: 2.2, fraction: true },
  'phan-so': { columns: 2, space: 1.2, fraction: true },
  'thap-phan': { columns: 2, space: 4 },
  'tim-x': { columns: 2, space: 3 },
  'tinh-nhanh': { columns: 1, space: 3 },
  'don-vi': { columns: 2, space: 0.2 },
};

const partText = (part: Part) =>
  typeof part === 'string' ? part : String(Math.max(part.n, part.d)) + ' ';

function Expression({ parts }: { parts: Part[] }) {
  return (
    <span className="inline-flex items-center whitespace-pre">
      {parts.map((part, i) =>
        typeof part === 'string' ? (
          <span key={i}>{part}</span>
        ) : (
          <span key={i} className="inline-flex flex-col items-center leading-tight">
            <span className="px-[0.8mm]">{part.n}</span>
            <span className="border-t border-black px-[0.8mm]">{part.d}</span>
          </span>
        ),
      )}
    </span>
  );
}

function blocksFor(sections: Section[], large: boolean, fontId: string): Block[] {
  const { em, line, factor } = textMetrics(large, getPrintFont(fontId));
  return sections.flatMap(({ kind, questions }, section) => {
    const shape = SHAPE[kind];
    const widest = Math.max(
      1,
      // Dấu trừ và khoảng trắng nhóm số không có trong bảng độ rộng: tính như ký tự thường.
      ...questions.map(
        (q) =>
          textWidthEm(`10) ${q.parts.map(partText).join('')}`.replace(/−/g, '+').replace(/\u00a0/g, ' ')) *
          factor *
          em,
      ),
    );
    const columns = Math.max(1, Math.min(shape.columns, Math.floor(BODY_WIDTH_MM / (widest + 4))));
    const height = line * ((shape.fraction ? 1.9 : 1) + shape.space) + 3;
    const heading: Block = {
      height: line + 3,
      keepWithNext: true,
      node: (
        <p className="font-bold">
          Bài {section + 1}. {KIND_INFO[kind].instruction}
        </p>
      ),
    };
    return [
      heading,
      ...paginate(questions, columns).map(
        (row, r): Block => ({
          height,
          node: (
            <ol className="grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
              {row.map((question, i) => (
                <li key={i} className="flex items-center gap-[1.5mm] self-start whitespace-nowrap">
                  <span>{r * columns + i + 1})</span>
                  <Expression parts={question.parts} />
                </li>
              ))}
            </ol>
          ),
        }),
      ),
    ];
  });
}

export default function PhieuToan45({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const grade = oneOf(options.grade, [4, 5] as const, 4);
  const kinds = someOf(options.kinds, KINDS, DEFAULTS.kinds);
  const count = intIn(options.count, 1, 12, 4);

  const sheets = useMemo(
    () =>
      sheetNames(options).map((studentName, index) => ({
        studentName,
        sections: generate(kinds, count, grade, deriveSeed(options.seed, index)),
      })),
    [options.students, options.copies, options.seed, options.kinds, options.count, options.grade],
  );

  const font = getPrintFont(options.font);
  const fallbackTitle = `Ôn tập toán lớp ${grade}`;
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
                label="Lớp"
                value={String(grade)}
                options={[
                  { value: '4', label: 'Lớp 4' },
                  { value: '5', label: 'Lớp 5 (số lớn hơn)' },
                ]}
                onChange={(value) => patch({ grade: Number(value) as 4 | 5 })}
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
                max={12}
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
          blocks={blocksFor(sheet.sections, options.largeText, options.font)}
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
          columns={kinds.includes('quy-dong') ? 2 : 4}
          blocks={sheets.flatMap((sheet, index) =>
            sheet.sections.map((section, s) => ({
              label: `Phiếu ${index + 1}${sheet.studentName ? ` · ${sheet.studentName}` : ''} · Bài ${s + 1}`,
              answers: section.questions.map((q) => q.answer),
            })),
          )}
        />
      )}
    </ToolLayout>
  );
}
