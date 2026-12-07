import { NumberField, SelectField, TextAreaField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { intIn, linesOf, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { FitLine } from '@/core/print/FitLine';
import { paginate } from '@/core/print/paper';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';

const DEFAULTS = {
  title: '',
  groups: 'Tổ 1\nTổ 2\nTổ 3\nTổ 4',
  tasks: 'Lau bảng\nQuét lớp\nĐổ rác\nTưới cây',
  unit: 'tuan' as 'tuan' | 'ngay',
  start: '2026-09-07',
  count: 18,
};
const FALLBACK_TITLE = 'Bảng phân công trực nhật';
const PER_PAGE = 18;

const day = (date: Date) => `${String(date.getUTCDate()).padStart(2, '0')}/${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
const addDays = (date: Date, n: number) => new Date(date.getTime() + n * 86_400_000);

/** Ngày hoặc tuần trực lần lượt, bỏ Chủ nhật (và thứ Bảy khi tính theo ngày). */
function periods(start: string, unit: 'tuan' | 'ngay', count: number) {
  let date = new Date(`${start}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) date = new Date(`${DEFAULTS.start}T00:00:00Z`);
  if (unit === 'tuan') {
    const monday = addDays(date, -((date.getUTCDay() + 6) % 7));
    return Array.from({ length: count }, (_, i) => {
      const from = addDays(monday, i * 7);
      return `Tuần ${i + 1} (${day(from)} – ${day(addDays(from, 4))})`;
    });
  }
  const result: string[] = [];
  for (; result.length < count; date = addDays(date, 1)) {
    const weekday = date.getUTCDay();
    if (weekday !== 0 && weekday !== 6) result.push(`Thứ ${weekday + 1} ngày ${day(date)}`);
  }
  return result;
}

export default function TrucNhat({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const groups = linesOf(options.groups).slice(0, 20);
  const tasks = linesOf(options.tasks).slice(0, 8);
  const unit = oneOf(options.unit, ['tuan', 'ngay'] as const, 'tuan');
  const count = intIn(options.count, 1, 100, 18);
  const title = options.title.trim() || FALLBACK_TITLE;
  const rows = periods(options.start, unit, count).map((label, i) => ({
    label,
    cells: tasks.map((_, j) => (groups.length ? groups[(i + j) % groups.length]! : '')),
  }));
  const first = 55;
  const column = (273 - first) / Math.max(1, tasks.length);
  const cell = (text: string, width: number, bold = false) => (
    <div className="flex items-center justify-center overflow-hidden border-r border-b border-black" style={{ height: '8.5mm' }}>
      <FitLine text={text} width={width - 3} size={4} bold={bold} />
    </div>
  );

  return (
    <ToolLayout
      tool={tool}
      orientation="landscape"
      onReset={reset}
      options={[
        {
          title: 'Tổ và công việc',
          content: (
            <>
              <TextAreaField label="Tổ, nhóm hoặc cặp (mỗi dòng một)" rows={5} value={options.groups} onChange={(groups) => patch({ groups })} />
              <TextAreaField label="Công việc (tối đa 8)" rows={5} value={options.tasks} onChange={(tasks) => patch({ tasks })} />
            </>
          ),
        },
        {
          title: 'Thời gian',
          content: (
            <>
              <SelectField label="Xoay vòng theo" value={unit} options={[{ value: 'tuan', label: 'Tuần' }, { value: 'ngay', label: 'Ngày học' }]} onChange={(value) => patch({ unit: value })} />
              <TextField label="Ngày bắt đầu (năm-tháng-ngày)" value={options.start} maxLength={10} onChange={(start) => patch({ start })} />
              <NumberField label={unit === 'tuan' ? 'Số tuần' : 'Số ngày'} value={count} min={1} max={100} onChange={(value) => patch({ count: value })} />
              <TextField label="Tiêu đề" value={options.title} maxLength={60} placeholder={FALLBACK_TITLE} onChange={(value) => patch({ title: value })} />
            </>
          ),
        },
      ]}
    >
      {paginate(rows, PER_PAGE).map((page, index) => (
        <A4Page key={index}>
          <FitLine text={title} width={273} size={7} bold className="mb-[3mm] text-center" />
          <div className="grid border-t border-l border-black" style={{ gridTemplateColumns: `${first}mm repeat(${tasks.length || 1}, ${column}mm)` }}>
            {cell(unit === 'tuan' ? 'Tuần' : 'Ngày', first, true)}
            {(tasks.length ? tasks : ['']).map((task, i) => (
              <div key={i}>{cell(task, column, true)}</div>
            ))}
            {page.map((row) => (
              <div key={row.label} className="contents">
                {cell(row.label, first)}
                {(tasks.length ? row.cells : ['']).map((group, i) => (
                  <div key={i}>{cell(group, column)}</div>
                ))}
              </div>
            ))}
          </div>
        </A4Page>
      ))}
    </ToolLayout>
  );
}
