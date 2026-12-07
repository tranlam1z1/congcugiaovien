import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { CheckboxField, NumberField, SelectField, TextField } from '@/components/fields';
import { StudentListInput } from '@/components/StudentListInput';
import { ToolLayout } from '@/components/ToolLayout';
import { intIn, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { PRINT_FONTS } from '@/core/print/fonts';
import { paginate } from '@/core/print/paper';
import { MAX_HEADING_LENGTH } from '@/core/print/SheetHeader';
import { MAX_STUDENTS, parseStudentList } from '@/core/studentList';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { AnswerSheet, type SheetConfig } from './AnswerSheet';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  questions: 40,
  choices: 4 as 4 | 5,
  trueFalse: 0,
  short: 0,
  showId: true,
  showCode: true,
  perPage: 1 as 1 | 2 | 4,
};

export default function PhieuTraLoi({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const perPage = oneOf(options.perPage, [1, 2, 4] as const, 1);
  const fallbackTitle = 'PHIẾU TRẢ LỜI TRẮC NGHIỆM';
  const config: SheetConfig = {
    questions: intIn(options.questions, 0, 120, 40),
    choices: oneOf(options.choices, [4, 5] as const, 4),
    trueFalse: intIn(options.trueFalse, 0, 8, 0),
    short: intIn(options.short, 0, 6, 0),
    showId: options.showId,
    showCode: options.showCode,
    title: options.title.trim() || fallbackTitle,
    school: options.school,
  };
  const students = parseStudentList(options.students).slice(0, MAX_STUDENTS);
  // Có danh sách thì mỗi em một phiếu, không thì một tờ gồm các phiếu giống nhau.
  const names: (string | undefined)[] = students.length ? students : Array(perPage).fill(undefined);
  const landscape = perPage === 2;

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      orientation={landscape ? 'landscape' : 'portrait'}
      onReset={reset}
      options={[
        {
          title: 'Câu hỏi',
          content: (
            <>
              <NumberField label="Số câu nhiều lựa chọn" value={config.questions} min={0} max={120} onChange={(questions) => patch({ questions })} />
              <SelectField
                label="Số phương án"
                value={String(config.choices)}
                options={[
                  { value: '4', label: 'A–D' },
                  { value: '5', label: 'A–E' },
                ]}
                onChange={(value) => patch({ choices: Number(value) as 4 | 5 })}
              />
              <NumberField label="Số câu đúng sai" hint="Mỗi câu 4 ý a, b, c, d." value={config.trueFalse} min={0} max={8} onChange={(trueFalse) => patch({ trueFalse })} />
              <NumberField label="Số câu trả lời ngắn" value={config.short} min={0} max={6} onChange={(short) => patch({ short })} />
              <button type="button" className="btn" onClick={() => patch({ questions: 12, choices: 4, trueFalse: 4, short: 6 })}>
                Cấu trúc đề 2025 (môn Toán)
              </button>
            </>
          ),
        },
        {
          title: 'Bố cục',
          content: (
            <>
              <SelectField
                label="Số phiếu mỗi tờ A4"
                value={String(perPage)}
                options={[
                  { value: '1', label: '1 phiếu (A4 dọc)' },
                  { value: '2', label: '2 phiếu (A4 ngang)' },
                  { value: '4', label: '4 phiếu (A4 dọc)' },
                ]}
                onChange={(value) => patch({ perPage: Number(value) as 1 | 2 | 4 })}
              />
              {perPage === 4 && config.questions > 60 && (
                <p role="status">Nhiều câu mà in 4 phiếu mỗi tờ thì ô tô rất nhỏ. Nên in 1 hoặc 2 phiếu.</p>
              )}
              <CheckboxField label="Ô số báo danh" checked={options.showId} onChange={(showId) => patch({ showId })} />
              <CheckboxField label="Ô mã đề" checked={options.showCode} onChange={(showCode) => patch({ showCode })} />
            </>
          ),
        },
        {
          title: 'Đầu phiếu',
          content: (
            <>
              <TextField label="Tiêu đề phiếu" value={options.title} placeholder={fallbackTitle} maxLength={MAX_HEADING_LENGTH} onChange={(title) => patch({ title })} />
              <TextField label="Trường" value={options.school} maxLength={MAX_HEADING_LENGTH} onChange={(school) => patch({ school })} />
              <SelectField label="Font chữ" value={options.font} options={PRINT_FONTS.map((f) => ({ value: f.id, label: f.label }))} onChange={(font) => patch({ font })} />
            </>
          ),
        },
        {
          title: 'In sẵn tên học sinh',
          content: <StudentListInput value={options.students} onChange={(text) => patch({ students: text })} />,
        },
      ]}
    >
      {paginate(names, perPage).map((page, index) => (
        <A4Page key={index} margin={0}>
          <div
            className="grid h-full"
            style={{
              gridTemplateColumns: perPage === 1 ? '1fr' : '1fr 1fr',
              gridTemplateRows: perPage === 4 ? '1fr 1fr' : '1fr',
            }}
          >
            {page.map((name, i) => (
              <div
                data-item
                key={i}
                className={`min-h-0 min-w-0 overflow-hidden p-[10mm] ${
                  perPage > 1 ? 'border-r border-b border-dashed border-black' : ''
                }`}
              >
                <AnswerSheet config={config} studentName={name} />
              </div>
            ))}
          </div>
        </A4Page>
      ))}
    </ToolLayout>
  );
}
