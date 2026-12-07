import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { CheckboxField, NumberField, SelectField, TextAreaField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { intIn, linesOf, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { FitLine } from '@/core/print/FitLine';
import { getPrintFont, PRINT_FONTS } from '@/core/print/fonts';
import { MAX_HEADING_LENGTH } from '@/core/print/SheetHeader';
import { fitText, fontFactor } from '@/core/print/wrap';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';

const DAYS = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const SESSIONS = [
  { id: 'sang', name: 'Sáng' },
  { id: 'chieu', name: 'Chiều' },
] as const;
const COLORS = [
  '#ffd6d6', '#ffe3bf', '#fff3b0', '#d9f2c2', '#c4efe4', '#cde8ff', '#dcd9ff', '#f3d4ff',
  '#ffd6ea', '#e8e0d0', '#d7e3c8', '#cfd8e3',
];

const SAMPLE: Record<string, string> = {
  'sang-0-0': 'Chào cờ', 'sang-0-1': 'Toán', 'sang-0-2': 'Tiếng Việt', 'sang-0-3': 'Tiếng Việt',
  'sang-1-0': 'Toán', 'sang-1-1': 'Tiếng Anh', 'sang-1-2': 'Đạo đức', 'sang-1-3': 'Thể dục',
  'sang-2-0': 'Tiếng Việt', 'sang-2-1': 'Toán', 'sang-2-2': 'Âm nhạc', 'sang-2-3': 'Khoa học',
  'sang-3-0': 'Toán', 'sang-3-1': 'Tiếng Việt', 'sang-3-2': 'Mĩ thuật', 'sang-3-3': 'Tin học',
  'sang-4-0': 'Tiếng Anh', 'sang-4-1': 'Toán', 'sang-4-2': 'Tiếng Việt', 'sang-4-3': 'Sinh hoạt lớp',
};

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  saturday: false,
  morning: 4,
  afternoon: 3,
  cells: SAMPLE as Record<string, string>,
  morningTimes: '7:30\n8:15\n9:15\n10:00',
  afternoonTimes: '14:00\n14:45\n15:40',
  template: 'lop' as 'lop' | 'vo',
  perPage: 4 as 2 | 4,
  color: true,
};

/** Cùng môn luôn cùng màu; các môn khác nhau lấy lần lượt trong bảng màu. */
function colorMap(values: string[]) {
  const names = [...new Set(values.map((v) => v.trim().toLocaleLowerCase('vi')).filter(Boolean))];
  return (subject: string) => {
    const index = names.indexOf(subject.trim().toLocaleLowerCase('vi'));
    return index < 0 ? undefined : COLORS[index % COLORS.length];
  };
}

type Table = {
  days: string[];
  sessions: { id: string; name: string; periods: number; times: string[] }[];
  cells: Record<string, string>;
};

function Cell({ text, w, h, bold, background, factor }: { text: string; w: number; h: number; factor: number; bold?: boolean; background?: string }) {
  const fitted = fitText(text, w - 2, h - 1, { max: Math.min(h * 0.42, w * 0.2), min: 1.5, factor, bold });
  return (
    <div
      className="flex shrink-0 flex-col items-center justify-center overflow-hidden border-r border-b border-black"
      style={{ width: `${w}mm`, height: `${h}mm`, fontSize: `${fitted.size}mm`, lineHeight: 1.25, fontWeight: bold ? 700 : 400, background }}
    >
      {text &&
        fitted.lines.map((line, i) => (
          <p key={i} className="whitespace-nowrap">
            {line}
          </p>
        ))}
    </div>
  );
}

function Timetable({
  table,
  width,
  height,
  title,
  school,
  color,
  factor,
}: {
  table: Table;
  width: number;
  height: number;
  title: string;
  school: string;
  color: boolean;
  factor: number;
}) {
  const rows = table.sessions.reduce((sum, s) => sum + s.periods, 0);
  const colorOf = colorMap(Object.values(table.cells));
  const head = height * 0.15;
  const dayRow = height * 0.075;
  const breaks = table.sessions.length - 1;
  const rowH = Math.min(24, (height - head - dayRow - breaks * 2 - 1) / Math.max(1, rows));
  const side = width * 0.075;
  const timeW = width * 0.11;
  const dayW = (width - side - timeW - 1) / table.days.length;

  return (
    <section data-item style={{ width: `${width}mm`, height: `${height}mm` }}>
      <header className="flex flex-col items-center justify-center" style={{ height: `${head}mm` }}>
        <FitLine text={title} width={width} size={head * 0.4} factor={factor} bold />
        {school && <FitLine text={school} width={width} size={head * 0.22} factor={factor} />}
      </header>
      <div className="flex w-max border-t border-l border-black">
        <Cell factor={factor} text="Buổi" w={side} h={dayRow} bold background="#e5e5e5" />
        <Cell factor={factor} text="Tiết" w={timeW} h={dayRow} bold background="#e5e5e5" />
        {table.days.map((day) => (
          <Cell factor={factor} key={day} text={day} w={dayW} h={dayRow} bold background="#e5e5e5" />
        ))}
      </div>
      {table.sessions.map((session, s) => (
        <div key={session.id} className="flex w-max border-l border-black" style={{ marginTop: s ? '2mm' : 0, borderTopWidth: s ? 1 : 0 }}>
          <Cell factor={factor} text={session.name} w={side} h={rowH * session.periods} bold />
          <div>
            {Array.from({ length: session.periods }, (_, p) => (
              <div key={p} className="flex">
                <div
                  className="flex shrink-0 flex-col items-center justify-center overflow-hidden border-r border-b border-black"
                  style={{ width: `${timeW}mm`, height: `${rowH}mm`, fontSize: `${Math.min(rowH * 0.32, timeW * 0.19)}mm`, lineHeight: 1.15 }}
                >
                  <b>{p + 1}</b>
                  {session.times[p] && <span className="whitespace-nowrap">{session.times[p].slice(0, 11)}</span>}
                </div>
                {table.days.map((day, d) => {
                  const text = table.cells[`${session.id}-${d}-${p}`] ?? '';
                  return <Cell factor={factor} key={day} text={text} w={dayW} h={rowH} background={color ? colorOf(text) : undefined} />;
                })}
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

export default function ThoiKhoaBieu({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const morning = intIn(options.morning, 0, 6, 4);
  const afternoon = intIn(options.afternoon, 0, 5, 3);
  const template = oneOf(options.template, ['lop', 'vo'] as const, 'lop');
  const perPage = oneOf(options.perPage, [2, 4] as const, 4);
  const cells = options.cells ?? {};
  const table: Table = {
    days: DAYS.slice(0, options.saturday ? 6 : 5),
    sessions: SESSIONS.map((s) => ({
      ...s,
      periods: s.id === 'sang' ? morning : afternoon,
      times: linesOf(s.id === 'sang' ? options.morningTimes : options.afternoonTimes),
    })).filter((s) => s.periods > 0),
    cells,
  };
  const fallbackTitle = 'THỜI KHÓA BIỂU';
  const title = options.title.trim() || fallbackTitle;
  const factor = fontFactor(getPrintFont(options.font));
  // Mẫu lớp: A4 ngang. Dán vở: 2 hoặc 4 bảng nhỏ trên A4 dọc để cắt.
  const landscape = template === 'lop';
  const shared = { table, title, school: options.school, color: options.color, factor };

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      orientation={landscape ? 'landscape' : 'portrait'}
      onReset={reset}
      editor={
        <section aria-label="Nhập môn học" className="card overflow-x-auto p-3">
          <table className="w-full min-w-[34rem] border-separate border-spacing-1 text-sm">
            <thead>
              <tr>
                <th scope="col">Tiết</th>
                {table.days.map((day) => (
                  <th key={day} scope="col">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.sessions.flatMap((session) =>
                Array.from({ length: session.periods }, (_, p) => (
                  <tr key={`${session.id}-${p}`}>
                    <th scope="row" className="text-left whitespace-nowrap">
                      {session.name} {p + 1}
                    </th>
                    {table.days.map((day, d) => {
                      const key = `${session.id}-${d}-${p}`;
                      return (
                        <td key={day}>
                          <input
                            className="input px-1"
                            aria-label={`${day}, ${session.name.toLowerCase()} tiết ${p + 1}`}
                            list="tkb-mon"
                            maxLength={30}
                            value={cells[key] ?? ''}
                            onChange={(e) => patch({ cells: { ...cells, [key]: e.target.value } })}
                          />
                        </td>
                      );
                    })}
                  </tr>
                )),
              )}
            </tbody>
          </table>
          <datalist id="tkb-mon">
            {[...new Set(Object.values(cells).filter(Boolean))].map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <button type="button" className="btn mt-2" onClick={() => window.confirm('Xoá mọi môn đã nhập?') && patch({ cells: {} })}>
            Xoá hết môn đã nhập
          </button>
        </section>
      }
      options={[
        {
          title: 'Buổi và tiết',
          content: (
            <>
              <CheckboxField label="Có học thứ Bảy" checked={options.saturday} onChange={(saturday) => patch({ saturday })} />
              <NumberField label="Số tiết buổi sáng" value={morning} min={0} max={6} onChange={(v) => patch({ morning: v })} />
              <NumberField label="Số tiết buổi chiều" value={afternoon} min={0} max={5} onChange={(v) => patch({ afternoon: v })} />
              <TextAreaField label="Giờ vào tiết buổi sáng (mỗi dòng một tiết)" rows={4} value={options.morningTimes} onChange={(morningTimes) => patch({ morningTimes })} />
              <TextAreaField label="Giờ vào tiết buổi chiều" rows={4} value={options.afternoonTimes} onChange={(afternoonTimes) => patch({ afternoonTimes })} />
            </>
          ),
        },
        {
          title: 'Mẫu in',
          content: (
            <>
              <SelectField
                label="Mẫu"
                value={template}
                options={[
                  { value: 'lop', label: 'Treo lớp (A4 ngang)' },
                  { value: 'vo', label: 'Học sinh dán vở (cắt rời)' },
                ]}
                onChange={(value) => patch({ template: value })}
              />
              {template === 'vo' && (
                <SelectField
                  label="Số bảng mỗi trang"
                  value={String(perPage)}
                  options={[
                    { value: '2', label: '2 bảng' },
                    { value: '4', label: '4 bảng' },
                  ]}
                  onChange={(value) => patch({ perPage: Number(value) as 2 | 4 })}
                />
              )}
              <CheckboxField label="Tô màu theo môn" checked={options.color} onChange={(color) => patch({ color })} />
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
      ]}
    >
      <A4Page>
        {landscape ? (
          <Timetable {...shared} width={272} height={184} />
        ) : (
          <div className="flex flex-col items-center justify-between" style={{ height: '272mm' }}>
            {Array.from({ length: perPage }, (_, i) => (
              <div key={i} className="border-b border-dashed border-black pb-[1mm]">
                <Timetable {...shared} width={perPage === 4 ? 150 : 184} height={perPage === 4 ? 65 : 130} />
              </div>
            ))}
          </div>
        )}
      </A4Page>
    </ToolLayout>
  );
}
