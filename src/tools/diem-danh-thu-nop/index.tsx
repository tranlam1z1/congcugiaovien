import { ClassListPanel } from '@/components/ClassListPanel';
import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { CheckboxField, NumberField, SelectField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { activeClass, parseStudents } from '@/core/classes/model';
import { useClassStore } from '@/core/classes/useClassStore';
import { intIn, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { FitLine } from '@/core/print/FitLine';
import { getPrintFont, PRINT_FONTS } from '@/core/print/fonts';
import { paginate } from '@/core/print/paper';
import { MAX_HEADING_LENGTH } from '@/core/print/SheetHeader';
import { fitText, fontFactor } from '@/core/print/wrap';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { useIsClient } from '@/core/useMediaQuery';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  kind: 'diem-danh' as 'diem-danh' | 'thu-nop',
  /** 0: tháng và năm hiện tại. */
  month: 0,
  year: 0,
  saturday: false,
  holidays: '',
  fees: 'Bảo hiểm y tế, Quỹ lớp, Đồng phục',
  teacher: '',
  blankRows: 3,
};

const WIDTH = 272;
const ROW_MM = 6.2;
const ROWS_PER_PAGE = 24;
const FEES_PER_TABLE = 4;
const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

type Column = { width: number; top: string; bottom?: string; grey?: boolean };

/** Số thứ tự ngày nghỉ: "2, 3, 30" hoặc "2-5". */
function parseDays(text: string) {
  const days = new Set<number>();
  for (const part of text.split(/[,;\s]+/)) {
    const match = /^(\d{1,2})(?:-(\d{1,2}))?$/.exec(part);
    if (!match) continue;
    for (let d = Number(match[1]); d <= Math.min(31, Number(match[2] ?? match[1])); d++) days.add(d);
  }
  return days;
}

function Sheet({
  columns,
  names,
  start,
  factor,
}: {
  columns: Column[];
  names: string[];
  start: number;
  factor: number;
}) {
  const nameW = WIDTH - 10 - columns.reduce((sum, c) => sum + c.width, 0) - 1;
  const cell = (width: number, background?: string) => ({ width: `${width}mm`, background });
  return (
    <div data-item className="w-max border-l border-black text-[9pt]">
      <div className="flex border-t border-black font-bold" style={{ height: '11mm' }}>
        <div className="flex shrink-0 items-center justify-center border-r border-b border-black" style={cell(10)}>
          TT
        </div>
        <div className="flex shrink-0 items-center justify-center border-r border-b border-black" style={cell(nameW)}>
          Họ và tên
        </div>
        {columns.map((column, i) => {
          const fitted = fitText(column.top, column.width - 1, column.bottom ? 5 : 10, { max: 3.2, min: 1.6, factor });
          return (
            <div
              key={i}
              data-head
              className="flex shrink-0 flex-col items-center justify-center overflow-hidden border-r border-b border-black leading-tight"
              style={{ ...cell(column.width, column.grey ? '#cfcfcf' : undefined), fontSize: `${fitted.size}mm` }}
            >
              {fitted.lines.map((line, j) => (
                <span key={j} className="whitespace-nowrap">
                  {line}
                </span>
              ))}
              {column.bottom && <span className="text-[6.5pt] font-normal">{column.bottom}</span>}
            </div>
          );
        })}
      </div>
      {names.map((name, r) => {
        const fitted = fitText(name, nameW - 3, ROW_MM - 0.6, { max: 3.4, min: 1.8, factor, bold: false, leading: 1.2 });
        return (
          <div key={r} data-row className="flex" style={{ height: `${ROW_MM}mm` }}>
            <div className="flex shrink-0 items-center justify-center border-r border-b border-black" style={cell(10)}>
              {start + r + 1}
            </div>
            <div
              className="flex shrink-0 items-center overflow-hidden border-r border-b border-black pl-[1.5mm] whitespace-nowrap"
              style={{ ...cell(nameW), fontSize: `${fitted.size}mm` }}
            >
              {name}
            </div>
            {columns.map((column, i) => (
              <div key={i} className="shrink-0 border-r border-b border-black" style={cell(column.width, column.grey ? '#cfcfcf' : undefined)} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

export default function DiemDanh({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const classes = useClassStore();
  const current = activeClass(classes.store);
  const kind = oneOf(options.kind, ['diem-danh', 'thu-nop'] as const, 'diem-danh');
  // HTML dựng sẵn không biết hôm nay: dùng mốc cố định rồi đổi sau khi hydrate.
  const isClient = useIsClient();
  const now = isClient ? new Date() : new Date(2026, 8, 1);
  const month = intIn(options.month, 0, 12, 0) || now.getMonth() + 1;
  const year = intIn(options.year, 0, 2100, 0) || now.getFullYear();
  const blank = intIn(options.blankRows, 0, 30, 3);
  const students = parseStudents(current.text).map((s) => s.name);
  // Danh sách trống vẫn in được một bảng trống.
  const rows = students.length ? [...students, ...Array<string>(blank).fill('')] : Array<string>(ROWS_PER_PAGE).fill('');
  const factor = fontFactor(getPrintFont(options.font));

  const holidays = parseDays(options.holidays);
  const days = new Date(year, month, 0).getDate();
  const fees = String(options.fees).split(',').map((f) => f.trim()).filter(Boolean).slice(0, 12);

  const tables: Column[][] =
    kind === 'diem-danh'
      ? [
          [
            ...Array.from({ length: days }, (_, i): Column => {
              const weekday = new Date(year, month - 1, i + 1).getDay();
              return {
                width: 6.2,
                top: String(i + 1),
                bottom: WEEKDAY[weekday],
                grey: weekday === 0 || (weekday === 6 && !options.saturday) || holidays.has(i + 1),
              };
            }),
            { width: 9, top: 'Có phép' },
            { width: 9, top: 'Không phép' },
          ],
        ]
      : paginate(fees.length ? fees : [''], FEES_PER_TABLE).map((group) => {
          const each = 204 / group.length;
          return group.flatMap((fee): Column[] => [
            { width: each * 0.38, top: fee || 'Khoản thu' },
            { width: each * 0.3, top: 'Ký tên' },
            { width: each * 0.32, top: 'Ghi chú' },
          ]);
        });

  const fallbackTitle = kind === 'diem-danh' ? `BẢNG ĐIỂM DANH THÁNG ${month}/${year}` : 'BẢNG THEO DÕI THU NỘP';
  const title = options.title.trim() || fallbackTitle;
  const pages = tables.flatMap((columns) =>
    paginate(rows, ROWS_PER_PAGE).map((names, p) => ({ columns, names, start: p * ROWS_PER_PAGE })),
  );

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      orientation="landscape"
      onReset={reset}
      options={[
        {
          title: 'Loại bảng',
          content: (
            <>
              <SelectField
                label="Bảng"
                value={kind}
                options={[
                  { value: 'diem-danh', label: 'Điểm danh tháng' },
                  { value: 'thu-nop', label: 'Thu nộp' },
                ]}
                onChange={(value) => patch({ kind: value })}
              />
              {kind === 'diem-danh' ? (
                <>
                  <NumberField label="Tháng" value={month} min={1} max={12} onChange={(v) => patch({ month: v })} />
                  <NumberField label="Năm" value={year} min={2000} max={2100} onChange={(v) => patch({ year: v })} />
                  <CheckboxField label="Có học thứ Bảy" checked={options.saturday} onChange={(saturday) => patch({ saturday })} />
                  <TextField label="Ngày nghỉ trong tháng" value={options.holidays} placeholder="2, 3 hoặc 28-31" hint="Các ngày này được tô xám." onChange={(holidays) => patch({ holidays })} />
                </>
              ) : (
                <TextField label="Các khoản (cách nhau dấu phẩy)" value={options.fees} hint={`Hơn ${FEES_PER_TABLE} khoản thì chia thành nhiều bảng.`} onChange={(fees) => patch({ fees })} />
              )}
              <NumberField label="Số dòng trống dự phòng" value={blank} min={0} max={30} onChange={(blankRows) => patch({ blankRows })} />
            </>
          ),
        },
        { title: 'Danh sách lớp', content: <ClassListPanel classes={classes} /> },
        {
          title: 'Đầu bảng',
          content: (
            <>
              <TextField label="Tiêu đề" value={options.title} placeholder={fallbackTitle} maxLength={MAX_HEADING_LENGTH} onChange={(title) => patch({ title })} />
              <TextField label="Trường, lớp" value={options.school} placeholder={current.name} maxLength={MAX_HEADING_LENGTH} onChange={(school) => patch({ school })} />
              <TextField label="Giáo viên chủ nhiệm" value={options.teacher} maxLength={50} onChange={(teacher) => patch({ teacher })} />
              <SelectField label="Font chữ" value={options.font} options={PRINT_FONTS.map((f) => ({ value: f.id, label: f.label }))} onChange={(font) => patch({ font })} />
            </>
          ),
        },
      ]}
    >
      {pages.map((page, index) => (
        <A4Page key={index}>
          <header className="h-[20mm]">
            <div className="flex justify-between gap-[6mm]">
              <FitLine text={options.school || current.name} width={150} size={3.5} factor={factor} />
              <FitLine text={`GVCN: ${options.teacher || '……………………'}`} width={110} size={3.5} factor={factor} />
            </div>
            <FitLine text={title} width={WIDTH} size={5.3} factor={factor} bold className="text-center" />
          </header>
          <Sheet columns={page.columns} names={page.names} start={page.start} factor={factor} />
        </A4Page>
      ))}
    </ToolLayout>
  );
}
