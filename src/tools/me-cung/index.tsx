import { useMemo } from 'react';
import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { NumberField, SelectField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { Bee, Flower } from '@/core/art/HoaOng';
import { intIn, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { AnswerGrids, ANSWER_GRID_MM } from '@/core/print/AnswerGrids';
import { bodyHeights, BODY_WIDTH_MM } from '@/core/print/BlockPages';
import { FitLine } from '@/core/print/FitLine';
import { getPrintFont } from '@/core/print/fonts';
import { SheetHeader } from '@/core/print/SheetHeader';
import { deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { circleMaze, mathMaze, squareMaze, type Maze, type Point } from './maze';

const SHAPES = ['vuong', 'tron', 'phep-tinh'] as const;
type Shape = (typeof SHAPES)[number];

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  shape: 'vuong' as Shape,
  size: 12,
  range: 20,
  mathSize: '4x6' as MathSize,
};

/** Cột × hàng của mê cung phép tính; lớn hơn thì phép tính không còn đọc được. */
const MATH_SIZES = ['3x5', '4x6', '5x8'] as const;
type MathSize = (typeof MATH_SIZES)[number];

const line = (points: Point[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(3)} ${y.toFixed(3)}`).join(' ');

function MazeSvg({ maze, side, answer = false }: { maze: Maze; side: number; answer?: boolean }) {
  const unit = side / maze.width;
  const icon = Math.min(maze.start[1] * 2, 14 / unit);
  return (
    <svg width={`${side}mm`} height={`${side}mm`} viewBox={`0 0 ${maze.width} ${maze.height}`} className="mx-auto block">
      {maze.walls.map((points, i) => (
        <path key={i} d={line(points)} fill="none" stroke="#000" strokeWidth={0.5 / unit} strokeLinecap="round" />
      ))}
      <Bee x={maze.start[0]} y={maze.start[1]} size={icon} />
      <Flower x={maze.goal[0]} y={maze.goal[1]} size={Math.min(icon, 1.8)} color="#f7a8c4" />
      {answer && <path d={line(maze.path)} fill="none" stroke="#d6336c" strokeWidth={0.6 / unit} strokeLinejoin="round" />}
    </svg>
  );
}

function MathGrid({ data, columns, width, cellHeight, answer = false }: { data: ReturnType<typeof mathMaze>; columns: number; width: number; cellHeight: number; answer?: boolean }) {
  const cell = width / columns;
  return (
    <div className="mx-auto grid border-t border-l border-black" style={{ width: `${width}mm`, gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {data.cells.map(({ text, correct }, i) => (
        <div
          key={i}
          className="flex items-center justify-center border-r border-b border-black"
          style={{ height: `${cellHeight}mm`, background: answer && correct ? '#f7c8d8' : undefined }}
        >
          <FitLine text={text} width={cell - 4} size={answer ? 3.2 : 6} />
        </div>
      ))}
    </div>
  );
}

export default function MeCung({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const shape = oneOf(options.shape, SHAPES, 'vuong');
  const size = intIn(options.size, 5, 30, 12);
  const range = oneOf(options.range, [10, 20, 100] as const, 20);
  const font = getPrintFont(options.font);
  const mathSize = oneOf(options.mathSize, MATH_SIZES, '4x6');
  const [columns, rows] = mathSize.split('x').map(Number) as [number, number];

  const sheets = useMemo(
    () =>
      sheetNames(options).map((studentName, index) => {
        const seed = deriveSeed(options.seed, index);
        return shape === 'phep-tinh'
          ? { studentName, math: mathMaze(columns, rows, range, seed) }
          : { studentName, maze: shape === 'tron' ? circleMaze(size, seed) : squareMaze(size, seed) };
      }),
    [options.students, options.copies, options.seed, shape, size, range, mathSize],
  );

  const fallbackTitle = shape === 'phep-tinh' ? 'Mê cung phép tính' : 'Giúp ong tìm đến hoa';
  const title = options.title.trim() || fallbackTitle;
  const header = { title, school: options.school, showNameLine: options.showNameLine };
  const { first } = bodyHeights(header, options.largeText, font);
  const side = Math.min(BODY_WIDTH_MM, first - 12);

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      seed={{ value: options.seed, onChange: (seed) => patch({ seed }) }}
      answerKey={{ checked: options.answerKey, onChange: (answerKey) => patch({ answerKey }) }}
      options={[
        {
          title: 'Mê cung',
          content: (
            <>
              <SelectField
                label="Kiểu"
                value={shape}
                options={[
                  { value: 'vuong', label: 'Hình vuông' },
                  { value: 'tron', label: 'Hình tròn' },
                  { value: 'phep-tinh', label: 'Phép tính' },
                ]}
                onChange={(value) => patch({ shape: value })}
              />
              {shape === 'phep-tinh' ? (
                <>
                <SelectField
                  label="Kích thước (cột × hàng)"
                  value={mathSize}
                  options={MATH_SIZES.map((s) => ({ value: s, label: s.replace('x', ' × ') }))}
                  onChange={(value) => patch({ mathSize: value })}
                />
                <SelectField
                  label="Phạm vi"
                  value={String(range)}
                  options={[10, 20, 100].map((r) => ({ value: String(r), label: `Cộng, trừ trong ${r}` }))}
                  onChange={(value) => patch({ range: Number(value) })}
                />
                </>
              ) : (
                <NumberField label="Kích thước (số ô mỗi chiều)" value={size} min={5} max={30} onChange={(value) => patch({ size: value })} />
              )}
            </>
          ),
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
        { title: 'Đầu phiếu', content: <HeaderFields value={options} onChange={patch} defaultTitle={fallbackTitle} /> },
        { title: 'Số phiếu và học sinh', content: <SheetCountFields value={options} onChange={patch} /> },
      ]}
    >
      {sheets.map((sheet, index) => (
        <A4Page key={index} large={options.largeText}>
          <SheetHeader {...header} studentName={sheet.studentName} />
          {sheet.math ? (
            <>
              <p className="mb-[3mm] text-center" style={{ fontSize: '4mm' }}>
                Tô màu đường đi qua các phép tính đúng: từ ô góc trên trái đến ô góc dưới phải.
              </p>
              <MathGrid data={sheet.math} columns={columns} width={BODY_WIDTH_MM} cellHeight={Math.min(30, (first - 24) / rows)} />
            </>
          ) : (
            <MazeSvg maze={sheet.maze!} side={side} />
          )}
        </A4Page>
      ))}
      {options.answerKey && (
        <AnswerGrids
          title={title}
          seed={options.seed}
          blocks={sheets.map((sheet, index) => ({
            label: `Phiếu ${index + 1}${sheet.studentName ? ` · ${sheet.studentName}` : ''}`,
            content: sheet.math ? (
              <MathGrid data={sheet.math} columns={columns} width={ANSWER_GRID_MM.width} cellHeight={Math.min(13, 78 / rows)} answer />
            ) : (
              <MazeSvg maze={sheet.maze!} side={ANSWER_GRID_MM.width} answer />
            ),
          }))}
        />
      )}
    </ToolLayout>
  );
}
