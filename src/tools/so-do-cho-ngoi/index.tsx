import { useState } from 'react';
import { ClassListPanel } from '@/components/ClassListPanel';
import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { NumberField, SelectField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { activeClass, parseStudents, type Student } from '@/core/classes/model';
import { useClassStore } from '@/core/classes/useClassStore';
import { intIn, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { FitLine } from '@/core/print/FitLine';
import { getPrintFont, PRINT_FONTS } from '@/core/print/fonts';
import { MAX_HEADING_LENGTH } from '@/core/print/SheetHeader';
import { fitText, fontFactor } from '@/core/print/wrap';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { arrange, ORDERS, type Order, type Swap } from './seats';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  aisles: 4,
  desks: 5,
  perDesk: 2,
  order: 'thu-tu' as Order,
  view: 'giao-vien' as 'giao-vien' | 'hoc-sinh',
  teacherDesk: 'trai' as 'trai' | 'phai' | 'khong',
  swaps: [] as Swap[],
  /** Các lần đổi chỗ chỉ đúng với danh sách và bố cục này. */
  swapKey: '',
};

type Layout = { aisles: number; desks: number; perDesk: number };

/** Chỗ thứ `seat` của bàn `desk` (0 là bàn đầu) trong dãy `aisle` (0 là bên trái học sinh). */
const seatIndex = ({ desks, perDesk }: Layout, aisle: number, desk: number, seat: number) =>
  (aisle * desks + desk) * perDesk + seat;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

function Chart({
  layout,
  seats,
  students,
  flipped,
  teacherDesk,
  factor,
}: {
  layout: Layout;
  seats: (number | null)[];
  students: Student[];
  /** Nhìn từ phía học sinh: bảng ở trên. */
  flipped: boolean;
  teacherDesk: 'trai' | 'phai' | 'khong';
  factor: number;
}) {
  const width = 273;
  const height = 158;
  const gapX = 7;
  const gapY = 4;
  const deskW = (width - (layout.aisles - 1) * gapX) / layout.aisles;
  const deskH = Math.min(28, (height - 20 - layout.desks * gapY) / layout.desks);
  const seatW = deskW / layout.perDesk;
  // Học sinh nhìn lên bảng: trái phải như khi đứng sau lớp, bảng ở trên.
  // Giáo viên nhìn xuống lớp: xoay nửa vòng, bảng ở dưới.
  const aisles = flipped ? range(layout.aisles) : range(layout.aisles).reverse();
  const desks = flipped ? range(layout.desks) : range(layout.desks).reverse();
  const seatsOf = flipped ? range(layout.perDesk) : range(layout.perDesk).reverse();
  // "Bên trái" tính theo người đứng trên bục nhìn xuống.
  const deskOnLeft = (teacherDesk === 'trai') !== flipped;

  const front = (
    <div className="flex items-center gap-[6mm]" style={{ height: '16mm', flexDirection: deskOnLeft ? 'row' : 'row-reverse' }}>
      <div className="flex h-[14mm] w-[42mm] items-center justify-center border-2 border-black text-[10pt]">
        {teacherDesk === 'khong' ? '' : 'Bàn giáo viên'}
      </div>
      <div className="flex h-[10mm] flex-1 items-center justify-center bg-[#d9d9d9] font-bold">BẢNG</div>
      <div className="w-[42mm]" />
    </div>
  );

  return (
    <div data-item className="flex flex-col gap-[4mm]">
      {flipped && front}
      <div className="flex justify-between">
        {aisles.map((aisle) => (
          <div key={aisle} className="flex flex-col" style={{ gap: `${gapY}mm`, width: `${deskW}mm` }}>
            {desks.map((desk) => (
              <div key={desk} data-desk className="flex border-2 border-black" style={{ height: `${deskH}mm` }}>
                {seatsOf.map((seat, i) => {
                  const id = seats[seatIndex(layout, aisle, desk, seat)];
                  const name = id === null || id === undefined ? '' : students[id]!.name;
                  const fitted = fitText(name, seatW - 2.5, deskH - 2, { max: 4.6, factor });
                  return (
                    <div
                      key={seat}
                      data-seat
                      className={`flex flex-1 flex-col items-center justify-center overflow-hidden font-bold ${
                        i ? 'border-l border-black' : ''
                      }`}
                      style={{ fontSize: `${fitted.size}mm`, lineHeight: 1.25 }}
                    >
                      {name &&
                        fitted.lines.map((line, j) => (
                          <p key={j} className="whitespace-nowrap">
                            {line}
                          </p>
                        ))}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ))}
      </div>
      {!flipped && front}
    </div>
  );
}

export default function SoDoChoNgoi({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const classes = useClassStore();
  const current = activeClass(classes.store);
  const students = parseStudents(current.text);
  const layout = {
    aisles: intIn(options.aisles, 1, 6, 4),
    desks: intIn(options.desks, 1, 8, 5),
    perDesk: intIn(options.perDesk, 1, 3, 2),
  };
  const order = oneOf(options.order, ORDERS, 'thu-tu');
  const view = oneOf(options.view, ['giao-vien', 'hoc-sinh'] as const, 'giao-vien');
  const teacherDesk = oneOf(options.teacherDesk, ['trai', 'phai', 'khong'] as const, 'trai');
  const total = layout.aisles * layout.desks * layout.perDesk;

  const swapKey = JSON.stringify([current.id, layout, order, order === 'ngau-nhien' ? options.seed : 0, students.map((s) => s.name)]);
  const swaps = options.swapKey === swapKey && Array.isArray(options.swaps) ? options.swaps : [];
  const seats = arrange(students.length, total, order, options.seed, swaps);
  const [picked, setPicked] = useState<number | null>(null);

  const swap = (a: number, b: number) => {
    setPicked(null);
    if (a !== b) patch({ swapKey, swaps: [...swaps, [a, b]] });
  };
  const fallbackTitle = `Sơ đồ chỗ ngồi ${current.name}`.trim();
  const title = options.title.trim() || fallbackTitle;
  const factor = fontFactor(getPrintFont(options.font));
  const missing = students.length - total;

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      orientation="landscape"
      onReset={reset}
      seed={order === 'ngau-nhien' ? { value: options.seed, onChange: (seed) => patch({ seed }) } : undefined}
      editor={
        <section aria-label="Đổi chỗ" className="card flex flex-col gap-3 p-4">
          <p role="status">
            {students.length
              ? 'Kéo thả để đổi chỗ, hoặc bấm hai chỗ lần lượt. Hàng đầu của bảng dưới đây là bàn gần bảng.'
              : 'Nhập danh sách ở mục “Danh sách lớp” để xếp chỗ.'}
          </p>
          {missing > 0 && (
            <p role="alert" className="rounded-lg border-2 border-accent p-3">
              Thiếu {missing} chỗ. Thêm dãy hoặc bàn.
            </p>
          )}
          <div className="flex gap-3 overflow-x-auto pb-1">
            {range(layout.aisles).map((aisle) => (
              <div key={aisle} className="flex min-w-48 flex-1 flex-col gap-2">
                <p className="text-center font-semibold">Dãy {aisle + 1}</p>
                {range(layout.desks).map((desk) => (
                  <div key={desk} className="flex gap-1 rounded-lg border border-line p-1">
                    {range(layout.perDesk).map((seat) => {
                      const index = seatIndex(layout, aisle, desk, seat);
                      const id = seats[index];
                      const name = id === null || id === undefined ? 'Trống' : students[id]!.name;
                      return (
                        <button
                          key={seat}
                          type="button"
                          draggable
                          aria-pressed={picked === index}
                          aria-label={`Dãy ${aisle + 1}, bàn ${desk + 1}, chỗ ${seat + 1}: ${name}`}
                          className="toggle flex-1 cursor-grab px-1 text-sm leading-tight"
                          onClick={() => (picked === null ? setPicked(index) : swap(picked, index))}
                          onDragStart={(event) => event.dataTransfer.setData('text/plain', String(index))}
                          onDragOver={(event) => event.preventDefault()}
                          onDrop={(event) => {
                            event.preventDefault();
                            const from = Number(event.dataTransfer.getData('text/plain') || NaN);
                            if (Number.isInteger(from)) swap(from, index);
                          }}
                        >
                          {name}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <button type="button" className="btn" disabled={!swaps.length} onClick={() => patch({ swaps: [] })}>
            Bỏ các lần đổi chỗ
          </button>
        </section>
      }
      options={[
        {
          title: 'Bố cục lớp',
          content: (
            <>
              <NumberField label="Số dãy" value={layout.aisles} min={1} max={6} onChange={(aisles) => patch({ aisles })} />
              <NumberField label="Số bàn mỗi dãy" value={layout.desks} min={1} max={8} onChange={(desks) => patch({ desks })} />
              <NumberField label="Số chỗ mỗi bàn" value={layout.perDesk} min={1} max={3} onChange={(perDesk) => patch({ perDesk })} />
              <SelectField
                label="Cách xếp"
                value={order}
                options={[
                  { value: 'thu-tu', label: 'Theo thứ tự danh sách' },
                  { value: 'ngau-nhien', label: 'Ngẫu nhiên' },
                ]}
                onChange={(value) => patch({ order: value })}
              />
            </>
          ),
        },
        { title: 'Danh sách lớp', content: <ClassListPanel classes={classes} /> },
        {
          title: 'Bản in',
          content: (
            <>
              <SelectField
                label="Góc nhìn"
                value={view}
                options={[
                  { value: 'giao-vien', label: 'Từ phía giáo viên (bảng ở dưới)' },
                  { value: 'hoc-sinh', label: 'Từ phía học sinh (bảng ở trên)' },
                ]}
                onChange={(value) => patch({ view: value })}
              />
              <SelectField
                label="Bàn giáo viên"
                value={teacherDesk}
                options={[
                  { value: 'trai', label: 'Bên trái bảng (nhìn từ bục)' },
                  { value: 'phai', label: 'Bên phải bảng (nhìn từ bục)' },
                  { value: 'khong', label: 'Không vẽ' },
                ]}
                onChange={(value) => patch({ teacherDesk: value })}
              />
              <TextField label="Tiêu đề" value={options.title} placeholder={fallbackTitle} maxLength={MAX_HEADING_LENGTH} onChange={(title) => patch({ title })} />
              <TextField label="Trường, lớp" value={options.school} maxLength={MAX_HEADING_LENGTH} onChange={(school) => patch({ school })} />
              <SelectField label="Font chữ" value={options.font} options={PRINT_FONTS.map((f) => ({ value: f.id, label: f.label }))} onChange={(font) => patch({ font })} />
            </>
          ),
        },
      ]}
    >
      <A4Page>
        <header className="mb-[4mm] h-[20mm] text-center">
          <FitLine text={options.school} width={272} size={3.5} factor={factor} className="text-left" />
          <FitLine text={title} width={272} size={6} factor={factor} bold />
        </header>
        <Chart
          layout={layout}
          seats={seats}
          students={students}
          flipped={view === 'hoc-sinh'}
          teacherDesk={teacherDesk}
          factor={factor}
        />
      </A4Page>
    </ToolLayout>
  );
}
