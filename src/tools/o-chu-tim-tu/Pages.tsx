import type { ReactNode } from 'react';
import { A4Page } from '@/core/print/A4Page';
import { AnswerKeyPage } from '@/core/print/AnswerKeyPage';
import { getPrintFont } from '@/core/print/fonts';
import { SheetHeader } from '@/core/print/SheetHeader';
import type { Crossword, Kind, Level, WordSearch } from './puzzle';
import { placementCells } from './puzzle';
import {
  crosswordLayout,
  GAP_MM,
  lineHeight,
  wordSearchLayout,
  type Block,
  type ClueSection,
  type Style,
} from './layout';

const BORDER = '0.3mm solid #000';
const HIGHLIGHT = '#cfcfcf';
const MM_TO_PT = 72 / 25.4;

export type Sheet =
  | { kind: 'tim-tu'; studentName?: string; puzzle: WordSearch }
  | { kind: 'o-chu'; studentName?: string; puzzle: Crossword };

const INSTRUCTION: Record<Level, string> = {
  de: 'Tìm và khoanh các từ ẩn trong bảng. Từ nằm theo hàng ngang hoặc cột dọc.',
  vua: 'Tìm và khoanh các từ ẩn trong bảng. Từ nằm ngang, dọc hoặc chéo.',
  kho: 'Tìm và khoanh các từ ẩn trong bảng. Từ nằm theo mọi hướng, kể cả viết ngược.',
};

export const instructionFor = (kind: Kind, level: Level) =>
  kind === 'o-chu' ? 'Đọc gợi ý rồi điền từ vào ô chữ, mỗi ô một chữ cái.' : INSTRUCTION[level];

/** Lưới ô vuông; ô null không vẽ. Viền chung giữa hai ô chỉ vẽ một lần. */
export function PuzzleGrid({
  cells,
  cell,
  letters,
  numbers,
  highlight,
}: {
  cells: (string | null)[][];
  /** Cạnh ô (mm). */
  cell: number;
  letters: boolean;
  numbers?: Map<string, number>;
  highlight?: Set<string>;
}) {
  const columns = cells[0]?.length ?? 0;
  return (
    <div
      data-item
      className="mx-auto grid"
      style={{
        gridTemplateColumns: `repeat(${columns}, ${cell}mm)`,
        gridAutoRows: `${cell}mm`,
        width: `${cell * columns}mm`,
        fontSize: `${cell * 0.6 * MM_TO_PT}pt`,
        lineHeight: 1,
      }}
    >
      {cells.flatMap((row, r) =>
        row.map((value, c) => {
          const key = `${r},${c}`;
          if (value === null) return <div key={key} />;
          const number = numbers?.get(key);
          return (
            <div
              key={key}
              className="relative flex items-center justify-center"
              style={{
                borderRight: BORDER,
                borderBottom: BORDER,
                borderTop: r === 0 || cells[r - 1]![c] === null ? BORDER : undefined,
                borderLeft: c === 0 || row[c - 1] === null ? BORDER : undefined,
                background: highlight?.has(key) ? HIGHLIGHT : undefined,
              }}
            >
              {number !== undefined && (
                <span
                  className="absolute top-[0.3mm] left-[0.6mm]"
                  style={{ fontSize: `${cell * 0.28 * MM_TO_PT}pt` }}
                >
                  {number}
                </span>
              )}
              {letters && <span>{value}</span>}
            </div>
          );
        }),
      )}
    </div>
  );
}

const crosswordNumbers = (puzzle: Crossword) =>
  new Map(puzzle.words.map((w) => [`${w.row},${w.col}`, w.number]));

export function clueSections(puzzle: Crossword): ClueSection[] {
  const text = (across: boolean) =>
    puzzle.words
      .filter((w) => w.across === across)
      .map(
        (w) =>
          `${w.number}. ${w.entry.clue || 'Chưa có gợi ý'} (${w.entry.letters.length} chữ cái)`,
      );
  return [
    { title: 'Hàng ngang', clues: text(true) },
    { title: 'Hàng dọc', clues: text(false) },
  ].filter((s) => s.clues.length);
}

