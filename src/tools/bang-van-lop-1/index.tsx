import { CheckGroup } from '@/components/CheckGroup';
import { FontFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { ColorField, SelectField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { oneOf, someOf } from '@/core/options';
import { getPrintFont } from '@/core/print/fonts';
import { POSTER_LABEL, POSTER_SIZES, PosterPages, posterOrientation, type PosterItem, type PosterSize } from '@/core/print/Poster';
import { fontFactor } from '@/core/print/wrap';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';

const GROUPS = {
  am: { label: 'Âm đầu', items: 'b c ch d đ g gh gi h k kh l m n ng ngh nh p ph qu r s t th tr v x' },
  'van-don': { label: 'Vần kết thúc bằng nguyên âm', items: 'ai ay ây ao au âu eo êu iu ia ua ưa oi ôi ơi ui ưi ưu' },
  'van-mn': { label: 'Vần kết thúc m, n, ng, nh', items: 'am ăm âm em êm im om ôm ơm um an ăn ân en ên in on ôn ơn un ang ăng âng ong ông ung ưng anh ênh inh' },
  'van-tp': { label: 'Vần kết thúc c, ch, p, t', items: 'ac ăc âc oc ôc uc ưc ach êch ich ap ăp âp ep êp ip op ôp ơp up at ăt ât et êt it ot ôt ơt ut ưt' },
  'van-dem': { label: 'Vần có âm đệm, âm đôi', items: 'oa oe uê uy oai oay oan oăn oang iêu yêu uôi ươi iên yên uôn ươn iêng uông ương iêt uôt ươt iêc uôc ươc' },
};
type Group = keyof typeof GROUPS;
const IDS = Object.keys(GROUPS) as Group[];

const DEFAULTS = { ...COMMON_DEFAULTS, groups: ['am', 'van-don'] as Group[], size: 'a4' as PosterSize, color: '#c2255c', letter: 'vua' as 'vua' | 'lon' };
const FALLBACK_TITLE = 'BẢNG ÂM VẦN';

/** Chia các nhóm thành nhiều bảng khi một khung không đủ chỗ. */
function layout(groups: Group[], large: boolean, color: string, title: string, factor: number) {
  const columns = large ? 4 : 6;
  const row = large ? 22 : 16;
  const size = (large ? 14 : 10) / factor;
  const sheets: PosterItem[][] = [];
  let y = Infinity;
  const newSheet = () => {
    sheets.push([{ text: title, x: 105, y: 20, size: Math.min(14, 190 / (title.length * 0.75 * factor)), color }]);
    y = 38;
  };
  for (const id of groups) {
    const items = GROUPS[id].items.split(' ');
    if (y + 12 + row > 285) newSheet();
    sheets.at(-1)!.push({ text: GROUPS[id].label, x: 105, y: y + 3, size: 6, color: '#1c4e80' });
    y += 12;
    for (let i = 0; i < items.length; i += columns) {
      if (y + row > 290) newSheet();
      items.slice(i, i + columns).forEach((text, j) => {
        sheets.at(-1)!.push({ text, x: (210 / columns) * (j + 0.5), y: y + row / 2 - 3, size });
      });
      y += row;
    }
    y += 3;
  }
  return sheets;
}

export default function BangVan({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const groups = someOf(options.groups, IDS, DEFAULTS.groups);
  const size = oneOf(options.size, POSTER_SIZES, 'a4');
  const letter = oneOf(options.letter, ['vua', 'lon'] as const, 'vua');
  const color = /^#[0-9a-f]{6}$/i.test(options.color) ? options.color : DEFAULTS.color;
  const sheets = layout(groups, letter === 'lon', color, options.title.trim() || FALLBACK_TITLE, fontFactor(getPrintFont(options.font)));

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      orientation={posterOrientation(size)}
      onReset={reset}
      options={[
        {
          title: 'Bảng vần',
          content: (
            <>
              <CheckGroup label="Nhóm" value={groups} options={IDS.map((id) => ({ value: id, label: GROUPS[id].label }))} onChange={(next) => patch({ groups: next })} />
              <SelectField label="Cỡ chữ" value={letter} options={[{ value: 'vua', label: 'Vừa' }, { value: 'lon', label: 'Lớn' }]} onChange={(value) => patch({ letter: value })} />
              <SelectField label="Khổ ghép" value={size} options={POSTER_SIZES.map((s) => ({ value: s, label: POSTER_LABEL[s] }))} onChange={(value) => patch({ size: value })} />
              <ColorField label="Màu tiêu đề" value={color} onChange={(value) => patch({ color: value })} />
              <TextField label="Tiêu đề" value={options.title} placeholder={FALLBACK_TITLE} maxLength={40} onChange={(value) => patch({ title: value })} />
            </>
          ),
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
      ]}
    >
      {sheets.map((items, i) => (
        <PosterPages key={i} items={items} size={size} />
      ))}
    </ToolLayout>
  );
}
