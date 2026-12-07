import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { ColorField, NumberField, SelectField, TextField } from '@/components/fields';
import { StudentListInput } from '@/components/StudentListInput';
import { ToolLayout } from '@/components/ToolLayout';
import { intIn, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { getPrintFont, PRINT_FONTS } from '@/core/print/fonts';
import { paginate } from '@/core/print/paper';
import { MAX_HEADING_LENGTH } from '@/core/print/SheetHeader';
import { textWidthEm } from '@/core/print/textWidth';
import { fitText, fontFactor } from '@/core/print/wrap';
import { MAX_STUDENTS, parseStudentList } from '@/core/studentList';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';

const FRAMES = [
  { id: 'don', name: 'Viền đơn bo góc' },
  { id: 'doi', name: 'Viền đôi' },
  { id: 'sao', name: 'Góc ngôi sao' },
  { id: 'cham', name: 'Viền chấm tròn' },
] as const;
type Frame = (typeof FRAMES)[number]['id'];

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  kind: 'nhan' as 'nhan' | 'the',
  perPage: 8,
  frame: 'doi' as Frame,
  color: '#1d6fb8',
  className: '',
  subject: '',
  year: '2026 – 2027',
  blankPages: 1,
};

function FrameArt({ frame, color, w, h }: { frame: Frame; color: string; w: number; h: number }) {
  const rect = (inset: number, width: number, rx: number, dash?: string) => (
    <rect x={inset} y={inset} width={w - inset * 2} height={h - inset * 2} rx={rx} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" />
  );
  const star = 'M0-4L1.2-1.2L4-1L1.8 .8L2.5 3.8L0 2.1L-2.5 3.8L-1.8 .8L-4-1L-1.2-1.2Z';
  return (
    <svg width={`${w}mm`} height={`${h}mm`} viewBox={`0 0 ${w} ${h}`} className="absolute top-0 left-0">
      {frame === 'don' && rect(1.5, 1.2, 5)}
      {frame === 'doi' && (
        <>
          {rect(1.2, 1.2, 0)}
          {rect(3.2, 0.4, 0)}
        </>
      )}
      {frame === 'sao' && (
        <>
          {rect(4, 0.6, 3)}
          {[
            [5, 5],
            [w - 5, 5],
            [5, h - 5],
            [w - 5, h - 5],
          ].map(([x, y]) => (
            <path key={`${x}-${y}`} d={star} transform={`translate(${x} ${y})`} fill={color} />
          ))}
        </>
      )}
      {frame === 'cham' && rect(2, 1.8, 4, '0.1 3.6')}
    </svg>
  );
}

/** Một dòng "Nhãn: giá trị" hoặc dòng chấm để tự viết. */
function Field({ label, value, w, h, factor, strong }: { label: string; value: string; w: number; h: number; factor: number; strong?: boolean }) {
  const size = Math.min(h * 0.62, 4.6);
  const labelW = size * label.length * 0.62;
  // Giá trị luôn nằm trọn một dòng: tên dài thì thu nhỏ chữ.
  const fit = (w - labelW - 2) / (Math.max(0.1, textWidthEm(value)) * factor * 1.1);
  const valueSize = Math.min(h * 0.7, strong ? 6.5 : 4.6, fit);
  return (
    <div className="flex items-end gap-[1.5mm] whitespace-nowrap" style={{ height: `${h}mm`, lineHeight: 1.2 }}>
      <span style={{ fontSize: `${size}mm` }}>{label}</span>
      <span
        className="flex-1 overflow-hidden border-b border-dotted border-black text-center font-bold"
        style={{ fontSize: `${value ? valueSize : size}mm`, minHeight: `${size * 1.2}mm` }}
      >
        {value}
      </span>
    </div>
  );
}

function Centered({ text, w, h, max, factor }: { text: string; w: number; h: number; max: number; factor: number }) {
  const fitted = fitText(text, w, h, { max, min: 2, factor });
  return (
    <div className="flex flex-col items-center justify-center text-center font-bold" style={{ height: `${h}mm`, fontSize: `${fitted.size}mm`, lineHeight: 1.25 }}>
      {text &&
        fitted.lines.map((line, i) => (
          <span key={i} className="whitespace-nowrap">
            {line}
          </span>
        ))}
    </div>
  );
}

/** Thẻ để bàn: nửa trên quay ngược để gấp đôi dựng đứng, hai mặt đều đọc được. */
function DeskCard({ name, line, frame, color, factor }: { name: string; line: string; frame: Frame; color: string; factor: number }) {
  const w = 184;
  const h = 132;
  const face = h / 2;
  const fitted = fitText(name, w - 26, 30, { max: 22, min: 5, factor, leading: 1.2 });
  const content = (
    <>
      {name ? (
        <text x={w / 2} y={face / 2 + (line ? 2 : 6)} textAnchor="middle" fontSize={fitted.size} fontWeight="700" fill="#000">
          {fitted.lines.join(' ')}
        </text>
      ) : (
        <path d={`M30 ${face / 2 + 6}H${w - 30}`} fill="none" stroke="#000" strokeWidth="0.3" strokeDasharray="0.4 1.2" />
      )}
      {line && (
        <text x={w / 2} y={face - 11} textAnchor="middle" fontSize="6" fill={color}>
          {line}
        </text>
      )}
    </>
  );
  return (
    <svg data-item data-card width={`${w}mm`} height={`${h}mm`} viewBox={`0 0 ${w} ${h}`}>
      <rect x="0.3" y="0.3" width={w - 0.6} height={h - 0.6} fill="none" stroke="#000" strokeWidth="0.3" />
      <path d={`M0 ${face}H${w}`} stroke="#000" strokeWidth="0.3" strokeDasharray="2 2" />
      {[face + 3, 3].map((y) => (
        <rect key={y} x="3" y={y} width={w - 6} height={face - 6} rx={frame === 'doi' ? 0 : 5} fill="none" stroke={color} strokeWidth={frame === 'cham' ? 1.8 : 1.2} strokeDasharray={frame === 'cham' ? '0.1 3.6' : undefined} strokeLinecap="round" />
      ))}
      <g transform={`translate(0 ${face})`}>{content}</g>
      <g transform={`rotate(180 ${w / 2} ${face / 2})`}>{content}</g>
    </svg>
  );
}

