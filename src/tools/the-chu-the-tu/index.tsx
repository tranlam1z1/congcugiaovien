import { CheckGroup } from '@/components/CheckGroup';
import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { CheckboxField, NumberField, SelectField, TextAreaField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { intIn, linesOf, oneOf, someOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { getPrintFont, PRINT_FONTS } from '@/core/print/fonts';
import { paginate } from '@/core/print/paper';
import { fitText, fontFactor } from '@/core/print/wrap';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';

const GROUPS = ['chu-cai', 'am', 'van', 'dau', 'tu'] as const;
type Group = (typeof GROUPS)[number];

const GROUP_LABEL: Record<Group, string> = {
  'chu-cai': 'Chữ cái (29 chữ)',
  am: 'Âm ghép (ch, ng, th…)',
  van: 'Vần',
  dau: 'Dấu thanh',
  tu: 'Tiếng, từ tự nhập',
};

const LETTERS = 'a ă â b c d đ e ê g h i k l m n o ô ơ p q r s t u ư v x y'.split(' ');
const SOUNDS = 'ch gh gi kh ng ngh nh ph qu th tr'.split(' ');
const RIMES =
  'ai ay ây ao au âu eo êu iu oi ôi ơi ui ưi ưu am ăm âm em êm im om ôm ơm um an ăn ân en ên in on ôn ơn un ang ăng âng ong ông ung ưng anh ênh inh ac ăc âc oc ôc uc ưc ach êch ich ap ăp âp ep êp ip op ôp ơp up at ăt ât et êt it ot ôt ơt ut ưt iên yên uôn ươn iêng uông ương iêm yêm uôm ươm oa oe uy uê'.split(
    ' ',
  );
const TONES = [
  { name: 'sắc', d: 'M42 62L66 34' },
  { name: 'huyền', d: 'M34 34L58 62' },
  { name: 'hỏi', d: 'M38 36C42 22 66 24 62 40C60 48 48 48 50 62' },
  { name: 'ngã', d: 'M28 54C36 30 46 38 50 46C54 54 64 62 72 38' },
  { name: 'nặng', d: 'M50 48L50.1 48' },
];

type Card = { kind: Group; text: string };

const SIZES = {
  nho: { columns: 4, rows: 6, label: 'Nhỏ (24 thẻ mỗi trang)' },
  vua: { columns: 3, rows: 4, label: 'Vừa (12 thẻ)' },
  lon: { columns: 2, rows: 3, label: 'Lớn (6 thẻ)' },
  'rat-lon': { columns: 1, rows: 2, label: 'Rất lớn (2 thẻ)' },
} as const;

const VOWEL = '#d32f2f';
const CONSONANT = '#1565c0';
const isVowel = (letter: string) => /^[aeiouy]/.test(letter.normalize('NFD').toLowerCase());

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  font: 'andika' as (typeof COMMON_DEFAULTS)['font'],
  groups: ['chu-cai'] as Group[],
  letterCase: 'thuong' as 'thuong' | 'hoa' | 'ca-hai',
  words: 'bé\nbà\ncá\nmẹ\nba\nlá\ncỏ\ngà',
  size: 'vua' as keyof typeof SIZES,
  colored: true,
  repeat: 1,
};

/** Tô màu từng chữ cái: vần và âm ghép có cả nguyên âm lẫn phụ âm. */
function Colored({ text, on }: { text: string; on: boolean }) {
  if (!on) return <>{text}</>;
  return (
    <>
      {[...text].map((letter, i) => (
        <span key={i} style={{ color: /\p{L}/u.test(letter) ? (isVowel(letter) ? VOWEL : CONSONANT) : undefined }}>
          {letter}
        </span>
      ))}
    </>
  );
}

export default function TheChu({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const groups = someOf(options.groups, GROUPS, ['chu-cai']);
  const letterCase = oneOf(options.letterCase, ['thuong', 'hoa', 'ca-hai'] as const, 'thuong');
  const sizeId = oneOf(options.size, Object.keys(SIZES) as (keyof typeof SIZES)[], 'vua');
  const size = SIZES[sizeId];
  const repeat = intIn(options.repeat, 1, 6, 1);
  const factor = fontFactor(getPrintFont(options.font));
  const upper = (s: string) => s.toLocaleUpperCase('vi');

  const sources: Record<Group, string[]> = {
    'chu-cai': LETTERS.map((l) => (letterCase === 'hoa' ? upper(l) : letterCase === 'ca-hai' ? `${upper(l)} ${l}` : l)),
    am: SOUNDS,
    van: RIMES,
    dau: TONES.map((t) => t.name),
    tu: linesOf(options.words).slice(0, 200).map((w) => w.slice(0, 30)),
  };
  const cards: Card[] = groups.flatMap((kind) =>
    sources[kind].flatMap((text) => Array.from({ length: repeat }, () => ({ kind, text }))),
  );
  // Chữ viết tay nét cao nên thu nhỏ.
  const tall = getPrintFont(options.font).leading ?? 1;
  const width = 185 / size.columns;
  const height = 270 / size.rows;

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      options={[
        {
          title: 'Bộ thẻ',
          content: (
            <>
              <CheckGroup label="Loại thẻ" value={groups} options={GROUPS.map((g) => ({ value: g, label: GROUP_LABEL[g] }))} onChange={(next) => patch({ groups: next })} />
              {groups.includes('chu-cai') && (
                <SelectField
                  label="Kiểu chữ cái"
                  value={letterCase}
                  options={[
                    { value: 'thuong', label: 'Chữ thường' },
                    { value: 'hoa', label: 'Chữ hoa' },
                    { value: 'ca-hai', label: 'Hoa và thường' },
                  ]}
                  onChange={(value) => patch({ letterCase: value })}
                />
              )}
              {groups.includes('tu') && (
                <TextAreaField label="Tiếng, từ (mỗi dòng một thẻ)" value={options.words} onChange={(words) => patch({ words })} />
              )}
            </>
          ),
        },
        {
          title: 'Cỡ và màu',
          content: (
            <>
              <SelectField label="Cỡ thẻ" value={sizeId} options={Object.entries(SIZES).map(([value, s]) => ({ value: value as keyof typeof SIZES, label: s.label }))} onChange={(value) => patch({ size: value })} />
              <CheckboxField label="Màu theo loại: nguyên âm đỏ, phụ âm xanh" checked={options.colored} onChange={(colored) => patch({ colored })} />
              <NumberField label="Số thẻ mỗi chữ" value={repeat} min={1} max={6} onChange={(v) => patch({ repeat: v })} />
              <SelectField label="Font chữ" value={options.font} options={PRINT_FONTS.map((f) => ({ value: f.id, label: f.label }))} onChange={(font) => patch({ font })} />
            </>
          ),
        },
      ]}
    >
      {paginate(cards, size.columns * size.rows).map((page, p) => (
        <A4Page key={p}>
          <div className="grid w-max border-t border-l border-dashed border-black" style={{ gridTemplateColumns: `repeat(${size.columns}, ${width}mm)` }}>
            {page.map((card, i) => {
              const leading = 1.5;
              const fitted = fitText(card.text, width - 6, height - 4, { max: (height * 0.55) / tall, min: 3, factor: factor * 1.08, leading });
              const tone = card.kind === 'dau' ? TONES.find((t) => t.name === card.text) : undefined;
              const art = Math.min(width, height) * 0.7;
              return (
                <div
                  data-item
                  data-card
                  key={i}
                  className="flex flex-col items-center justify-center overflow-hidden border-r border-b border-dashed border-black font-bold"
                  style={{ height: `${height}mm`, fontSize: tone ? `${height * 0.1}mm` : `${fitted.size}mm`, lineHeight: leading }}
                >
                  {tone ? (
                    <>
                      <svg width={`${art}mm`} height={`${art}mm`} viewBox="0 0 100 100">
                        <path d={tone.d} fill="none" stroke={options.colored ? VOWEL : '#000'} strokeWidth={tone.name === 'nặng' ? 18 : 9} strokeLinecap="round" />
                      </svg>
                      <p>dấu {tone.name}</p>
                    </>
                  ) : (
                    fitted.lines.map((line, j) => (
                      <p key={j} className="whitespace-nowrap">
                        <Colored text={line} on={options.colored && card.kind !== 'tu'} />
                      </p>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </A4Page>
      ))}
    </ToolLayout>
  );
}
