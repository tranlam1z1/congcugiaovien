import { ClassListPanel } from '@/components/ClassListPanel';
import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { activeClass, parseStudents } from '@/core/classes/model';
import { useClassStore } from '@/core/classes/useClassStore';
import { linesOf, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { FitLine } from '@/core/print/FitLine';
import { getPrintFont, PRINT_FONTS } from '@/core/print/fonts';
import { A4, DEFAULT_MARGIN_MM, paginate } from '@/core/print/paper';
import { MAX_HEADING_LENGTH } from '@/core/print/SheetHeader';
import { fitText, fontFactor } from '@/core/print/wrap';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { Stage } from './Stage';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  source: 'nhap' as 'nhap' | 'lop',
  teams: 'Tổ 1\nTổ 2\nTổ 3\nTổ 4',
  columns: 'Tuần 1, Tuần 2, Tuần 3, Tuần 4, Tuần 5',
  showStars: false,
  landscape: true,
  stars: {} as Record<string, number>,
};

const MAX_COLUMNS = 12;

export default function BangThiDua({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const classes = useClassStore();
  const source = oneOf(options.source, ['nhap', 'lop'] as const, 'nhap');
  const names = [
    ...new Set(
      source === 'lop'
        ? parseStudents(activeClass(classes.store).text).map((s) => s.name)
        : linesOf(options.teams).slice(0, 60),
    ),
  ];
  const columns = String(options.columns).split(',').map((c) => c.trim()).filter(Boolean).slice(0, MAX_COLUMNS);
  const stars = options.stars ?? {};
  const fallbackTitle = 'BẢNG THI ĐUA';
  const title = options.title.trim() || fallbackTitle;
  const factor = fontFactor(getPrintFont(options.font));

  const orientation = options.landscape ? 'landscape' : 'portrait';
  const width = A4[orientation].width - 2 * DEFAULT_MARGIN_MM - 1;
  const height = A4[orientation].height - 2 * DEFAULT_MARGIN_MM - 40;
  // Ít đội thì hàng cao cho dán tường; nhiều thì tối thiểu 9 mm.
  const rows = names.length ? names : ['', '', '', ''];
  const headH = 12;
  const rowH = Math.min(30, Math.max(9, (height - headH) / rows.length));
  const perPage = Math.max(1, Math.floor((height - headH) / rowH + 0.001));
  const heads = [...columns, ...(options.showStars ? ['Số sao'] : [])];
  const nameW = Math.min(70, width * 0.3);
  const cellW = (width - nameW) / Math.max(1, heads.length);

  const cell = (text: string, w: number, h: number, key: number | string, max = 8, bold = true) => {
    const fitted = fitText(text, w - 2, h - 1, { max, min: 1.8, factor, bold });
    return (
      <div
        key={key}
        className="flex shrink-0 flex-col items-center justify-center overflow-hidden border-r border-b border-black"
        style={{ width: `${w}mm`, height: `${h}mm`, fontSize: `${fitted.size}mm`, lineHeight: 1.25, fontWeight: bold ? 700 : 400 }}
      >
        {text &&
          fitted.lines.map((line, i) => (
            <p key={i} className="whitespace-nowrap">
              {line}
            </p>
          ))}
      </div>
    );
  };

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      orientation={orientation}
      onReset={reset}
      stage={<Stage title={title} names={names} stars={stars} onChange={(next) => patch({ stars: next })} />}
      options={[
        {
          title: 'Đội thi đua',
          content: (
            <>
              <SelectField
                label="Lấy tên từ"
                value={source}
                options={[
                  { value: 'nhap', label: 'Tổ, nhóm tự nhập' },
                  { value: 'lop', label: 'Từng học sinh trong danh sách lớp' },
                ]}
                onChange={(value) => patch({ source: value })}
              />
              {source === 'nhap' && (
                <TextAreaField label="Tên tổ, nhóm (mỗi dòng một tên)" rows={5} value={options.teams} onChange={(teams) => patch({ teams })} />
              )}
              <TextField label="Cột tuần hoặc tiêu chí (cách nhau dấu phẩy)" value={options.columns} hint={`Tối đa ${MAX_COLUMNS} cột.`} onChange={(value) => patch({ columns: value })} />
              <CheckboxField label="In thêm cột số sao hiện tại" checked={options.showStars} onChange={(showStars) => patch({ showStars })} />
              <CheckboxField label="Giấy ngang" checked={options.landscape} onChange={(landscape) => patch({ landscape })} />
            </>
          ),
        },
        {
          title: 'Tiêu đề và chữ',
          content: (
            <>
              <TextField label="Tiêu đề" value={options.title} placeholder={fallbackTitle} maxLength={MAX_HEADING_LENGTH} onChange={(title) => patch({ title })} />
              <TextField label="Trường, lớp" value={options.school} maxLength={MAX_HEADING_LENGTH} onChange={(school) => patch({ school })} />
              <SelectField label="Font chữ" value={options.font} options={PRINT_FONTS.map((f) => ({ value: f.id, label: f.label }))} onChange={(font) => patch({ font })} />
            </>
          ),
        },
        ...(source === 'lop' ? [{ title: 'Danh sách lớp', content: <ClassListPanel classes={classes} /> }] : []),
      ]}
    >
      {paginate(rows, perPage).map((page, p) => (
        <A4Page key={p}>
          <header className="flex h-[36mm] flex-col items-center justify-center">
            <FitLine text={title} width={width} size={9.2} factor={factor} bold />
            <FitLine text={options.school} width={width} size={4.6} factor={factor} />
          </header>
          <div data-item className="w-max border-t border-l border-black">
            <div className="flex">
              {cell('Tên', nameW, headH, 'name', 5)}
              {heads.map((head, i) => cell(head, cellW, headH, i, 4.5))}
            </div>
            {page.map((name, r) => (
              <div key={r} className="flex">
                {cell(name, nameW, rowH, 'name', 7)}
                {heads.map((_, i) => {
                  const isStars = options.showStars && i === heads.length - 1 && name;
                  return cell(isStars ? String(Number(stars[name]) || 0) : '', cellW, rowH, i, 7);
                })}
              </div>
            ))}
          </div>
        </A4Page>
      ))}
    </ToolLayout>
  );
}
