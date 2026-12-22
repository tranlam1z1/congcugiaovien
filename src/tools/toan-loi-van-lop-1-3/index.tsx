import { useMemo } from 'react';
import { CheckGroup } from '@/components/CheckGroup';
import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { NumberField, SelectField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { byGroup, useBank } from '@/core/bank';
import { intIn, oneOf, someOf } from '@/core/options';
import { AnswerPages } from '@/core/print/AnswerPages';
import { BlockPages, BODY_WIDTH_MM, type Block } from '@/core/print/BlockPages';
import { getPrintFont, type PrintFont } from '@/core/print/fonts';
import { textMetrics, wrapText } from '@/core/print/wrap';
import { deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import {
  answerOf,
  generate,
  GRADE_KINDS,
  KIND_LABEL,
  type Grade,
  type Kind,
  type Problem,
} from './generator';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  grade: 1 as Grade,
  range: 20,
  kinds: ['them', 'bot'] as Kind[],
  count: 3,
};

const RANGES: Record<Grade, number[]> = {
  1: [10, 20, 100],
  2: [20, 100],
  3: [100, 1000],
};

function blockFor(problem: Problem, number: number, large: boolean, font: PrintFont): Block {
  const { em, line, factor } = textMetrics(large, font);
  // Chừa chỗ cho "Bài 10." in đậm ở dòng đầu.
  const lines = wrapText(`Bài ${number}.   ${problem.text}`, BODY_WIDTH_MM / (em * factor * 1.04));
  const answer = line * 1.25;
  return {
    height: lines.length * line + answer * 5 + 10,
    node: (
      <>
        {lines.map((text, i) => (
          <p key={i} className="whitespace-nowrap">
            {i === 0 ? (
              <>
                <b>Bài {number}.</b> {text.slice(`Bài ${number}.`.length).trim()}
              </>
            ) : (
              text
            )}
          </p>
        ))}
        <div className="mx-[6mm] mt-[2mm] rounded-[2mm] border border-black px-[4mm]">
          <p className="text-center font-bold" style={{ lineHeight: `${answer}mm` }}>
            Bài giải
          </p>
          {['', '', 'Phép tính: ', 'Đáp số: '].map((label, i) => (
            <p
              key={i}
              className="flex items-end gap-[2mm] whitespace-nowrap"
              style={{ height: `${answer}mm` }}
            >
              {label}
              <span className="mb-[1.5mm] flex-1 border-b border-dotted border-black" />
            </p>
          ))}
        </div>
      </>
    ),
  };
}

export default function ToanLoiVan({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const grade = oneOf(options.grade, [1, 2, 3] as const, 1);
  const range = oneOf(options.range, RANGES[grade], RANGES[grade].at(-1)!);
  const kinds = someOf(options.kinds, GRADE_KINDS[grade], GRADE_KINDS[grade]);
  const count = intIn(options.count, 1, 12, 3);

  const bank = useBank('loi-van');
  const templates = useMemo(() => byGroup(bank), [bank]);

  const sheets = useMemo(
    () =>
      sheetNames(options).map((studentName, index) => ({
        studentName,
        problems: generate(kinds, count, grade, range, deriveSeed(options.seed, index), templates),
      })),
    [options.students, options.copies, options.seed, options.kinds, count, grade, range, templates],
  );

  const font = getPrintFont(options.font);
  const fallbackTitle = `Giải toán có lời văn lớp ${grade}`;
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
                options={[1, 2, 3].map((g) => ({ value: String(g), label: `Lớp ${g}` }))}
                onChange={(value) => {
                  const next = Number(value) as Grade;
                  patch({ grade: next, kinds: [...GRADE_KINDS[next]], range: RANGES[next].at(next === 1 ? 1 : -1)! });
                }}
              />
              <SelectField
                label="Phạm vi"
                value={String(range)}
                options={RANGES[grade].map((r) => ({ value: String(r), label: `Trong ${r}` }))}
                onChange={(value) => patch({ range: Number(value) })}
              />
              <CheckGroup
                label="Các dạng"
                value={kinds}
                options={GRADE_KINDS[grade].map((kind) => ({ value: kind, label: KIND_LABEL[kind] }))}
                onChange={(next) => patch({ kinds: next })}
              />
              <NumberField
                label="Số bài mỗi phiếu"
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
          blocks={sheet.problems.map((p, i) => blockFor(p, i + 1, options.largeText, font))}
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
            answers: sheet.problems.map(answerOf),
          }))}
        />
      )}
    </ToolLayout>
  );
}
