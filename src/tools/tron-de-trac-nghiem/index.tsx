import { FileText } from 'lucide-react';
import { useDeferredValue, useMemo, type ReactNode } from 'react';
import { CheckboxField, NumberField, SelectField, TextAreaField, TextField } from '@/components/fields';
import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { StudentListInput } from '@/components/StudentListInput';
import { ToolLayout } from '@/components/ToolLayout';
import { saveFile } from '@/core/download';
import { officeBlocked, useMe } from '@/core/account';
import { DOCX_TYPE } from '@/core/export/docx';
import { intIn, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { AnswerKeyPage } from '@/core/print/AnswerKeyPage';
import { BODY_HEIGHT_MM, BODY_WIDTH_MM, packBlocks, type Block } from '@/core/print/BlockPages';
import { FitLine } from '@/core/print/FitLine';
import { getPrintFont, PRINT_FONTS, type PrintFontId } from '@/core/print/fonts';
import { paginate } from '@/core/print/paper';
import { MAX_HEADING_LENGTH } from '@/core/print/SheetHeader';
import { textWidthEm } from '@/core/print/textWidth';
import { emMm, fontFactor, wrapText } from '@/core/print/wrap';
import { MAX_STUDENTS, parseStudentList } from '@/core/studentList';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { letter, mix, parseExam, type Question, type Version } from './parse';
import { ImportDocx } from './ImportDocx';
import { examDocx, type ExamHeader } from './word';

const SAMPLE = `Câu 1. Thủ đô của Việt Nam là thành phố nào?
A. Đà Nẵng
*B. Hà Nội
C. Huế
D. Cần Thơ

Câu 2. Số nào chia hết cho cả 2 và 5?
*A. 120
B. 125
C. 102
D. 205

Câu 3. Những số nào là số nguyên tố?
*A. 2
*B. 7
C. 9
D. Không có đáp án nào đúng`;

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  text: SAMPLE,
  codes: 4,
  firstCode: 101,
  shuffleQuestions: true,
  shuffleOptions: true,
  duration: 45,
  size: 'vua' as 'vua' | 'lon',
};

const HEADER_MM = 42;
const MAX_QUESTIONS = 200;

function questionBlocks(
  questions: Question[],
  pt: number,
  fontId: PrintFontId,
  pageRoom: number,
): Block[] {
  const font = getPrintFont(fontId);
  const em = emMm(pt) * fontFactor(font);
  // Chữ viết tay nét cao cần dòng thoáng hơn.
  const line = emMm(pt) * (font.leading ? 1.6 : 1.45) * (font.leading ?? 1);
  const width = BODY_WIDTH_MM / em;
  return questions.flatMap((q, index) => {
    const label = `Câu ${index + 1}.`;
    const rows: ReactNode[] = wrapText(`${label}  ${q.stem}`, width / 1.03).map((text, i) =>
      i === 0 ? (
        <>
          <b>{label}</b> {text.slice(label.length).trim()}
        </>
      ) : (
        text
      ),
    );
    const options = q.options.map((o, i) => `${letter(i)}. ${o.text}`);
    const widest = Math.max(0, ...options.map(textWidthEm)) * 1.06;
    const inner = width - 5 / em;
    const columns = widest <= inner / 4 ? 4 : widest <= inner / 2 ? 2 : 1;
    if (columns === 1) {
      for (const option of options) {
        wrapText(option, inner - 5 / em).forEach((text, i) =>
          rows.push(<span style={{ paddingLeft: i ? '10mm' : '5mm' }}>{text}</span>),
        );
      }
    } else {
      for (const group of paginate(options, columns)) {
        rows.push(
          <span
            className="grid pl-[5mm]"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {group.map((option, i) => (
              <span key={i}>{option}</span>
            ))}
          </span>,
        );
      }
    }
    const render = (list: ReactNode[]) =>
      list.map((row, i) => (
        <p key={i} className="whitespace-nowrap" style={{ height: `${line}mm`, lineHeight: `${line}mm` }}>
          {row}
        </p>
      ));
    const height = rows.length * line + 2;
    if (height <= pageRoom) return [{ height, node: render(rows) }];
    // Câu dài hơn cả trang thì cắt theo dòng.
    return rows.map((row) => ({ height: line, node: render([row]) }));
  });
}

