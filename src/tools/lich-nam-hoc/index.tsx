import { NumberField, SelectField, TextAreaField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { intIn, linesOf, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { FitLine } from '@/core/print/FitLine';
import { getPrintFont, PRINT_FONTS, type PrintFontId } from '@/core/print/fonts';
import { fontFactor } from '@/core/print/wrap';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { addDays, customEvents, holidays, keyOf, parseDay, schoolWeeks, utc, type Event } from './calendar';

const DEFAULTS = {
  year: 2026,
  opening: '05/09',
  before: 5,
  after: 5,
  events: '20/11 | Ngày Nhà giáo Việt Nam\n18/1 | Bắt đầu học kì II',
  layout: 'nam' as 'nam' | 'thang',
  school: '',
  term1End: '',
  term2Start: '',
  nationalDay: '1' as '1' | '3',
  font: 'be-vietnam-pro' as PrintFontId,
};

const HEADS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const short = (date: Date) => `${date.getUTCDate()}/${date.getUTCMonth() + 1}`;

type Data = { events: Map<string, Event[]>; weeks: Map<string, number> };

function Month({ year, month, data, cell, height }: { year: number; month: number; data: Data; cell: number; height: number }) {
  const first = utc(year, month, 1);
  const start = addDays(first, -((first.getUTCDay() + 6) % 7));
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const size = Math.min(height * 0.62, cell * 0.45);
  const box = (text: string | number, bold = false, background?: string, color?: string) => (
    <div className="flex items-center justify-center" style={{ height: `${height}mm`, background, color }}>
      <span className={bold ? 'font-bold' : ''} style={{ fontSize: `${size}mm`, lineHeight: 1.2 }}>
        {text}
      </span>
    </div>
  );
  return (
    <div className="grid content-start" style={{ gridTemplateColumns: `repeat(8, ${cell}mm)` }}>
      {box(cell > 12 ? '#' : 'Tuần', false, '#eeeeee')}
      {HEADS.map((head) => (
        <div key={head}>{box(head, true, '#eeeeee')}</div>
      ))}
      {Array.from({ length: 6 }, (_, w) => {
        const week = days.slice(w * 7, w * 7 + 7);
        const inMonth = week.some((d) => d.getUTCMonth() === month - 1);
        return (
          <div key={w} className="contents">
            {box(inMonth ? (data.weeks.get(keyOf(week[0]!)) ?? '') : '', false, undefined, '#666666')}
            {week.map((date) => {
              const found = date.getUTCMonth() === month - 1 ? data.events.get(keyOf(date)) : undefined;
              const off = found?.some((e) => e.off);
              return (
                <div key={keyOf(date)}>
                  {box(
                    date.getUTCMonth() === month - 1 ? date.getUTCDate() : '',
                    !!found,
                    off ? '#f7c8d8' : found ? '#ffe8a1' : undefined,
                    date.getUTCDay() === 0 ? '#c62828' : undefined,
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export default function LichNamHoc({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const year = intIn(options.year, 2024, 2090, 2026);
  const before = intIn(options.before, 0, 14, 5);
  const after = intIn(options.after, 1, 14, 5);
  const layout = oneOf(options.layout, ['nam', 'thang'] as const, 'nam');
  const opening = parseDay(options.opening, year) ?? utc(year, 9, 5);

  const nationalDay = oneOf(options.nationalDay, ['1', '3'] as const, '1');
  const factor = fontFactor(getPrintFont(options.font));
  // Tháng 9–12 thuộc năm đầu, còn lại thuộc năm sau (như sự kiện riêng).
  const terms = customEvents(
    [
      [options.term1End, 'Kết thúc học kì I'],
      [options.term2Start, 'Bắt đầu học kì II'],
    ].flatMap(([day, name]) => (day?.trim() ? [`${day.trim()} | ${name}`] : [])),
    year,
  );
  const own = customEvents(linesOf(options.events).slice(0, 30), year).filter(
    (e) => !terms.some((t) => t.name === e.name),
  );
  const all = [...holidays(year, before, after, Number(nationalDay)), ...terms, ...own, { date: opening, name: 'Khai giảng', off: false }];
  const events = new Map<string, Event[]>();
  for (const event of all) events.set(keyOf(event.date), [...(events.get(keyOf(event.date)) ?? []), event]);
  const weeks = schoolWeeks(opening, new Set(all.filter((e) => e.off).map((e) => keyOf(e.date))));
  const data = { events, weeks };

  const months = Array.from({ length: 12 }, (_, i) => ({ month: ((i + 8) % 12) + 1, year: i < 4 ? year : year + 1 }));
  /** Gộp các ngày liền nhau cùng tên thành một dòng. */
  const listOf = (list: Event[]) => {
    const groups: { from: Date; to: Date; name: string }[] = [];
    for (const { date, name } of [...list].sort((a, b) => a.date.getTime() - b.date.getTime())) {
      const last = groups.at(-1);
      if (last && last.name === name && keyOf(addDays(last.to, 1)) === keyOf(date)) last.to = date;
      else groups.push({ from: date, to: date, name });
    }
    return groups.map((g) => `${short(g.from)}${g.to > g.from ? ` – ${short(g.to)}` : ''}: ${g.name}`);
  };
  const title = `Lịch năm học ${year} – ${year + 1}`;
  const heading = (text: string) => (
    <>
      {options.school && <FitLine text={options.school} width={185} size={4} factor={factor} className="text-center" />}
      <FitLine text={text} width={185} size={6.5} factor={factor} bold className="mb-[2mm] text-center" />
    </>
  );

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      options={[
        {
          title: 'Năm học',
          content: (
            <>
              <NumberField label="Năm bắt đầu" value={year} min={2024} max={2090} onChange={(value) => patch({ year: value })} />
              <TextField label="Ngày khai giảng (ngày/tháng)" value={options.opening} maxLength={5} onChange={(opening) => patch({ opening })} />
              <TextField label="Kết thúc học kì I (ngày/tháng)" value={options.term1End} maxLength={5} onChange={(term1End) => patch({ term1End })} />
              <TextField label="Bắt đầu học kì II (ngày/tháng)" value={options.term2Start} maxLength={5} onChange={(term2Start) => patch({ term2Start })} />
              <SelectField label="Nghỉ Quốc khánh" value={nationalDay} options={[{ value: '1', label: 'Ngày 1 và 2/9' }, { value: '3', label: 'Ngày 2 và 3/9' }]} onChange={(value) => patch({ nationalDay: value })} />
              <NumberField label="Số ngày nghỉ trước Tết" value={before} min={0} max={14} onChange={(value) => patch({ before: value })} />
              <NumberField label="Số ngày nghỉ từ mùng 1" value={after} min={1} max={14} onChange={(value) => patch({ after: value })} />
              <SelectField label="Kiểu in" value={layout} options={[{ value: 'nam', label: 'Cả năm một trang' }, { value: 'thang', label: 'Mỗi tháng một trang' }]} onChange={(value) => patch({ layout: value })} />
            </>
          ),
        },
        {
          title: 'Sự kiện riêng',
          content: (
            <>
              <TextAreaField label="Mỗi dòng: ngày/tháng | tên" rows={6} value={options.events} onChange={(events) => patch({ events })} />
              <TextField label="Tên trường" value={options.school} maxLength={60} onChange={(school) => patch({ school })} />
              <SelectField label="Font chữ" value={options.font} options={PRINT_FONTS.map((f) => ({ value: f.id, label: f.label }))} onChange={(font) => patch({ font })} />
            </>
          ),
        },
      ]}
    >
      {layout === 'nam' ? (
        <>
          <A4Page>
            {heading(title)}
            <div className="grid grid-cols-3 gap-x-[4mm] gap-y-[3mm]">
              {months.map(({ month, year: y }) => (
                <div key={month}>
                  <p className="text-center font-bold" style={{ fontSize: '3.6mm', height: '5mm' }}>
                    Tháng {month}/{y}
                  </p>
                  <Month year={y} month={month} data={data} cell={7.4} height={4.6} />
                </div>
              ))}
            </div>
            <div className="mt-[3mm] grid grid-cols-2 gap-x-[6mm]">
              {listOf(all).slice(0, 24).map((text) => (
                <FitLine key={text} text={text} width={88} size={3} factor={factor} />
              ))}
            </div>
          </A4Page>
        </>
      ) : (
        months.map(({ month, year: y }) => (
          <A4Page key={month}>
            {heading(`Tháng ${month}/${y}`)}
            <Month year={y} month={month} data={data} cell={23} height={22} />
            <div className="mt-[4mm]">
              {listOf(all.filter((e) => e.date.getUTCMonth() === month - 1 && e.date.getUTCFullYear() === y))
                .slice(0, 10)
                .map((text) => (
                  <FitLine key={text} text={text} width={185} size={4} factor={factor} />
                ))}
            </div>
          </A4Page>
        ))
      )}
    </ToolLayout>
  );
}
