import { useMemo } from 'react';
import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { CheckboxField, NumberField, SelectField, TextAreaField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { getPrintFont } from '@/core/print/fonts';
import { deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { PuzzleAnswerPages, PuzzlePages, type Sheet } from './Pages';
import {
  makeCrossword,
  makeWordSearch,
  MAX_SIZE,
  MAX_WORDS,
  MIN_SIZE,
  parseWords,
  type Kind,
  type Level,
} from './puzzle';

const SAMPLE = [
  'con mèo | Con vật kêu meo meo, thích bắt chuột',
  'quả táo | Quả tròn, vỏ đỏ, ăn giòn',
  'trường học | Nơi em đến học mỗi ngày',
  'bút chì | Dùng để viết, tẩy được',
  'cái cặp | Đựng sách vở mang đến lớp',
  'hoa hồng | Loài hoa thơm có gai',
  'mặt trời | Chiếu sáng vào ban ngày',
  'bảng | Thầy cô viết phấn lên đây',
].join('\n');

const PUZZLE_DEFAULTS = {
  kind: 'tim-tu' as Kind,
  words: SAMPLE,
  size: 12,
  level: 'vua' as Level,
  keepMarks: true,
  showList: true,
};

const DEFAULTS = { ...COMMON_DEFAULTS, ...PUZZLE_DEFAULTS };

const KIND_OPTIONS: { value: Kind; label: string }[] = [
  { value: 'tim-tu', label: 'Tìm từ ẩn' },
  { value: 'o-chu', label: 'Ô chữ có gợi ý' },
];

const LEVEL_OPTIONS: { value: Level; label: string }[] = [
  { value: 'de', label: 'Dễ: ngang, dọc' },
  { value: 'vua', label: 'Vừa: thêm chéo' },
  { value: 'kho', label: 'Khó: mọi hướng, cả ngược' },
];

const clampSize = (size: number) =>
  Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(size) || MIN_SIZE));

export default function OChuTimTu({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const kind: Kind = options.kind === 'o-chu' ? 'o-chu' : 'tim-tu';
  const level: Level = LEVEL_OPTIONS.some((l) => l.value === options.level)
    ? options.level
    : 'vua';
  const size = clampSize(options.size);

  const { rejected, sheets, missing } = useMemo(() => {
    const { entries, rejected } = parseWords(options.words, options.keepMarks, size);
    const sheets: Sheet[] = sheetNames(options).map((studentName, index) => {
      const seed = deriveSeed(options.seed, index);
      return kind === 'tim-tu'
        ? { kind, studentName, puzzle: makeWordSearch(entries, size, level, seed) }
        : { kind, studentName, puzzle: makeCrossword(entries, size, seed) };
    });
    const missing = [
      ...new Set(sheets.flatMap((s) => s.puzzle.missing.map((e) => e.display))),
    ];
    return { rejected, sheets, missing };
  }, [options, kind, level, size]);

  const style = { font: getPrintFont(options.font), large: options.largeText };
  const fallbackTitle = kind === 'tim-tu' ? 'Tìm từ ẩn' : 'Giải ô chữ';
  const title = options.title.trim() || fallbackTitle;
  const hasWords = sheets.some((s) =>
    s.kind === 'tim-tu' ? s.puzzle.placed.length > 0 : s.puzzle.words.length > 0,
  );
  const noClue = kind === 'o-chu' && /^[^|\n]*\p{L}[^|\n]*$/mu.test(options.words);

  const problems = [
    !hasWords && 'Chưa có từ nào. Nhập mỗi dòng một từ ở mục “Danh sách từ”.',
    rejected.length > 0 &&
      `Bỏ qua: ${rejected.map((r) => `${r.text} (${r.reason})`).join('; ')}.`,
    missing.length > 0 &&
      `Không xếp được vào lưới${sheets.length > 1 ? ' ở một số phiếu' : ''}: ${missing.join(', ')}. ${
        kind === 'tim-tu'
          ? 'Thử tăng kích thước lưới, chọn độ khó cao hơn hoặc bớt từ.'
          : 'Ô chữ cần từ có chữ cái chung để ghép; thử tăng kích thước lưới hoặc thêm từ.'
      }`,
    noClue && 'Có từ chưa có gợi ý: viết “từ | gợi ý” trên mỗi dòng.',
  ].filter(Boolean);

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      seed={{ value: options.seed, onChange: (seed) => patch({ seed }) }}
      answerKey={{ checked: options.answerKey, onChange: (answerKey) => patch({ answerKey }) }}
      options={[
        {
          title: 'Loại và danh sách từ',
          content: (
            <>
              <SelectField
                label="Loại"
                value={kind}
                options={KIND_OPTIONS}
                onChange={(value) => patch({ kind: value })}
              />
              <TextAreaField
                label="Danh sách từ (mỗi dòng một từ)"
                rows={10}
                value={options.words}
                placeholder={'con mèo | Con vật kêu meo meo'}
                hint={`Viết “từ | gợi ý”. Gợi ý chỉ dùng cho ô chữ. Tối đa ${MAX_WORDS} từ, cụm từ được viết liền trong lưới.`}
                onChange={(words) => patch({ words })}
              />
              <button type="button" className="btn" onClick={() => patch({ words: SAMPLE })}>
                Dùng bộ từ mẫu
              </button>
            </>
          ),
        },
        {
          title: 'Lưới',
          content: (
            <>
              <NumberField
                label="Kích thước lưới (số ô mỗi cạnh)"
                value={size}
                min={MIN_SIZE}
                max={MAX_SIZE}
                hint={kind === 'o-chu' ? 'Ô chữ được cắt gọn theo các từ đã ghép.' : undefined}
                onChange={(value) => patch({ size: value })}
              />
              {kind === 'tim-tu' && (
                <>
                  <SelectField
                    label="Độ khó"
                    value={level}
                    options={LEVEL_OPTIONS}
                    onChange={(value) => patch({ level: value })}
                  />
                  <CheckboxField
                    label="In danh sách từ cần tìm"
                    checked={options.showList}
                    onChange={(showList) => patch({ showList })}
                  />
                </>
              )}
              <CheckboxField
                label="Giữ dấu tiếng Việt trong ô"
                checked={options.keepMarks}
                onChange={(keepMarks) => patch({ keepMarks })}
              />
              <FontFields value={options} onChange={patch} />
            </>
          ),
        },
        {
          title: 'Đầu phiếu',
          content: (
            <HeaderFields value={options} onChange={patch} defaultTitle={fallbackTitle} />
          ),
        },
        {
          title: 'Số phiếu và học sinh',
          content: <SheetCountFields value={options} onChange={patch} />,
        },
      ]}
      actions={
        problems.length > 0 && (
          <div role="status" className="basis-full font-medium text-accent">
            {problems.map((p) => (
              <p key={String(p)}>{p}</p>
            ))}
          </div>
        )
      }
    >
      {hasWords &&
        sheets.map((sheet, index) => (
          <PuzzlePages
            key={index}
            sheet={sheet}
            level={level}
            showList={options.showList}
            style={style}
            title={title}
            school={options.school}
            showNameLine={options.showNameLine}
          />
        ))}
      {hasWords && options.answerKey && (
        <PuzzleAnswerPages sheets={sheets} title={title} seed={options.seed} />
      )}
    </ToolLayout>
  );
}
