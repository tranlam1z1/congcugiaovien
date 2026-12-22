import { useMemo } from 'react';
import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { NumberField, SelectField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { useBank } from '@/core/bank';
import { intIn, oneOf } from '@/core/options';
import { AnswerPages } from '@/core/print/AnswerPages';
import { BlockPages, bodyHeights, BODY_WIDTH_MM, packBlocks, type Block, type HeaderOptions } from '@/core/print/BlockPages';
import { FitLine } from '@/core/print/FitLine';
import { getPrintFont, type PrintFont } from '@/core/print/fonts';
import { textMetrics, wrapText } from '@/core/print/wrap';
import { createRng, deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { piecesOf, scramble } from '../phieu-ghep-hinh-cau/pieces';
import { TOPICS, type Group } from '../phieu-luyen-tu-va-cau/bank';
import { answersOf, exerciseBlocks } from '../phieu-luyen-tu-va-cau/blocks';
import { generate as languageExercises, wordList, type Kind } from '../phieu-luyen-tu-va-cau/generator';
import { answerOf as problemAnswer } from '../toan-loi-van-lop-1-3/generator';
import type { Fraction, Part } from '../phieu-toan-lop-4-5/generator';
import { grade1Language, parseWordKinds, weeklyMath, WEEKS, withBlank, WRITING, type WeekGrade } from './plan';

type Sheet = { math: Block[]; language: Block[]; answers: string[] };

function build(grade: WeekGrade, week: number, seed: number, large: boolean, font: PrintFont, trim: number, wordKinds: string): Sheet {
  const { em, line, factor } = textMetrics(large, font);
  const row = line * 1.3;
  const maxEm = BODY_WIDTH_MM / (em * factor * 1.08);
  const answers: string[] = [];

  const text = (content: string, bold = false, keepWithNext = false): Block => {
    const lines = wrapText(content, maxEm);
    return {
      keepWithNext,
      height: lines.length * line + 2,
      node: lines.map((t, i) => (
        <p key={i} className={`whitespace-nowrap ${bold ? 'font-bold' : ''}`}>
          {t}
        </p>
      )),
    };
  };
  const dotted = (label = ''): Block => ({
    height: row,
    node: (
      <p className="flex items-end gap-[2mm] whitespace-nowrap" style={{ height: `${row}mm` }}>
        {label}
        <span className="mb-[1.5mm] flex-1 border-b border-dotted border-black" />
      </p>
    ),
  });
  const grid = (items: React.ReactNode[], columns: number, height: number): Block[] =>
    Array.from({ length: Math.ceil(items.length / columns) }, (_, i) => ({
      height,
      node: (
        <div className="grid items-center" style={{ height: `${height}mm`, gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {items.slice(i * columns, (i + 1) * columns).map((item, j) => (
            <div key={j}>{item}</div>
          ))}
        </div>
      ),
    }));
  const cell = (content: string, columns: number) => (
    <FitLine text={content} width={BODY_WIDTH_MM / columns - 3} size={em} factor={factor} />
  );
  const gap: Block = { height: 3, node: null };
  let number = 0;
  const heading = (content: string) => text(`Bài ${++number}. ${content}`, true, true);

  // Toán
  const data = weeklyMath(grade, week, seed, parseWordKinds(wordKinds));
  if (trim >= 2) {
    data.problems = data.problems.slice(0, 1);
    data.calculations = data.calculations.slice(0, 9);
    data.comparisons = data.comparisons.slice(0, 3);
    data.sections = data.sections.map((s) => ({ ...s, questions: s.questions.slice(0, 2) }));
  }
  // Font viết tay cỡ to có dòng rất cao: bỏ bớt cả bài.
  if (trim >= 4) {
    data.calculations = data.calculations.slice(0, 6);
    data.comparisons = [];
    data.sections = data.sections.slice(0, 1);
  }
  /** Số dòng viết, bớt dần khi trang chật. */
  const lines = (full: number) => Math.max(1, full - trim);
  const math: Block[] = [text('Toán', true, true)];
  if (data.calculations.length) {
    math.push(heading('Tính:'));
    math.push(
      ...grid(
        data.calculations.map((q) =>
          q.kind === 'calc' ? cell(`${q.a} ${{ add: '+', sub: '−', mul: '×', div: ':' }[q.op]} ${q.b} = ……`, 3) : null,
        ),
        3,
        row,
      ),
      gap,
    );
    answers.push(`Bài ${number}: ${data.calculations.map((q) => (q.kind === 'calc' ? q.result : '')).join('; ')}`);
  }
  if (data.comparisons.length) {
    math.push(heading('Điền dấu >, <, = vào chỗ chấm:'));
    math.push(
      ...grid(
        data.comparisons.map((q) => (q.kind === 'compare' ? cell(`${q.left as number} …… ${q.right}`, 3) : null)),
        3,
        row,
      ),
      gap,
    );
    answers.push(`Bài ${number}: ${data.comparisons.map((q) => (q.kind === 'compare' ? q.sign : '')).join('  ')}`);
  }
  const fraction = ({ n, d }: Fraction) => (
    <span className="inline-flex flex-col items-center align-middle leading-tight">
      <span className="px-[1mm]">{n}</span>
      <span className="border-t border-black px-[1mm]">{d}</span>
    </span>
  );
  const parts = (list: Part[]) =>
    list.every((p) => typeof p === 'string') ? (
      cell(withBlank(list.join('')), 2)
    ) : (
      <p className="whitespace-pre">
        {list.map((p, i) => (typeof p === 'string' ? <span key={i}>{p}</span> : <span key={i}>{fraction(p)}</span>))}
      </p>
    );
  for (const section of data.sections) {
    const fractions = section.questions.some((q) => q.parts.some((p) => typeof p !== 'string'));
    const instruction = { 'cong-tru': 'Tính:', nhan: 'Tính:', chia: 'Tính:', 'don-vi': 'Viết số vào chỗ chấm:', 'rut-gon': 'Rút gọn phân số:', 'quy-dong': 'Quy đồng mẫu số:', 'phan-so': 'Tính:', 'tim-x': 'Tìm x:' } as Record<string, string>;
    math.push(heading(instruction[section.kind] ?? 'Tính:'));
    math.push(...grid(section.questions.map((q) => parts(q.parts)), 2, fractions ? row * 1.7 : row * 1.3), gap);
    answers.push(`Bài ${number}: ${section.questions.map((q) => q.answer).join('; ')}`);
  }
  for (const problem of data.problems) {
    math.push({ ...text(`Bài ${++number}. ${problem.text}`), keepWithNext: true });
    math.push({ ...text('Bài giải'), keepWithNext: true }, ...Array.from({ length: lines(3) }, () => dotted()), dotted('Đáp số:'), gap);
    answers.push(`Bài ${number}: ${problemAnswer(problem)}`);
  }

  // Tiếng Việt
  number = 0;
  const rng = createRng(seed ^ 0x5eed);
  const language: Block[] = [text('Tiếng Việt', true, true)];
  if (grade === 1) {
    const level = grade1Language(week);
    const spelling = rng.shuffle(level.spelling).slice(0, trim >= 4 ? 6 : 9);
    language.push(heading(`Điền ${level.letters} vào chỗ chấm:`));
    language.push(...grid(spelling.map(([word]) => cell(word, 3)), 3, row * 1.2), gap);
    answers.push(`Tiếng Việt bài ${number}: ${spelling.map(([word, letter]) => word.replace('…', letter)).join('; ')}`);
    const sentences = rng.shuffle(level.sentences).slice(0, trim >= 2 ? 2 : 3);
    language.push(heading('Sắp xếp các từ thành câu rồi viết lại:'));
    for (const sentence of sentences) {
      const mixed = scramble(piecesOf(sentence.slice(0, -1)), rng.int(1, 1e9));
      language.push({ ...text(mixed.join('  /  ')), keepWithNext: true }, dotted());
    }
    language.push(gap);
    answers.push(`Tiếng Việt bài ${number}: ${sentences.join(' ')}`);
    if (trim < 4) language.push(heading('Chép lại câu sau:'), text(rng.pick(level.sentences)), ...Array.from({ length: lines(3) }, () => dotted()));
  } else {
    const kinds: Kind[] =
      grade === 2 ? ['tu-loai', 'dau-cau', 'trai-nghia', 'mau-cau'] : ['tu-loai', 'dau-cau', 'trai-nghia', 'mau-cau', 'dong-nghia'];
    const chosen = [kinds[week % kinds.length]!, kinds[(week + 1) % kinds.length]!].slice(0, trim >= 3 ? 1 : 2);
    const topics = Object.values(TOPICS);
    const words = topics[week % topics.length]!.words;
    const lists = Object.fromEntries(Object.entries(words).map(([g, list]) => [g, wordList(list)])) as Record<Group, string[]>;
    for (const exercise of languageExercises(chosen, lists, trim ? 3 : 4, rng.int(1, 1e9))) {
      language.push(...exerciseBlocks(exercise, ++number, large, font));
      answers.push(...wrapText(answersOf(exercise, number).map((a) => a.replace(/^Bài \d+( –|:) /, '')).join('; '), 70).map((a) => `Tiếng Việt bài ${number}: ${a}`));
    }
    if (trim >= 5) {
      // Chỉ giữ bài luyện từ và câu.
    } else if (grade >= 3) {
      language.push(heading('Viết đoạn văn (4–5 câu).'), { ...text(`Gợi ý: ${WRITING[(week - 1) % WRITING.length]}`), keepWithNext: true });
      for (let i = 0; i < lines(6); i++) language.push(dotted());
    } else {
      language.push(heading('Viết 2–3 câu về một bạn trong lớp em.'));
      for (let i = 0; i < lines(3); i++) language.push(dotted());
    }
  }
  // Dòng đáp án dài được ngắt sẵn cho vừa một cột.
  return { math, language, answers: answers.flatMap((a) => wrapText(a, 48)) };
}

/** Mỗi môn phải gọn trong một trang: bớt nội dung đến khi vừa. */
function fitted(grade: WeekGrade, week: number, seed: number, large: boolean, font: PrintFont, header: HeaderOptions, wordKinds: string) {
  const { first, rest } = bodyHeights(header, large, font);
  for (let trim = 0; ; trim++) {
    const sheet = build(grade, week, seed, large, font, trim, wordKinds);
    const fits = [sheet.math, sheet.language].every((blocks) => packBlocks(blocks, first, rest).length === 1);
    if (fits || trim >= 5) return sheet;
  }
}

const DEFAULTS = { ...COMMON_DEFAULTS, grade: 0, week: 1 };

export default function Weekly({ tool, grades }: { tool: ToolMeta; grades: readonly [WeekGrade, WeekGrade] }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const grade = oneOf(options.grade, grades, grades[0]);
  const week = intIn(options.week, 1, WEEKS, 1);
  const font = getPrintFont(options.font);

  const fallbackTitle = `Phiếu cuối tuần ${week} – Lớp ${grade}`;
  const title = options.title.trim() || fallbackTitle;
  const header = { title, school: options.school, showNameLine: options.showNameLine };

  const wordKinds = useBank('cuoi-tuan').find((row) => row.group === `${grade}-${week}`)?.text ?? '';
  const sheets = useMemo(
    () =>
      sheetNames(options).map((studentName, index) => ({
        studentName,
        ...fitted(grade, week, deriveSeed(options.seed + week * 101 + grade, index), options.largeText, font, header, wordKinds),
      })),
    [options.students, options.copies, options.seed, options.largeText, font, grade, week, title, options.school, options.showNameLine, wordKinds],
  );

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      seed={{ value: options.seed, onChange: (seed) => patch({ seed }) }}
      answerKey={{ checked: options.answerKey, onChange: (answerKey) => patch({ answerKey }) }}
      options={[
        {
          title: 'Lớp và tuần',
          content: (
            <>
              <SelectField
                label="Lớp"
                value={String(grade)}
                options={grades.map((g) => ({ value: String(g), label: `Lớp ${g}` }))}
                onChange={(value) => patch({ grade: Number(value) })}
              />
              <NumberField label="Tuần học" value={week} min={1} max={WEEKS} onChange={(value) => patch({ week: value })} />
            </>
          ),
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
        { title: 'Đầu phiếu', content: <HeaderFields value={options} onChange={patch} defaultTitle={fallbackTitle} /> },
        { title: 'Số phiếu và học sinh', content: <SheetCountFields value={options} onChange={patch} /> },
      ]}
    >
      {sheets.map((sheet, index) => (
        <div key={index} className="contents">
          <BlockPages blocks={sheet.math} header={header} studentName={sheet.studentName} large={options.largeText} font={font} />
          <BlockPages blocks={sheet.language} header={header} studentName={sheet.studentName} large={options.largeText} font={font} />
        </div>
      ))}
      {options.answerKey && (
        <AnswerPages
          title={title}
          seed={options.seed}
          columns={1}
          blocks={sheets.map((sheet, index) => ({
            label: `Phiếu ${index + 1}${sheet.studentName ? ` · ${sheet.studentName}` : ''}`,
            answers: sheet.answers,
          }))}
        />
      )}
    </ToolLayout>
  );
}
