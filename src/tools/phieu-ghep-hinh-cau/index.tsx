import { useMemo } from 'react';
import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { CheckboxField, SelectField, TextAreaField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { linesOf, oneOf } from '@/core/options';
import { AnswerPages } from '@/core/print/AnswerPages';
import { BlockPages, BODY_WIDTH_MM, type Block } from '@/core/print/BlockPages';
import { FitLine } from '@/core/print/FitLine';
import { getPrintFont, type PrintFont } from '@/core/print/fonts';
import { textWidthEm } from '@/core/print/textWidth';
import { emMm, fontFactor, textMetrics } from '@/core/print/wrap';
import { deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { MAX_SENTENCES, piecesOf, scramble, sentenceOf } from './pieces';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  sentences: [
    'Em yêu mái trường của em.',
    'Bầu trời hôm nay trong xanh.',
    'Mẹ nấu cơm rất ngon.',
    'Chú mèo nằm ngủ bên cửa sổ.',
    'Các bạn đang chơi ngoài sân.',
  ].join('\n'),
  size: 'vua' as 'vua' | 'lon',
  writeLine: true,
};

const CARD_PT = { vua: 18, lon: 26 };
const FALLBACK_TITLE = 'Cắt và ghép thành câu';
const GAP_MM = 3;

function blockFor(
  pieces: string[],
  number: number,
  size: 'vua' | 'lon',
  writeLine: boolean,
  large: boolean,
  font: PrintFont,
): Block {
  const { line, em, factor } = textMetrics(large, font);
  const cardEm = emMm(CARD_PT[size]);
  const cardHeight = cardEm * 2.4 * (font.leading ?? 1);
  const rows: { text: string; width: number }[][] = [[]];
  let used = 0;
  for (const text of pieces) {
    const width = Math.min(
      BODY_WIDTH_MM,
      Math.max(cardEm * 2.5, textWidthEm(text) * cardEm * fontFactor(font) * 1.1 + 8),
    );
    if (rows.at(-1)!.length && used + width > BODY_WIDTH_MM) {
      rows.push([]);
      used = 0;
    }
    rows.at(-1)!.push({ text, width });
    used += width + GAP_MM;
  }
  const writing = writeLine ? line * 2 : 0;
  return {
    height: line + rows.length * (cardHeight + GAP_MM) + writing + 5,
    node: (
      <>
        <p className="font-bold" style={{ height: `${line}mm` }}>
          Câu {number}
        </p>
        {rows.map((row, i) => (
          <div key={i} className="flex" style={{ gap: `${GAP_MM}mm`, marginBottom: `${GAP_MM}mm` }}>
            {row.map((card, j) => (
              <div
                key={j}
                className="flex shrink-0 items-center justify-center border border-dashed border-black"
                style={{ width: `${card.width}mm`, height: `${cardHeight}mm` }}
              >
                <FitLine text={card.text} width={card.width - 4} size={cardEm} factor={fontFactor(font)} />
              </div>
            ))}
          </div>
        ))}
        {writeLine && (
          <p className="flex items-end gap-[2mm]" style={{ height: `${writing}mm`, fontSize: `${em * factor}mm` }}>
            Viết lại câu:
            <span className="mb-[1.5mm] flex-1 border-b border-dotted border-black" />
          </p>
        )}
      </>
    ),
  };
}

export default function GhepHinhCau({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const size = oneOf(options.size, ['vua', 'lon'] as const, 'vua');

  const sentences = useMemo(
    () =>
      linesOf(options.sentences)
        .map(piecesOf)
        .filter((pieces) => pieces.length > 1)
        .slice(0, MAX_SENTENCES),
    [options.sentences],
  );
  const sheets = useMemo(
    () =>
      sheetNames(options).map((studentName, index) => ({
        studentName,
        cards: sentences.map((pieces, i) => scramble(pieces, deriveSeed(options.seed, index * MAX_SENTENCES + i))),
      })),
    [options.students, options.copies, options.seed, sentences],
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
          title: 'Câu cần ghép',
          content: (
            <>
              <TextAreaField
                label="Mỗi dòng một câu"
                rows={8}
                value={options.sentences}
                hint={`Tối đa ${MAX_SENTENCES} câu. Muốn cắt theo cụm từ thì ngăn bằng dấu /, ví dụ: Em yêu / mái trường / của em.`}
                onChange={(value) => patch({ sentences: value })}
              />
              <SelectField
                label="Cỡ thẻ"
                value={size}
                options={[
                  { value: 'vua', label: 'Vừa' },
                  { value: 'lon', label: 'Lớn' },
                ]}
                onChange={(value) => patch({ size: value })}
              />
              <CheckboxField label="Dòng viết lại câu" checked={options.writeLine} onChange={(writeLine) => patch({ writeLine })} />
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
          blocks={sheet.cards.map((cards, i) => blockFor(cards, i + 1, size, options.writeLine, options.largeText, font))}
          header={{ title, school: options.school, showNameLine: options.showNameLine }}
          studentName={sheet.studentName}
          large={options.largeText}
          font={font}
        />
      ))}
      {options.answerKey && sentences.length > 0 && (
        <AnswerPages
          title={title}
          seed={options.seed}
          columns={1}
          blocks={[{ label: 'Câu đúng', answers: sentences.map(sentenceOf) }]}
        />
      )}
    </ToolLayout>
  );
}