function ExamPages({
  version,
  header,
  pt,
  font,
  studentName,
}: {
  studentName?: string;
  version: Version;
  header: ExamHeader;
  pt: number;
  font: PrintFontId;
}) {
  // Chừa 8 mm cuối trang cho số trang.
  const rest = BODY_HEIGHT_MM - 8;
  const pages = packBlocks(
    questionBlocks(version.questions, pt, font, rest - HEADER_MM),
    rest - HEADER_MM,
    rest,
  );
  return pages.map((page, index) => (
    <A4Page key={index}>
      <div style={{ fontSize: `${pt}pt` }}>
        {index === 0 && (
          <header style={{ height: `${HEADER_MM}mm` }}>
            <div className="flex justify-between gap-[4mm]">
              <FitLine text={header.school} width={140} size={emMm(pt)} factor={fontFactor(getPrintFont(font))} bold />
              <p className="shrink-0 border border-black px-[3mm] font-bold">Mã đề: {version.code}</p>
            </div>
            <FitLine text={header.title} width={BODY_WIDTH_MM} size={emMm(pt) * 1.25} factor={fontFactor(getPrintFont(font))} bold className="text-center" />
            <FitLine text={`Thời gian làm bài: ${header.duration} phút (không kể thời gian phát đề)`} width={BODY_WIDTH_MM} size={emMm(pt)} factor={fontFactor(getPrintFont(font))} className="text-center" />
            {header.showNameLine && (
              <p className="sheet-name-line">
                <span>Họ và tên:</span>
                {studentName ? <span className="flex-1 font-bold">{studentName}</span> : <span className="sheet-blank" />}
                <span>Lớp:</span>
                <span className="sheet-blank sheet-blank-short" />
              </p>
            )}
          </header>
        )}
        {page.map((block, i) => (
          <div data-item data-block key={i} style={{ height: `${block.height}mm` }}>
            {block.node}
          </div>
        ))}
      </div>
      <p className="absolute right-[12mm] bottom-[7mm] text-[9pt]">
        Mã đề {version.code} · Trang {index + 1}/{pages.length}
      </p>
    </A4Page>
  ));
}

