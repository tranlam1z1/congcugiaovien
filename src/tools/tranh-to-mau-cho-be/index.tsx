import { useMemo } from 'react';
import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { CheckboxField, SelectField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { PICTURES, THEMES, type Picture } from '@/core/art/pictures';
import { PictureSvg } from '@/core/art/PictureSvg';
import { toPicture } from '@/core/art/customPicture';
import { useBank } from '@/core/bank';
import { oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { BODY_WIDTH_MM, bodyHeights } from '@/core/print/BlockPages';
import { getPrintFont, PRINT_FONTS } from '@/core/print/fonts';
import { paginate } from '@/core/print/paper';
import { MAX_HEADING_LENGTH, SheetHeader } from '@/core/print/SheetHeader';
import { fitText, fontFactor } from '@/core/print/wrap';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  font: 'andika' as (typeof COMMON_DEFAULTS)['font'],
  pictures: ['con-ca', 'con-meo', 'o-to'] as string[],
  perPage: 1 as 1 | 2,
  showName: true,
  background: false,
};

export default function TranhToMau({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const perPage = oneOf(options.perPage, [1, 2] as const, 1);
  const chosen = Array.isArray(options.pictures) ? options.pictures : DEFAULTS.pictures;
  const custom = useBank('tranh');
  const pictures = useMemo(() => [...PICTURES, ...custom.map(toPicture)], [custom]);
  const themes = custom.length ? [...THEMES, { id: 'them', name: 'Tranh mới' }] : THEMES;
  const selected = pictures.filter((p) => chosen.includes(p.id));
  const toggle = (ids: string[], on: boolean) =>
    patch({
      pictures: on ? [...new Set([...chosen, ...ids])] : chosen.filter((id) => !ids.includes(id)),
    });

  const font = getPrintFont(options.font);
  const factor = fontFactor(font);
  const header = { title: options.title.trim(), school: options.school, showNameLine: options.showNameLine };
  const { first } = bodyHeights(header, false, font);
  const slot = (first - 2) / perPage;
  const nameH = options.showName ? Math.min(28, slot * 0.18) : 0;
  const size = Math.min(BODY_WIDTH_MM, slot - nameH - 4);

  const art = (picture: Picture) => {
    const name = picture.name.toLocaleLowerCase('vi');
    const fitted = fitText(name, BODY_WIDTH_MM, nameH, { max: nameH * 0.7, factor, leading: 1.3 });
    return (
      <section data-item data-art key={picture.id} className="flex flex-col items-center" style={{ height: `${slot}mm` }}>
        <PictureSvg picture={picture} width={size} background={options.background} stroke={0.8} />
        {options.showName && (
          <p className="font-bold whitespace-nowrap" style={{ fontSize: `${fitted.size}mm`, lineHeight: 1.3 }}>
            {name}
          </p>
        )}
      </section>
    );
  };

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      editor={
        !selected.length && (
          <p role="alert" className="rounded-lg border-2 border-accent bg-surface p-3">
            Chọn ít nhất một tranh ở mục “Chọn tranh”.
          </p>
        )
      }
      options={[
        {
          title: 'Chọn tranh',
          content: (
            <>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn" onClick={() => toggle(pictures.map((p) => p.id), true)}>
                  Chọn tất cả
                </button>
                <button type="button" className="btn" onClick={() => patch({ pictures: [] })}>
                  Bỏ chọn
                </button>
              </div>
              {themes.map((theme) => (
                <fieldset key={theme.id}>
                  <legend className="font-semibold">{theme.name}</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {pictures.filter((p) => p.theme === theme.id).map((picture) => (
                      <button
                        key={picture.id}
                        type="button"
                        aria-pressed={chosen.includes(picture.id)}
                        className="toggle flex flex-col items-center gap-1 p-1 text-sm leading-tight"
                        onClick={() => toggle([picture.id], !chosen.includes(picture.id))}
                      >
                        <span aria-hidden className="rounded bg-white p-0.5">
                          <PictureSvg picture={picture} width={16} background={false} stroke={1.5} />
                        </span>
                        {picture.name}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
            </>
          ),
        },
        {
          title: 'Bố cục',
          content: (
            <>
              <SelectField
                label="Số tranh mỗi trang"
                value={String(perPage)}
                options={[
                  { value: '1', label: '1 tranh' },
                  { value: '2', label: '2 tranh' },
                ]}
                onChange={(value) => patch({ perPage: Number(value) as 1 | 2 })}
              />
              <CheckboxField label="Chữ tên tranh để tập đọc" checked={options.showName} onChange={(showName) => patch({ showName })} />
              <CheckboxField label="Vẽ cả nền (trời, mặt đất)" checked={options.background} onChange={(background) => patch({ background })} />
            </>
          ),
        },
        {
          title: 'Đầu phiếu và chữ',
          content: (
            <>
              <TextField label="Tiêu đề phiếu" value={options.title} maxLength={MAX_HEADING_LENGTH} onChange={(title) => patch({ title })} />
              <TextField label="Trường, lớp" value={options.school} maxLength={MAX_HEADING_LENGTH} onChange={(school) => patch({ school })} />
              <CheckboxField label='Dòng "Họ và tên / Lớp"' checked={options.showNameLine} onChange={(showNameLine) => patch({ showNameLine })} />
              <SelectField label="Font chữ" value={options.font} options={PRINT_FONTS.map((f) => ({ value: f.id, label: f.label }))} onChange={(font) => patch({ font })} />
            </>
          ),
        },
      ]}
    >
      {paginate(selected, perPage).map((page, index) => (
        <A4Page key={index}>
          <SheetHeader {...header} />
          {page.map(art)}
        </A4Page>
      ))}
    </ToolLayout>
  );
}
