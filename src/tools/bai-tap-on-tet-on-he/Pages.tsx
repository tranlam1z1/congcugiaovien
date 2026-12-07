import { A4Page } from '@/core/print/A4Page';
import { BODY_WIDTH_MM, type Block } from '@/core/print/BlockPages';
import { FitLine } from '@/core/print/FitLine';
import type { PrintFont } from '@/core/print/fonts';
import { textMetrics, wrapText } from '@/core/print/wrap';
import { answersOf, exerciseBlocks } from '../phieu-luyen-tu-va-cau/blocks';
import { answerOf } from '../toan-loi-van-lop-1-3/generator';
import type { Day } from './days';

export function dayBlocks(day: Day, large: boolean, font: PrintFont, trim: number) {
  const { em, line, factor } = textMetrics(large, font);
  const row = line * 1.25;
  const maxEm = BODY_WIDTH_MM / (em * factor * 1.08);
  const text = (content: string, bold = false): Block => {
    const lines = wrapText(content, maxEm);
    return {
      keepWithNext: bold,
      height: lines.length * line + 1.5,
      node: lines.map((t, i) => (
        <p key={i} className={`whitespace-nowrap ${bold ? 'font-bold' : ''}`}>
          {t}
        </p>
      )),
    };
  };
  const dotted: Block = {
    height: row,
    node: <div className="border-b border-dotted border-black" style={{ height: `${row - 1.5}mm` }} />,
  };
  const grid = (items: string[], columns: number): Block[] =>
    Array.from({ length: Math.ceil(items.length / columns) }, (_, i) => ({
      height: row,
      node: (
        <div className="grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {items.slice(i * columns, (i + 1) * columns).map((item, j) => (
            <FitLine key={j} text={item} width={BODY_WIDTH_MM / columns - 3} size={em} factor={factor} />
          ))}
        </div>
      ),
    }));

  const calculations = day.calculations.slice(0, trim >= 2 ? 3 : day.calculations.length);
  // Font viết tay cỡ to: bỏ cả bài toán lời văn.
  const withProblem = trim < 4;
  const next = withProblem ? 3 : 2;
  const answers = [`Tính: ${calculations.map((c) => c.answer).join('; ')}`, ...(withProblem ? [answerOf(day.problem)] : [])];
  const long = calculations.some((c) => c.text.length > 18);
  const blocks: Block[] = [
    text('Bài 1. Tính:', true),
    ...grid(calculations.map((c) => c.text), long ? 2 : 3),
    ...(withProblem ? [text(`Bài 2. ${day.problem.text}`), ...Array.from({ length: Math.max(1, 3 - trim) }, () => dotted)] : []),
  ];
  if (day.exercise) {
    // Bỏ khối khoảng cách cuối; đánh số tiếp theo phần Toán.
    blocks.push(...exerciseBlocks(day.exercise, next, large, font).slice(0, -1));
    answers.push(answersOf(day.exercise, next).join('; '));
  } else {
    blocks.push(
      text('Bài 3. Điền c, k, g, gh, ng hoặc ngh:', true),
      ...grid(day.spelling.map(([word]) => word), 3),
      text(`Bài 4. Xếp thành câu: ${day.mixed.join(' / ')}`),
      dotted,
    );
    answers.push(`Bài 3: ${day.spelling.map(([word, letter]) => word.replace('…', letter)).join('; ')}`, `Bài 4: ${day.sentence}`);
  }
  if (trim < 3) {
    blocks.push(text(day.game.title, true), ...grid(day.game.rows.map((r) => r.text), 1));
    answers.push(`Đố vui: ${day.game.rows.map((r) => r.answer).join('; ')}`);
  }
  return { blocks, answers: answers.flatMap((a) => wrapText(a, 48)) };
}

export function CoverPage({ title, school, studentName, grade }: { title: string; school: string; studentName?: string; grade: number }) {
  const line = (text: string, size: number, bold = false) => (
    <FitLine text={text} width={150} size={size} bold={bold} className="text-center" />
  );
  return (
    <A4Page>
      <div className="flex h-full flex-col items-center justify-between border-2 border-black px-[10mm] py-[25mm]">
        <div className="w-full">{school && line(school, 6)}</div>
        <div className="w-full">
          {line(title, 14, true)}
          {line(`Lớp ${grade}`, 9)}
        </div>
        <div className="w-full">{line(`Họ và tên: ${studentName ?? '………………………………'}`, 6)}</div>
      </div>
    </A4Page>
  );
}

export function TrackerPage({ days }: { days: number }) {
  const half = Math.ceil(days / 2);
  const head = ['Ngày', 'Đã làm', 'Phụ huynh ký'];
  const columns = '18mm 22mm 1fr';
  return (
    <A4Page>
      <p className="mb-[6mm] text-center text-[16pt] font-bold">Bảng theo dõi</p>
      <div className="grid grid-cols-2 items-start gap-[8mm]">
        {[0, 1].map((side) => (
          <div key={side} className="border-t border-l border-black text-[11pt]">
            {[null, ...Array.from({ length: side ? days - half : half }, (_, i) => side * half + i + 1)].map((day) => (
              <div key={day ?? 0} className="grid" style={{ gridTemplateColumns: columns, height: '10mm' }}>
                {head.map((label, i) => (
                  <div key={label} className="flex items-center justify-center border-r border-b border-black">
                    <span className={day === null ? 'font-bold' : ''}>{day === null ? label : i === 0 ? day : ''}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </A4Page>
  );
}
