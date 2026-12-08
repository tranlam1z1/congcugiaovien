import { NumberField, SelectField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { FitLine } from '@/core/print/FitLine';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { bounds, makeNet, SOLIDS, type Point, type Solid } from './nets';

const DEFAULTS = { solid: 'lap-phuong' as Solid, a: 4, b: 3, c: 6, title: '' };

/** Tên các kích thước (cm) của từng khối: [a, b, c]; rỗng là không dùng. */
const INFO: Record<Solid, { label: string; fields: [string, string, string] }> = {
  'lap-phuong': { label: 'Hình lập phương', fields: ['Cạnh', '', ''] },
  hop: { label: 'Hình hộp chữ nhật', fields: ['Chiều dài', 'Chiều rộng', 'Chiều cao'] },
  tru: { label: 'Hình trụ', fields: ['Bán kính đáy', '', 'Chiều cao'] },
  non: { label: 'Hình nón', fields: ['Bán kính đáy', '', 'Đường sinh'] },
  'lang-tru': { label: 'Lăng trụ tam giác', fields: ['Cạnh đáy', '', 'Chiều dài'] },
  chop: { label: 'Chóp tứ giác đều', fields: ['Cạnh đáy', '', 'Đường cao mặt bên'] },
};

/** Kích thước làm tròn đến 0,5 cm. */
const half = (value: unknown, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(1, Math.round(value * 2) / 2)) : fallback;

const line = (points: Point[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');
/** Vùng vẽ (mm) của trang dọc và ngang, đã chừa tiêu đề. */
const AREA = { portrait: { width: 188, height: 262 }, landscape: { width: 275, height: 175 } };

export default function HinhKhaiTrien({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const solid = oneOf(options.solid, SOLIDS, 'lap-phuong');
  const sizes = [half(options.a, 15, 4), half(options.b, 15, 3), half(options.c, 20, 6)] as const;
  const net = makeNet(solid, sizes[0] * 10, sizes[1] * 10, sizes[2] * 10);
  const box = bounds(net);
  const fits = (area: { width: number; height: number }) => box.width <= area.width && box.height <= area.height;
  const orientation = fits(AREA.portrait) || !fits(AREA.landscape) ? 'portrait' : 'landscape';
  const title = options.title.trim() || INFO[solid].label;

  return (
    <ToolLayout
      tool={tool}
      orientation={orientation}
      onReset={reset}
      options={[
        {
          title: 'Khối hình',
          content: (
            <>
              <SelectField label="Loại khối" value={solid} options={SOLIDS.map((s) => ({ value: s, label: INFO[s].label }))} onChange={(value) => patch({ solid: value })} />
              {(['a', 'b', 'c'] as const).map(
                (key, i) =>
                  INFO[solid].fields[i] && (
                    <NumberField key={key} label={`${INFO[solid].fields[i]} (cm)`} value={sizes[i]!} min={1} max={i === 2 ? 20 : 15} step={0.5} onChange={(value) => patch({ [key]: value })} />
                  ),
              )}
              <TextField label="Tiêu đề" value={options.title} maxLength={60} placeholder={INFO[solid].label} onChange={(value) => patch({ title: value })} />
            </>
          ),
        },
      ]}
    >
      <A4Page margin={10}>
        <div style={{ height: '10mm' }}>
          <FitLine text={title} width={180} size={5} bold className="text-center" />
        </div>
        {fits(AREA[orientation]) ? (
          <svg
            className="mx-auto block"
            width={`${box.width + 1}mm`}
            height={`${box.height + 1}mm`}
            viewBox={`${box.x - 0.5} ${box.y - 0.5} ${box.width + 1} ${box.height + 1}`}
          >
            {net.cut.map((points, i) => (
              <path key={i} d={line(points)} fill="none" stroke="#000" strokeWidth={0.4} />
            ))}
            {net.circles.map((c, i) => (
              <circle key={i} cx={c.x} cy={c.y} r={c.r} fill="none" stroke="#000" strokeWidth={0.4} />
            ))}
            {net.fold.map((points, i) => (
              <path key={i} d={line(points)} fill="none" stroke="#000" strokeWidth={0.3} strokeDasharray="2 1.5" />
            ))}
          </svg>
        ) : (
          <p className="text-center" style={{ fontSize: '5mm' }}>
            Hình không vừa tờ A4. Hãy giảm kích thước.
          </p>
        )}
      </A4Page>
    </ToolLayout>
  );
}