/** Bảng đáp án mọi mã: tối đa 8 mã một bảng, 36 câu một trang. */
function KeyPages({ versions, title, seed }: { versions: Version[]; title: string; seed: number }) {
  return paginate(versions, 8).flatMap((group, g) =>
    paginate(group[0]!.answers.map((_, i) => i), 36).map((rows, p) => (
      <AnswerKeyPage key={`${g}-${p}`} title={title} seed={seed}>
        <table className="w-full border-collapse text-center text-[10pt]">
          <thead>
            <tr>
              {group.map((v) => (
                <th key={v.code} className="h-[6mm] border border-black" style={{ width: '12.5%' }}>
                  Mã {v.code}
                </th>
              ))}
              {Array.from({ length: 8 - group.length }, (_, i) => (
                <th key={i} style={{ width: '12.5%' }} />
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((q) => (
              <tr key={q}>
                {group.map((v) => (
                  <td key={v.code} className="h-[6mm] border border-black whitespace-nowrap">
                    {q + 1}-{v.answers[q]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </AnswerKeyPage>
    )),
  );
}

export default function TronDe({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const [me] = useMe();
  const codes = intIn(options.codes, 1, 24, 4);
  const firstCode = intIn(options.firstCode, 1, 9999, 101);
  const duration = intIn(options.duration, 5, 180, 45);
  const size = oneOf(options.size, ['vua', 'lon'] as const, 'vua');
  const text = useDeferredValue(String(options.text));
  const exam = useMemo(() => parseExam(text), [text]);
  const questions = exam.questions.slice(0, MAX_QUESTIONS);
  const versions = useMemo(
    () =>
      questions.length
        ? mix(questions, {
            count: codes,
            firstCode,
            seed: options.seed,
            shuffleQuestions: options.shuffleQuestions,
            shuffleOptions: options.shuffleOptions,
          })
        : [],
    [exam, codes, firstCode, options.seed, options.shuffleQuestions, options.shuffleOptions],
  );
  const fallbackTitle = 'ĐỀ KIỂM TRA';
  const header: ExamHeader = {
    school: options.school,
    title: options.title.trim() || fallbackTitle,
    duration,
    showNameLine: options.showNameLine,
  };
  const pt = size === 'lon' ? 14 : 12;
  const students = parseStudentList(options.students).slice(0, MAX_STUDENTS);
  // Có danh sách học sinh: mỗi em một đề, phát lần lượt các mã.
  const sheets: { version: Version; studentName?: string }[] =
    students.length && versions.length
      ? students.map((studentName, i) => ({ version: versions[i % versions.length]!, studentName }))
      : versions.map((version) => ({ version }));

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      seed={{ value: options.seed, onChange: (seed) => patch({ seed }) }}
      answerKey={{ checked: options.answerKey, onChange: (answerKey) => patch({ answerKey }) }}
      actions={
        <button
          type="button"
          className="btn"
          disabled={!versions.length}
          onClick={() => {
            const reason = officeBlocked(me);
            if (reason) return window.alert(reason);
            saveFile(`${tool.slug}.docx`, examDocx(versions, header, options.answerKey), DOCX_TYPE);
          }}
        >
          <FileText aria-hidden className="size-5" />
          Xuất Word
        </button>
      }
      editor={
        <section aria-label="Nội dung đề" className="card flex flex-col gap-2 p-4">
          <ImportDocx onText={(value) => patch({ text: value })} />
          <TextAreaField
            label="Dán đề vào đây"
            rows={12}
            value={options.text}
            hint="Mỗi câu bắt đầu bằng “Câu 1.”, mỗi phương án A. B. C. D. một dòng, đánh * trước đáp án đúng."
            onChange={(value) => patch({ text: value })}
          />
          <p role="status" className="font-semibold">
            Đọc được {exam.questions.length} câu.
            {exam.questions.length > MAX_QUESTIONS && ` Chỉ dùng ${MAX_QUESTIONS} câu đầu.`}
          </p>
          {exam.warnings.length > 0 && (
            <ul role="alert" className="text-accent">
              {exam.warnings.slice(0, 6).map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
              {exam.warnings.length > 6 && <li>Còn {exam.warnings.length - 6} chỗ cần xem lại.</li>}
            </ul>
          )}
        </section>
      }
      options={[
        {
          title: 'Mã đề và đảo',
          content: (
            <>
              <NumberField label="Số mã đề" value={codes} min={1} max={24} onChange={(v) => patch({ codes: v })} />
              <NumberField
                label="Mã đầu tiên"
                hint="Mã này giữ nguyên thứ tự câu và đáp án."
                value={firstCode}
                min={1}
                max={9999}
                onChange={(v) => patch({ firstCode: v })}
              />
              <CheckboxField
                label="Đảo thứ tự câu"
                checked={options.shuffleQuestions}
                onChange={(shuffleQuestions) => patch({ shuffleQuestions })}
              />
              <CheckboxField
                label="Đảo thứ tự đáp án"
                checked={options.shuffleOptions}
                onChange={(shuffleOptions) => patch({ shuffleOptions })}
              />
            </>
          ),
        },
        {
          title: 'Đầu đề',
          content: (
            <>
              <TextField label="Trường" value={options.school} maxLength={MAX_HEADING_LENGTH} onChange={(school) => patch({ school })} />
              <TextField label="Tên bài kiểm tra" value={options.title} placeholder={fallbackTitle} maxLength={MAX_HEADING_LENGTH} onChange={(title) => patch({ title })} />
              <NumberField label="Thời gian (phút)" value={duration} min={5} max={180} onChange={(v) => patch({ duration: v })} />
              <CheckboxField label='Dòng "Họ và tên / Lớp"' checked={options.showNameLine} onChange={(showNameLine) => patch({ showNameLine })} />
            </>
          ),
        },
        {
          title: 'Học sinh',
          content: <StudentListInput value={options.students} onChange={(students) => patch({ students })} />,
        },
        {
          title: 'Chữ',
          content: (
            <>
              <SelectField
                label="Cỡ chữ"
                value={size}
                options={[
                  { value: 'vua', label: 'Vừa (12)' },
                  { value: 'lon', label: 'Lớn (14)' },
                ]}
                onChange={(value) => patch({ size: value })}
              />
              <SelectField
                label="Font chữ"
                value={options.font}
                options={PRINT_FONTS.map((f) => ({ value: f.id, label: f.label }))}
                onChange={(font) => patch({ font })}
              />
            </>
          ),
        },
      ]}
    >
      {sheets.map(({ version, studentName }, i) => (
        <ExamPages key={i} version={version} studentName={studentName} header={header} pt={pt} font={options.font} />
      ))}
      {options.answerKey && versions.length > 0 && (
        <KeyPages versions={versions} title={header.title} seed={options.seed} />
      )}
    </ToolLayout>
  );
}
