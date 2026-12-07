import { FontFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { ColorField, NumberField, SelectField, TextAreaField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { Flower } from '@/core/art/HoaOng';
import { intIn, linesOf, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { FitLine } from '@/core/print/FitLine';
import { getPrintFont } from '@/core/print/fonts';
import { paginate } from '@/core/print/paper';
import { fitText, fontFactor } from '@/core/print/wrap';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  rewards: ['Em được chọn chỗ ngồi', 'Miễn một bài tập về nhà', 'Em làm lớp trưởng một ngày', 'Em được đọc truyện 10 phút', 'Một tràng pháo tay của cả lớp'].join('\n'),
  heading: 'PHIẾU KHEN',
  perPage: 10,
  pages: 1,
  color: '#d6336c',
};

export default function PhieuDoiQua({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const rewards = linesOf(options.rewards).slice(0, 40);
  const perPage = oneOf(options.perPage, [8, 10, 12] as const, 10);
  const pages = intIn(options.pages, 1, 20, 1);
  const color = /^#[0-9a-f]{6}$/i.test(options.color) ? options.color : DEFAULTS.color;
  const factor = fontFactor(getPrintFont(options.font));
  const height = 270 / (perPage / 2);
  const tickets = Array.from({ length: perPage * pages }, (_, i) => rewards[i % Math.max(1, rewards.length)] ?? '');

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      options={[
        {
          title: 'Nội dung vé',
          content: (
            <>
              <TextAreaField label="Phần thưởng (mỗi dòng một vé)" rows={7} value={options.rewards} onChange={(rewards) => patch({ rewards })} />
              <TextField label="Chữ đầu vé" value={options.heading} maxLength={30} onChange={(heading) => patch({ heading })} />
              <SelectField label="Số vé mỗi trang" value={String(perPage)} options={[8, 10, 12].map((n) => ({ value: String(n), label: `${n} vé` }))} onChange={(value) => patch({ perPage: Number(value) })} />
              <NumberField label="Số trang" value={pages} min={1} max={20} onChange={(value) => patch({ pages: value })} />
              <ColorField label="Màu vé" value={color} onChange={(value) => patch({ color: value })} />
            </>
          ),
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
      ]}
    >
      {paginate(tickets, perPage).map((page, index) => (
        <A4Page key={index}>
          <div className="grid grid-cols-2">
            {page.map((reward, i) => {
              const fit = fitText(reward, 76, height - 22, { max: 6.5, factor });
              return (
                <div key={i} data-item className="flex flex-col items-center justify-between border border-dashed border-black py-[2mm]" style={{ height: `${height}mm` }}>
                  <div className="flex items-center gap-[2mm]" style={{ color }}>
                    <svg width="7mm" height="7mm" viewBox="0 0 10 10">
                      <Flower x={5} y={5} size={9.5} color={color} />
                    </svg>
                    <FitLine text={options.heading} width={60} size={4.5} bold />
                  </div>
                  <div className="text-center font-bold" style={{ fontSize: `${fit.size}mm`, lineHeight: 1.25 }}>
                    {fit.lines.map((line, j) => (
                      <p key={j} className="whitespace-nowrap">{line}</p>
                    ))}
                  </div>
                  <p style={{ fontSize: '3.2mm' }}>Tên: ……………………</p>
                </div>
              );
            })}
          </div>
        </A4Page>
      ))}
    </ToolLayout>
  );
}
