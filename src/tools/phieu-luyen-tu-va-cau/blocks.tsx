import type { Block } from '@/core/print/BlockPages';
import { BODY_WIDTH_MM } from '@/core/print/BlockPages';
import { FitLine } from '@/core/print/FitLine';
import type { PrintFont } from '@/core/print/fonts';
import { textMetrics, wrapText } from '@/core/print/wrap';
import { GROUP_LABEL, GROUPS } from './bank';
import type { Exercise } from './generator';

/** Chữ giữ chỗ khi ngắt dòng, vẽ ra thành ô vuông. */
const BOX = 'MM';

export function exerciseBlocks(exercise: Exercise, number: number, large: boolean, font: PrintFont): Block[] {
  const { em, line, factor } = textMetrics(large, font);
  const maxEm = BODY_WIDTH_MM / (em * factor * 1.06);
  const row = line * 1.3;

  const heading = (text: string): Block => {
    const lines = wrapText(`Bài ${number}. ${text}`, maxEm / 1.04);
    return {
      keepWithNext: true,
      height: lines.length * line + 2,
      node: lines.map((t, i) => (
        <p key={i} className="whitespace-nowrap font-bold">
          {t}
        </p>
      )),
    };
  };

  const textBlock = (text: string, boxes = false): Block => {
    const lines = wrapText(text, maxEm);
    return {
      height: lines.length * row,
      node: lines.map((t, i) => (
        <p key={i} className="whitespace-nowrap" style={{ height: `${row}mm`, lineHeight: `${row}mm` }}>
          {boxes
            ? t.split(BOX).map((part, j) => (
                <span key={j}>
                  {j > 0 && (
                    <span className="mx-[0.5mm] inline-block size-[1.2em] border border-black align-middle" />
                  )}
                  {part}
                </span>
              ))
            : t}
        </p>
      )),
    };
  };

  const writeLine = (label: string): Block => ({
    height: row,
    node: (
      <p className="flex items-end gap-[2mm] whitespace-nowrap" style={{ height: `${row}mm` }}>
        {label}
        <span className="mb-[1.5mm] flex-1 border-b border-dotted border-black" />
      </p>
    ),
  });

  const gap: Block = { height: 4, node: null };

  switch (exercise.kind) {
    case 'tu-loai':
      return [
        heading('Xếp các từ sau vào nhóm thích hợp.'),
        { ...textBlock(exercise.mixed.join(',  ')), keepWithNext: true },
        ...GROUPS.flatMap((group) => [writeLine(`${GROUP_LABEL[group]}:`), writeLine('')]),
        gap,
      ];
    case 'dau-cau':
      return [
        heading('Điền dấu chấm, dấu phẩy, dấu chấm hỏi hoặc dấu chấm than vào ô trống.'),
        ...exercise.sentences.map((s) => textBlock(s.replace(/\[.\]/g, ` ${BOX}`), true)),
        gap,
      ];
    case 'mau-cau':
      return [
        heading('Đặt câu theo mẫu, dùng từ gợi ý.'),
        ...exercise.patterns.flatMap((p) => [
          { ...textBlock(`Mẫu “${p.name}” (ví dụ: ${p.sample}) – Gợi ý: ${p.hint}`), keepWithNext: true },
          writeLine(''),
        ]),
        gap,
      ];
    default: {
      const rows: Block[] = [];
      for (let i = 0; i < exercise.pairs.length; i += 2) {
        rows.push({
          height: row,
          node: (
            <div className="grid grid-cols-2 gap-[8mm]">
              {exercise.pairs.slice(i, i + 2).map(([word]) => (
                <div key={word} className="flex items-end gap-[2mm]" style={{ height: `${row}mm` }}>
                  <FitLine text={`${word} –`} width={55} size={em} factor={factor} />
                  <span className="mb-[1.5mm] flex-1 border-b border-dotted border-black" />
                </div>
              ))}
            </div>
          ),
        });
      }
      const what = exercise.kind === 'trai-nghia' ? 'trái nghĩa' : 'cùng nghĩa (đồng nghĩa)';
      return [heading(`Viết từ ${what} với mỗi từ sau.`), ...rows, gap];
    }
  }
}

export function answersOf(exercise: Exercise, number: number): string[] {
  const label = `Bài ${number}`;
  switch (exercise.kind) {
    case 'tu-loai':
      return GROUPS.flatMap((g) =>
        wrapText(`${label} – ${GROUP_LABEL[g]}: ${exercise.groups[g].join(', ')}`, 40),
      );
    case 'dau-cau':
      return exercise.sentences.map((s) => `${label}: ${s.replace(/\[(.)\]/g, '$1')}`);
    case 'mau-cau':
      return [`${label}: học sinh tự đặt câu đúng mẫu.`];
    default:
      return exercise.pairs.map(([a, b]) => `${label}: ${a} – ${b}`);
  }
}