function BlockView({
  block,
  grid,
  columns,
  style,
}: {
  block: Block;
  grid: ReactNode;
  columns: number;
  style: Style;
}) {
  const line = `${lineHeight(style)}mm`;
  switch (block.kind) {
    case 'grid':
      return <div style={{ marginBottom: `${GAP_MM}mm` }}>{grid}</div>;
    case 'words':
      return (
        <ol
          data-item
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            columnGap: `${GAP_MM}mm`,
            height: line,
            lineHeight: line,
          }}
        >
          {block.words.map((word, i) => (
            <li key={word} className="whitespace-nowrap">
              {block.start + i + 1}. {word}
            </li>
          ))}
        </ol>
      );
    case 'heading':
      return (
        <h3 data-item className="font-bold" style={{ lineHeight: line, marginTop: `${GAP_MM / 2}mm` }}>
          {block.text}
        </h3>
      );
    case 'clue':
      return (
        <p data-item style={{ lineHeight: line }}>
          {block.text}
        </p>
      );
  }
}

export function PuzzlePages({
  sheet,
  level,
  showList,
  style,
  title,
  school,
  showNameLine,
}: {
  sheet: Sheet;
  level: Level;
  showList: boolean;
  style: Style;
  title: string;
  school: string;
  showNameLine: boolean;
}) {
  const layout =
    sheet.kind === 'tim-tu'
      ? wordSearchLayout(
          sheet.puzzle.size,
          showList ? sheet.puzzle.placed.map((p) => p.entry.display) : [],
          style,
        )
      : { columns: 1, ...crosswordLayout(sheet.puzzle.width, sheet.puzzle.height, clueSections(sheet.puzzle), style) };
  const grid =
    sheet.kind === 'tim-tu' ? (
      <PuzzleGrid cells={sheet.puzzle.grid} cell={layout.cell} letters />
    ) : (
      <PuzzleGrid
        cells={sheet.puzzle.cells}
        cell={layout.cell}
        letters={false}
        numbers={crosswordNumbers(sheet.puzzle)}
      />
    );

  return layout.pages.map((blocks, page) => (
    <A4Page key={page} large={style.large}>
      {page === 0 ? (
        <>
          <SheetHeader
            title={title}
            school={school}
            showNameLine={showNameLine}
            studentName={sheet.studentName}
          />
          <p className="mb-[3mm] font-bold">{instructionFor(sheet.kind, level)}</p>
        </>
      ) : (
        <p className="sheet-header">
          {sheet.studentName ? `${sheet.studentName} · ` : ''}
          {title} (tiếp theo)
        </p>
      )}
      {blocks.map((block, i) => (
        <BlockView key={i} block={block} grid={grid} columns={layout.columns} style={style} />
      ))}
    </A4Page>
  ));
}

/** Trang đáp án: tìm từ tô nền các ô của từ, ô chữ điền sẵn chữ. Mỗi phiếu một trang. */
export function PuzzleAnswerPages({
  sheets,
  title,
  seed,
}: {
  sheets: Sheet[];
  title: string;
  seed: number;
}) {
  const plain: Style = { font: getPrintFont('be-vietnam-pro'), large: false };
  return sheets.map((sheet, index) => {
    const label = `Phiếu ${index + 1}${sheet.studentName ? ` · ${sheet.studentName}` : ''}`;
    let grid: ReactNode;
    if (sheet.kind === 'tim-tu') {
      const { cell } = wordSearchLayout(sheet.puzzle.size, [], plain);
      const highlight = new Set(
        sheet.puzzle.placed.flatMap((p) => placementCells(p).map(([r, c]) => `${r},${c}`)),
      );
      grid = <PuzzleGrid cells={sheet.puzzle.grid} cell={cell} letters highlight={highlight} />;
    } else {
      const { cell } = crosswordLayout(sheet.puzzle.width, sheet.puzzle.height, [], plain);
      grid = (
        <PuzzleGrid
          cells={sheet.puzzle.cells}
          cell={cell}
          letters
          numbers={crosswordNumbers(sheet.puzzle)}
        />
      );
    }
    return (
      <AnswerKeyPage key={index} title={title} seed={seed}>
        <h3 className="mb-[4mm] font-bold">{label}</h3>
        {grid}
      </AnswerKeyPage>
    );
  });
}
