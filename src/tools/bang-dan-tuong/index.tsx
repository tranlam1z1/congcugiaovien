import { FontFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { ColorField, SelectField, TextAreaField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { linesOf, oneOf } from '@/core/options';
import { getPrintFont } from '@/core/print/fonts';
import { POSTER_LABEL, POSTER_SIZES, PosterPages, posterOrientation, type PosterSize } from '@/core/print/Poster';
import { fontFactor } from '@/core/print/wrap';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { KINDS, posterItems, type Kind } from './posters';

const INFO: Record<Kind, { label: string; title: string }> = {
  'noi-quy': { label: 'Nội quy lớp', title: 'NỘI QUY LỚP HỌC' },
  'chu-cai': { label: 'Bảng chữ cái', title: 'BẢNG CHỮ CÁI' },
  'cuu-chuong': { label: 'Bảng nhân', title: 'BẢNG NHÂN 2 – 9' },
  'khau-hieu': { label: 'Khẩu hiệu', title: 'KHẨU HIỆU' },
};

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  kind: 'noi-quy' as Kind,
  size: 'a4' as PosterSize,
  color: '#c2255c',
  rules: 'Đi học đúng giờ\nGiữ trật tự trong lớp\nLàm bài đầy đủ\nLễ phép với thầy cô\nGiúp đỡ bạn bè\nGiữ vệ sinh chung',
  slogan: 'Mỗi ngày đến trường là một ngày vui',
};

export default function BangDanTuong({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const kind = oneOf(options.kind, KINDS, 'noi-quy');
  const size = oneOf(options.size, POSTER_SIZES, 'a4');
  const color = /^#[0-9a-f]{6}$/i.test(options.color) ? options.color : DEFAULTS.color;
  const title = options.title.trim() || INFO[kind].title;
  const lines = linesOf(kind === 'khau-hieu' ? options.slogan.slice(0, 200) : options.rules);
  const items = posterItems(kind, title, lines, color, fontFactor(getPrintFont(options.font)));

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      orientation={posterOrientation(size)}
      onReset={reset}
      options={[
        {
          title: 'Poster',
          content: (
            <>
              <SelectField label="Loại bảng" value={kind} options={KINDS.map((k) => ({ value: k, label: INFO[k].label }))} onChange={(value) => patch({ kind: value })} />
              <SelectField label="Khổ ghép" value={size} options={POSTER_SIZES.map((s) => ({ value: s, label: POSTER_LABEL[s] }))} onChange={(value) => patch({ size: value })} />
              {kind !== 'khau-hieu' && <TextField label="Tiêu đề" value={options.title} placeholder={INFO[kind].title} maxLength={60} onChange={(value) => patch({ title: value })} />}
              {kind === 'noi-quy' && <TextAreaField label="Nội quy (tối đa 10 dòng)" value={options.rules} onChange={(rules) => patch({ rules })} />}
              {kind === 'khau-hieu' && <TextAreaField label="Khẩu hiệu" rows={3} value={options.slogan} onChange={(slogan) => patch({ slogan })} />}
              <ColorField label="Màu chữ" value={color} onChange={(value) => patch({ color: value })} />
            </>
          ),
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
      ]}
    >
      <PosterPages items={items} size={size} />
    </ToolLayout>
  );
}
