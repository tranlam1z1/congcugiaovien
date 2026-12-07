import { CheckGroup } from '@/components/CheckGroup';
import { FontFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { CheckboxField, ColorField, NumberField, SelectField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { Bee, Flower } from '@/core/art/HoaOng';
import { intIn, oneOf, someOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { paginate } from '@/core/print/paper';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';

const TYPES = ['dung-sai', 'abcd', 'hoa-ong'] as const;
type Type = (typeof TYPES)[number];

const CARDS: Record<Type, { label: string; cards: string[] }> = {
  'dung-sai': { label: 'Đúng / Sai', cards: ['Đ', 'S'] },
  abcd: { label: 'A B C D', cards: ['A', 'B', 'C', 'D'] },
  'hoa-ong': { label: 'Hoa và Ong', cards: ['hoa', 'ong'] },
};

const SIZES = {
  lon: { label: 'Lớn (2 thẻ/trang)', columns: 1, rows: 2, width: 150, height: 128 },
  vua: { label: 'Vừa (4 thẻ/trang)', columns: 2, rows: 2, width: 90, height: 128 },
  nho: { label: 'Nhỏ (8 thẻ/trang)', columns: 2, rows: 4, width: 90, height: 66 },
};
type Size = keyof typeof SIZES;

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  types: ['dung-sai', 'abcd'] as Type[],
  size: 'vua' as Size,
  sets: 1,
  color: '#d6336c',
  numbered: false,
};

function Card({ face, width, height, color, number }: { face: string; width: number; height: number; color: string; number?: number }) {
  const side = Math.min(width, height);
  const picture = face === 'hoa' || face === 'ong';
  const caption = { Đ: 'Đúng', S: 'Sai', hoa: 'Hoa', ong: 'Ong' }[face];
  return (
    <div
      data-item
      className="relative flex flex-col items-center justify-center border border-dashed border-black"
      style={{ width: `${width}mm`, height: `${height}mm` }}
    >
      {number !== undefined && <span className="absolute top-[2mm] left-[3mm] text-[11pt]">{number}</span>}
      {picture ? (
        <svg width={`${side * 0.7}mm`} height={`${side * 0.7}mm`} viewBox="0 0 100 100">
          {face === 'hoa' ? <Flower x={50} y={50} size={96} color={color} /> : <Bee x={50} y={50} size={96} />}
        </svg>
      ) : (
        <p className="font-bold" style={{ color, fontSize: `${side * 0.55}mm`, lineHeight: 1.25 }}>
          {face}
        </p>
      )}
      {caption && (
        <p className="font-bold" style={{ color, fontSize: `${side * 0.09}mm`, lineHeight: 1.4 }}>
          {caption}
        </p>
      )}
    </div>
  );
}

export default function TheTroChoi({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const types = someOf(options.types, TYPES, DEFAULTS.types);
  const size = oneOf(options.size, Object.keys(SIZES) as Size[], 'vua');
  const sets = intIn(options.sets, 1, 45, 1);
  const color = /^#[0-9a-f]{6}$/i.test(options.color) ? options.color : DEFAULTS.color;
  const { columns, rows, width, height } = SIZES[size];

  const cards = Array.from({ length: sets }, (_, set) =>
    types.flatMap((type) => CARDS[type].cards.map((face) => ({ face, set: set + 1 }))),
  ).flat();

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
              <CheckGroup
                label="Loại thẻ"
                value={types}
                options={TYPES.map((type) => ({ value: type, label: CARDS[type].label }))}
                onChange={(next) => patch({ types: next })}
              />
              <NumberField label="Số bộ" value={sets} min={1} max={45} onChange={(value) => patch({ sets: value })} />
              <SelectField
                label="Cỡ thẻ"
                value={size}
                options={(Object.keys(SIZES) as Size[]).map((id) => ({ value: id, label: SIZES[id].label }))}
                onChange={(value) => patch({ size: value })}
              />
              <ColorField label="Màu thẻ" value={color} onChange={(value) => patch({ color: value })} />
              <CheckboxField label="Đánh số bộ ở góc thẻ" checked={options.numbered} onChange={(numbered) => patch({ numbered })} />
            </>
          ),
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
      ]}
    >
      {paginate(cards, columns * rows).map((page, index) => (
        <A4Page key={index}>
          <div className="grid justify-center" style={{ gridTemplateColumns: `repeat(${columns}, ${width}mm)` }}>
            {page.map((card, i) => (
              <Card key={i} face={card.face} width={width} height={height} color={color} number={options.numbered ? card.set : undefined} />
            ))}
          </div>
        </A4Page>
      ))}
    </ToolLayout>
  );
}