export default function NhanVo({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const kind = oneOf(options.kind, ['nhan', 'the'] as const, 'nhan');
  const perPage = oneOf(options.perPage, [6, 8, 10, 12], 8);
  const frame = oneOf(options.frame, FRAMES.map((f) => f.id), 'doi');
  const blankPages = intIn(options.blankPages, 1, 10, 1);
  const students = parseStudentList(options.students).slice(0, MAX_STUDENTS);
  const size = kind === 'nhan' ? perPage : 2;
  const names = students.length ? students : Array<string>(size * blankPages).fill('');
  const factor = fontFactor(getPrintFont(options.font));
  const labelW = 91;
  const labelH = Math.floor((270 / (perPage / 2)) * 10) / 10 - 3;

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      options={[
        {
          title: 'Loại và mẫu',
          content: (
            <>
              <SelectField
                label="Loại"
                value={kind}
                options={[
                  { value: 'nhan', label: 'Nhãn vở' },
                  { value: 'the', label: 'Thẻ tên để bàn (gấp đôi)' },
                ]}
                onChange={(value) => patch({ kind: value })}
              />
              {kind === 'nhan' && (
                <SelectField label="Số nhãn mỗi trang" value={String(perPage)} options={[6, 8, 10, 12].map((n) => ({ value: String(n), label: `${n} nhãn` }))} onChange={(value) => patch({ perPage: Number(value) })} />
              )}
              <SelectField label="Khung" value={frame} options={FRAMES.map((f) => ({ value: f.id, label: f.name }))} onChange={(value) => patch({ frame: value })} />
              <ColorField label="Màu khung" value={options.color} onChange={(color) => patch({ color })} />
            </>
          ),
        },
        {
          title: 'Nội dung',
          content: (
            <>
              <TextField label="Trường" value={options.school} maxLength={MAX_HEADING_LENGTH} onChange={(school) => patch({ school })} />
              <TextField label="Lớp" value={options.className} maxLength={20} onChange={(className) => patch({ className })} />
              {kind === 'nhan' && (
                <>
                  <TextField label="Môn" value={options.subject} maxLength={30} onChange={(subject) => patch({ subject })} />
                  <TextField label="Năm học" value={options.year} maxLength={20} onChange={(year) => patch({ year })} />
                </>
              )}
              <SelectField label="Font chữ" value={options.font} options={PRINT_FONTS.map((f) => ({ value: f.id, label: f.label }))} onChange={(font) => patch({ font })} />
            </>
          ),
        },
        {
          title: 'Danh sách học sinh',
          content: (
            <>
              <StudentListInput value={options.students} onChange={(text) => patch({ students: text })} />
              {students.length === 0 && (
                <NumberField label="Số trang để trống tên" value={blankPages} min={1} max={10} onChange={(v) => patch({ blankPages: v })} />
              )}
            </>
          ),
        },
      ]}
    >
      {paginate(names, size).map((page, p) => (
        <A4Page key={p}>
          {kind === 'nhan' ? (
            <div className="grid grid-cols-2 gap-x-[4mm] gap-y-[3mm]">
              {page.map((name, i) => {
                // Chừa chỗ cho hoa văn ở góc.
                const inner = labelW - 20;
                const row = (labelH - 12) / 5;
                return (
                  <section data-item data-card key={i} className="relative overflow-hidden" style={{ width: `${labelW}mm`, height: `${labelH}mm` }}>
                    <FrameArt frame={frame} color={options.color} w={labelW} h={labelH} />
                    <div className="absolute" style={{ left: '10mm', top: '5mm', width: `${inner}mm` }}>
                      <div style={{ color: options.color }}>
                        <Centered text={options.school.toLocaleUpperCase('vi')} w={inner} h={row} max={3.8} factor={factor} />
                      </div>
                      {/* Tên in sẵn chiếm cả dòng cho chữ to; chưa có tên thì để dòng viết. */}
                      <Field label={name ? '' : 'Họ tên:'} value={name} w={inner} h={row * 1.35} factor={factor} strong />
                      <Field label="Lớp:" value={options.className} w={inner} h={row * 0.9} factor={factor} />
                      <Field label="Môn:" value={options.subject} w={inner} h={row * 0.9} factor={factor} />
                      <Field label="Năm học:" value={options.year} w={inner} h={row * 0.85} factor={factor} />
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-[6mm]">
              {page.map((name, i) => (
                <DeskCard
                  key={i}
                  name={name}
                  line={[options.className && `Lớp ${options.className}`, options.school].filter(Boolean).join(' · ')}
                  frame={frame}
                  color={options.color}
                  factor={factor}
                />
              ))}
            </div>
          )}
        </A4Page>
      ))}
    </ToolLayout>
  );
}
