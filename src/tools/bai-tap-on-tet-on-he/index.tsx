import { useMemo } from 'react';
import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { CheckboxField, NumberField, SelectField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { intIn, oneOf } from '@/core/options';
import { AnswerPages } from '@/core/print/AnswerPages';
import { BlockPages, bodyHeights, packBlocks } from '@/core/print/BlockPages';
import { getPrintFont } from '@/core/print/fonts';
import { deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { makeDay, type Grade, type Season } from './days';
import { CoverPage, dayBlocks, TrackerPage } from './Pages';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  showNameLine: false,
  season: 'he' as Season,
  grade: 1,
  days: 30,
  cover: true,
};

const MAX_DAYS = 40;

export default function OnTetOnHe({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const season = oneOf(options.season, ['he', 'tet'] as const, 'he');
  const grade = oneOf(options.grade, [1, 2, 3, 4, 5] as const, 1) as Grade;
  const days = intIn(options.days, 1, MAX_DAYS, 30);
  const font = getPrintFont(options.font);
  const fallbackTitle = season === 'he' ? 'Ôn tập hè' : 'Ôn tập Tết';
  const title = options.title.trim() || fallbackTitle;

  const sheets = useMemo(
    () =>
      sheetNames(options).map((studentName, index) => ({
        studentName,
        pages: Array.from({ length: days }, (_, i) => {
          const header = { title: `${title} – Ngày ${i + 1}`, school: options.school, showNameLine: options.showNameLine };
          const { first, rest } = bodyHeights(header, options.largeText, font);
          const day = makeDay(grade, season, i + 1, deriveSeed(options.seed, index * MAX_DAYS + i));
          // Mỗi ngày gọn trong một trang: bớt nội dung đến khi vừa.
          let trim = 0;
          let content = dayBlocks(day, options.largeText, font, trim);
          while (trim < 4 && packBlocks(content.blocks, first, rest).length > 1) {
            content = dayBlocks(day, options.largeText, font, ++trim);
          }
          return { header, ...content };
        }),
      })),
    [options.students, options.copies, options.seed, options.school, options.showNameLine, options.largeText, font, title, season, grade, days],
  );

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      seed={{ value: options.seed, onChange: (seed) => patch({ seed }) }}
      answerKey={{ checked: options.answerKey, onChange: (answerKey) => patch({ answerKey }) }}
      options={[
        {
          title: 'Đợt ôn',
          content: (
            <>
              <SelectField
                label="Dịp"
                value={season}
                options={[
                  { value: 'he', label: 'Nghỉ hè' },
                  { value: 'tet', label: 'Nghỉ Tết' },
                ]}
                onChange={(value) => patch({ season: value, days: value === 'tet' ? 7 : 30 })}
              />
              <SelectField
                label="Lớp"
                value={String(grade)}
                options={[1, 2, 3, 4, 5].map((g) => ({ value: String(g), label: `Lớp ${g}` }))}
                onChange={(value) => patch({ grade: Number(value) })}
              />
              <NumberField label="Số ngày" value={days} min={1} max={MAX_DAYS} onChange={(value) => patch({ days: value })} />
              <CheckboxField label="Trang bìa và bảng theo dõi" checked={options.cover} onChange={(cover) => patch({ cover })} />
            </>
          ),
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
        { title: 'Đầu phiếu', content: <HeaderFields value={options} onChange={patch} defaultTitle={fallbackTitle} /> },
        { title: 'Số quyển và học sinh', content: <SheetCountFields value={options} onChange={patch} /> },
      ]}
    >
      {sheets.map((sheet, index) => (
        <div key={index} className="contents">
          {options.cover && (
            <>
              <CoverPage title={title} school={options.school} studentName={sheet.studentName} grade={grade} />
              <TrackerPage days={days} />
            </>
          )}
          {sheet.pages.map((page, i) => (
            <BlockPages key={i} blocks={page.blocks} header={page.header} studentName={sheet.studentName} large={options.largeText} font={font} />
          ))}
        </div>
      ))}
      {options.answerKey && (
        <AnswerPages
          title={title}
          seed={options.seed}
          columns={1}
          blocks={sheets.flatMap((sheet, index) =>
            sheet.pages.map((page, i) => ({ label: `Quyển ${index + 1} · Ngày ${i + 1}`, answers: page.answers })),
          )}
        />
      )}
    </ToolLayout>
  );
}
