import { CheckboxField, NumberField, SelectField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { ClefSign, StaffLines } from '@/core/art/music';
import { intIn, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';

const DEFAULTS = { staves: 10, gap: 2, clef: 'sol' as 'sol' | 'fa' | 'kep' | 'khong', pages: 1, nameBox: true, title: '' };
const WIDTH = 186;
const HEIGHT = 258;

export default function KhuongNhac({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const staves = intIn(options.staves, 6, 12, 10);
  const spacing = intIn(options.gap, 1, 3, 2);
  const clef = oneOf(options.clef, ['sol', 'fa', 'kep', 'khong'] as const, 'sol');
  const pages = intIn(options.pages, 1, 20, 1);
  // Khuông kép đi theo cặp.
  const count = clef === 'kep' ? staves - (staves % 2) : staves;
  const step = HEIGHT / count;
  const gap = Math.min(1.5 + spacing * 0.5, step / 7);

  return (
    <ToolLayout
      tool={tool}
      onReset={reset}
      options={[
        {
          title: 'Khuông nhạc',
          content: (
            <>
              <NumberField label="Số khuông mỗi trang" value={staves} min={6} max={12} onChange={(value) => patch({ staves: value })} />
              <SelectField
                label="Khoảng cách dòng"
                value={String(spacing)}
                options={[{ value: '1', label: 'Hẹp' }, { value: '2', label: 'Vừa' }, { value: '3', label: 'Rộng' }]}
                onChange={(value) => patch({ gap: Number(value) })}
              />
              <SelectField
                label="Khóa in sẵn"
                value={clef}
                options={[
                  { value: 'sol', label: 'Khóa Sol' },
                  { value: 'fa', label: 'Khóa Fa' },
                  { value: 'kep', label: 'Khuông kép (Sol và Fa)' },
                  { value: 'khong', label: 'Không in khóa' },
                ]}
                onChange={(value) => patch({ clef: value })}
              />
              <NumberField label="Số trang" value={pages} min={1} max={20} onChange={(value) => patch({ pages: value })} />
            </>
          ),
        },
        {
          title: 'Tên bài',
          content: (
            <>
              <CheckboxField label="Có ô tên bài" checked={options.nameBox} onChange={(nameBox) => patch({ nameBox })} />
              <TextField label="Tên bài in sẵn" value={options.title} maxLength={60} onChange={(title) => patch({ title })} />
            </>
          ),
        },
      ]}
    >
      {Array.from({ length: pages }, (_, page) => (
        <A4Page key={page}>
          <div className="flex items-center justify-center" style={{ height: '11mm' }}>
            {options.nameBox && (
              <p className="font-bold" style={{ fontSize: '4.5mm' }}>
                {options.title.trim() || 'Tên bài: ……………………………………'}
              </p>
            )}
          </div>
          <svg width={`${WIDTH}mm`} height={`${HEIGHT}mm`} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
            {Array.from({ length: count }, (_, i) => {
              const y = i * step + (step - 4 * gap) / 2;
              const sign = clef === 'kep' ? (i % 2 ? 'fa' : 'sol') : clef;
              return (
                <g key={i}>
                  <StaffLines x={0} y={y} width={WIDTH} gap={gap} />
                  {sign !== 'khong' && <ClefSign clef={sign} x={2} y={y} gap={gap} />}
                  {clef === 'kep' && i % 2 === 0 && <line x1={0.3} x2={0.3} y1={y} y2={y + step + 4 * gap} stroke="#000" strokeWidth={0.6} />}
                </g>
              );
            })}
          </svg>
        </A4Page>
      ))}
    </ToolLayout>
  );
}
