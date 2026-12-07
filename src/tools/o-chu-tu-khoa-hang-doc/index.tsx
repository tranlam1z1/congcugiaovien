import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { TextAreaField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { AnswerKeyPage } from '@/core/print/AnswerKeyPage';
import { BlockPages, BODY_WIDTH_MM, type Block } from '@/core/print/BlockPages';
import { getPrintFont, type PrintFont } from '@/core/print/fonts';
import { textMetrics, wrapText } from '@/core/print/wrap';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { buildPuzzle, type Puzzle } from './puzzle';
import { Stage } from './Stage';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  keyword: 'KHAI GIẢNG',
  text: [
    'KHĂN QUÀNG | Vật màu đỏ đội viên đeo trên cổ',
    'HỌC SINH | Người đến trường để học',
    'THỜI KHÓA BIỂU | Bảng ghi các môn học trong tuần',
    'SINH HOẠT | Tiết cuối tuần cả lớp cùng nhìn lại việc đã làm',
    'GIÁO VIÊN | Người dạy học',
    'VỞ BÀI TẬP | Cuốn vở để em làm bài',
    'BẢNG ĐEN | Nơi thầy cô viết phấn',
    'BẠN BÈ | Những người cùng học, cùng chơi với em',
    'TRỐNG | Vật phát ra tiếng báo giờ vào lớp',
  ].join('\n'),
};

function Grid({ puzzle, solved }: { puzzle: Puzzle; solved: boolean }) {
  const cell = Math.min(11, (BODY_WIDTH_MM - 12) / puzzle.columns);
  return (
    <div className="mx-auto w-max">
      {puzzle.rows.map((row, r) => (
        <div key={r} className="flex items-center" style={{ height: `${cell}mm` }}>
          <b className="pr-[2mm] text-right" style={{ width: '10mm', fontSize: `${cell * 0.45}mm` }}>
            {r + 1}
          </b>
          <span style={{ width: `${(puzzle.before - row.key) * cell}mm` }} />
          {row.letters.map((letter, c) => (
            <span
              key={c}
              data-cell
              className="flex shrink-0 items-center justify-center border border-black font-bold"
              style={{
                width: `calc(${cell}mm + 1px)`,
                height: `calc(${cell}mm + 1px)`,
                marginRight: '-1px',
                background: c === row.key ? '#ffe08a' : undefined,
                fontSize: `${cell * 0.55}mm`,
                lineHeight: 1,
              }}
            >
              {solved ? letter : ''}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function blocks(puzzle: Puzzle, large: boolean, font: PrintFont): Block[] {
  const { em, line, factor } = textMetrics(large, font);
  const cell = Math.min(11, (BODY_WIDTH_MM - 12) / puzzle.columns);
  return [
    { height: puzzle.rows.length * cell + 6, node: <Grid puzzle={puzzle} solved={false} /> },
    { height: line + 2, keepWithNext: true, node: <p className="font-bold">Câu hỏi hàng ngang:</p> },
    ...puzzle.rows.map((row, i): Block => {
      const lines = wrapText(`${i + 1}. ${row.clue || '………'} (${row.letters.length} chữ cái)`, BODY_WIDTH_MM / (em * factor));
      return {
        height: lines.length * line + 1,
        node: lines.map((text, j) => (
          <p key={j} className="whitespace-nowrap">
            {text}
          </p>
        )),
      };
    }),
    { height: line * 2, node: <p className="pt-[3mm] font-bold">Từ khóa: ……………………………………</p> },
  ];
}

export default function OChuTuKhoa({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const puzzle = buildPuzzle(options.keyword, options.text);
  const font = getPrintFont(options.font);
  const fallbackTitle = 'Ô chữ bí mật';
  const title = options.title.trim() || fallbackTitle;

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      answerKey={{ checked: options.answerKey, onChange: (answerKey) => patch({ answerKey }) }}
      // Đổi nội dung thì chơi lại từ đầu.
      stage={<Stage key={`${options.keyword}\n${options.text}`} title={title} puzzle={puzzle} />}
      editor={
        puzzle.errors.length > 0 && (
          <ul role="alert" className="rounded-lg border-2 border-accent bg-surface p-3">
            {puzzle.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        )
      }
      options={[
        {
          title: 'Từ khóa và hàng ngang',
          content: (
            <>
              <TextField label="Từ khóa hàng dọc" value={options.keyword} maxLength={30} onChange={(keyword) => patch({ keyword })} />
              <TextAreaField
                label="Hàng ngang (đáp án | câu hỏi)"
                rows={10}
                value={options.text}
                hint="Hàng thứ nhất chứa chữ thứ nhất của từ khóa, cứ thế đến hết."
                onChange={(text) => patch({ text })}
              />
            </>
          ),
        },
        {
          title: 'Đầu phiếu',
          content: <HeaderFields value={options} onChange={patch} defaultTitle={fallbackTitle} />,
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
        { title: 'Số phiếu và học sinh', content: <SheetCountFields value={options} onChange={patch} /> },
      ]}
    >
      {puzzle.rows.length > 0 &&
        sheetNames(options).map((studentName, index) => (
          <BlockPages
            key={index}
            blocks={blocks(puzzle, options.largeText, font)}
            header={{ title, school: options.school, showNameLine: options.showNameLine }}
            studentName={studentName}
            large={options.largeText}
            font={font}
          />
        ))}
      {puzzle.rows.length > 0 && options.answerKey && (
        <AnswerKeyPage title={title}>
          <Grid puzzle={puzzle} solved />
          <p className="mt-[5mm] text-center font-bold">Từ khóa: {options.keyword.toLocaleUpperCase('vi')}</p>
        </AnswerKeyPage>
      )}
    </ToolLayout>
  );
}
