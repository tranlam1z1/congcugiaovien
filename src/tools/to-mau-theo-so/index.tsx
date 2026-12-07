import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { NumberField, SelectField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { COLORS, getPicture, PICTURES } from '@/core/art/pictures';
import { PictureSvg } from '@/core/art/PictureSvg';
import { intIn, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { ANSWER_GRID_MM, AnswerGrids } from '@/core/print/AnswerGrids';
import { BODY_WIDTH_MM, bodyHeights } from '@/core/print/BlockPages';
import { FitLine } from '@/core/print/FitLine';
import { getPrintFont } from '@/core/print/fonts';
import { SheetHeader } from '@/core/print/SheetHeader';
import { textMetrics } from '@/core/print/wrap';
import { deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { numberPicture } from './palette';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  picture: 'con-ca',
  colors: 6,
};

export default function ToMauTheoSo({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const picture = oneOf(options.picture, [...PICTURES.map((p) => p.id), 'moi-trang'], 'con-ca');
  const colors = intIn(options.colors, 4, 8, 6);
  const font = getPrintFont(options.font);
  const fallbackTitle = 'Tô màu theo số';
  const header = { title: options.title.trim() || fallbackTitle, school: options.school, showNameLine: options.showNameLine };

  // Tranh đầu tiên khi in mỗi trang một hình, đổi theo mã đề.
  const start = Math.abs(Math.floor(options.seed)) % PICTURES.length;
  const sheets = sheetNames(options).map((studentName, index) => {
    const art = picture === 'moi-trang' ? PICTURES[(start + index) % PICTURES.length]! : getPicture(picture);
    return { studentName, art, ...numberPicture(art, colors, deriveSeed(options.seed, index)) };
  });

  const { line } = textMetrics(options.largeText, font);
  const { first } = bodyHeights(header, options.largeText, font);
  const legend = line * 4 + 4;
  const size = Math.min(BODY_WIDTH_MM, first - legend - line - 4);

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      seed={{ value: options.seed, onChange: (seed) => patch({ seed }) }}
      answerKey={{ checked: options.answerKey, onChange: (answerKey) => patch({ answerKey }) }}
      options={[
        {
          title: 'Tranh và màu',
          content: (
            <>
              <SelectField
                label="Tranh"
                value={picture}
                options={[
                  { value: 'moi-trang', label: 'Mỗi trang một tranh khác' },
                  ...PICTURES.map((p) => ({ value: p.id, label: p.name })),
                ]}
                onChange={(value) => patch({ picture: value })}
              />
              <NumberField label="Số màu" value={colors} min={4} max={8} onChange={(v) => patch({ colors: v })} />
            </>
          ),
        },
        { title: 'Số phiếu và học sinh', content: <SheetCountFields value={options} onChange={patch} /> },
        { title: 'Đầu phiếu', content: <HeaderFields value={options} onChange={patch} defaultTitle={fallbackTitle} /> },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
      ]}
    >
      {sheets.map((sheet, index) => (
        <A4Page key={index} large={options.largeText}>
          <SheetHeader {...header} studentName={sheet.studentName} />
          <p className="font-bold">Tô màu mỗi vùng theo số:</p>
          <div data-item className="flex justify-center">
            <PictureSvg picture={sheet.art} width={size} label={(_, i) => sheet.numbers[i]} />
          </div>
          <ul data-item data-legend className="mt-[3mm] grid grid-cols-4 gap-y-[2mm]">
            {sheet.palette.map((color, i) => (
              <li key={color} className="flex items-center gap-[1.5mm] whitespace-nowrap">
                <b>{i + 1}</b>
                <span className="size-[6mm] shrink-0 border border-black" style={{ background: COLORS[color].hex }} />
                <FitLine text={COLORS[color].name} width={32} size={textMetrics(options.largeText, font).em * 0.85} factor={textMetrics(options.largeText, font).factor} />
              </li>
            ))}
          </ul>
        </A4Page>
      ))}
      {options.answerKey && (
        <AnswerGrids
          title={header.title}
          seed={options.seed}
          blocks={sheets.map((sheet, index) => ({
            label: `Phiếu ${index + 1} · ${sheet.art.name}`,
            content: (
              <div className="flex justify-center">
                <PictureSvg
                  picture={sheet.art}
                  width={Math.min(ANSWER_GRID_MM.width, ANSWER_GRID_MM.height)}
                  fill={(_, i) => (sheet.numbers[i] ? COLORS[sheet.palette[sheet.numbers[i]! - 1]!].hex : '#fff')}
                />
              </div>
            ),
          }))}
        />
      )}
    </ToolLayout>
  );
}
