import { useMemo } from 'react';
import { CheckGroup } from '@/components/CheckGroup';
import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { NumberField, SelectField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { NoteHead } from '@/core/art/music';
import { intIn, oneOf, someOf } from '@/core/options';
import { AnswerKeyPage } from '@/core/print/AnswerKeyPage';
import { BlockPages, type Block } from '@/core/print/BlockPages';
import { getPrintFont } from '@/core/print/fonts';
import { paginate } from '@/core/print/paper';
import { deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { BEATS, generate, LABEL, VALUES, type Value } from './generator';

const KINDS = ['vo', 'dien', 'dem'] as const;
type Kind = (typeof KINDS)[number];
const KIND_LABEL: Record<Kind, string> = { vo: 'Vỗ tay theo mẫu', dien: 'Điền nốt còn thiếu', dem: 'Đếm phách' };
const INSTRUCTION: Record<Kind, string> = {
  vo: 'Đọc và vỗ tay theo tiết tấu sau.',
  dien: 'Vẽ nốt hoặc dấu lặng còn thiếu vào khung cho đủ số phách.',
  dem: 'Viết số thứ tự phách dưới mỗi nốt.',
};

const DEFAULTS = { ...COMMON_DEFAULTS, beats: 2, values: ['trang', 'den', 'don'] as Value[], kind: 'vo' as Kind, lines: 5 };
const FALLBACK_TITLE = 'Luyện tiết tấu';
const PER_LINE = 3;
type Measure = ReturnType<typeof generate>[number];

function Note({ value, x }: { value: Value; x: number }) {
  const stem = (at: number) => <line x1={at + 1.8} x2={at + 1.8} y1={13} y2={3} stroke="#000" strokeWidth={0.4} />;
  const head = (at: number, filled: boolean) => <NoteHead x={at} y={13} gap={2.8} filled={filled} />;
  if (value === 'lang') {
    return <path d={`M ${x - 1} 4 L ${x + 1.4} 7 L ${x - 0.8} 9.6 L ${x + 1.4} 12.4 C ${x - 1.8} 11.4 ${x - 1.8} 14 ${x + 0.4} 15`} fill="none" stroke="#000" strokeWidth={0.7} />;
  }
  if (value === 'don') {
    return (
      <g>
        {[x - 2.6, x + 3.4].map((at) => (
          <g key={at}>
            {head(at, true)}
            {stem(at)}
          </g>
        ))}
        <line x1={x - 0.8} x2={x + 5.2} y1={3.4} y2={3.4} stroke="#000" strokeWidth={1.2} />
      </g>
    );
  }
  return (
    <g>
      {head(x, value === 'den')}
      {value !== 'tron' && stem(x)}
    </g>
  );
}

/** Số phách mà một hình nốt chiếm, vd nốt trắng ở đầu ô: "1-2". */
const beatsOf = (start: number, value: Value) =>
  Array.from({ length: BEATS[value] }, (_, i) => start + i + 1).join('-');

/** Một dòng gồm các ô nhịp, bề rộng 186 mm. */
function Line({ measures, beats, kind, answer, first }: { measures: Measure[]; beats: number; kind: Kind; answer?: boolean; first: boolean }) {
  const start = 12;
  const width = (186 - start) / PER_LINE;
  return (
    <svg width="186mm" height="24mm" viewBox="0 0 186 24">
      {first && (
        <g fill="#000">
          <text x={5} y={8} fontSize={8} fontWeight={700} textAnchor="middle">{beats}</text>
          <text x={5} y={16} fontSize={8} fontWeight={700} textAnchor="middle">4</text>
        </g>
      )}
      <line x1={0} x2={186} y1={13} y2={13} stroke="#999999" strokeWidth={0.2} />
      {measures.map((measure, m) => {
        let at = 0;
        const left = start + m * width;
        return (
          <g key={m}>
            <line x1={left + width - 0.2} x2={left + width - 0.2} y1={4} y2={18} stroke="#000" strokeWidth={0.4} />
            {measure.notes.map((value, i) => {
              const x = left + 4 + ((at + BEATS[value] / 2) / beats) * (width - 8) - 2;
              at += BEATS[value];
              const hidden = kind === 'dien' && i === measure.blank && !answer;
              return (
                <g key={i}>
                  {hidden ? <rect x={x - 4} y={2} width={11} height={15} fill="#ffffff" stroke="#000" strokeWidth={0.3} strokeDasharray="1 1" /> : <Note value={value} x={x} />}
                  {kind === 'dem' &&
                    (answer ? (
                      <text x={x} y={22} fontSize={4} textAnchor="middle">{beatsOf(at - BEATS[value], value)}</text>
                    ) : (
                      <line x1={x - 3} x2={x + 4} y1={22} y2={22} stroke="#000" strokeWidth={0.2} strokeDasharray="0.6 0.8" />
                    ))}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

export default function TietTau({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const beats = oneOf(options.beats, [2, 3, 4] as const, 2);
  const values = someOf(options.values, VALUES, DEFAULTS.values);
  const kind = oneOf(options.kind, KINDS, 'vo');
  const lines = intIn(options.lines, 1, 8, 5);
  const sheets = useMemo(
    () =>
      sheetNames(options).map((studentName, index) => {
        const measures = generate(beats, values, lines * PER_LINE, deriveSeed(options.seed, index));
        return { studentName, lines: paginate(measures, PER_LINE) };
      }),
    [options.students, options.copies, options.seed, options.values, beats, lines],
  );
  const title = options.title.trim() || FALLBACK_TITLE;
  const block = (measures: Measure[], i: number): Block => ({ height: 28, node: <Line measures={measures} beats={beats} kind={kind} first={i === 0} /> });
  const answers = sheets.flatMap((sheet, s) => sheet.lines.map((measures, i) => ({ s, i, measures })));

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      seed={{ value: options.seed, onChange: (seed) => patch({ seed }) }}
      answerKey={kind !== 'vo' ? { checked: options.answerKey, onChange: (answerKey) => patch({ answerKey }) } : undefined}
      options={[
        {
          title: 'Tiết tấu',
          content: (
            <>
              <SelectField label="Nhịp" value={String(beats)} options={[2, 3, 4].map((b) => ({ value: String(b), label: `Nhịp ${b}/4` }))} onChange={(value) => patch({ beats: Number(value) })} />
              <CheckGroup label="Hình nốt" value={values} options={VALUES.map((v) => ({ value: v, label: LABEL[v] }))} onChange={(next) => patch({ values: next })} />
              <SelectField label="Dạng bài" value={kind} options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))} onChange={(value) => patch({ kind: value })} />
              <NumberField label="Số dòng" value={lines} min={1} max={8} onChange={(value) => patch({ lines: value })} />
            </>
          ),
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
        { title: 'Đầu phiếu', content: <HeaderFields value={options} onChange={patch} defaultTitle={FALLBACK_TITLE} /> },
        { title: 'Số phiếu và học sinh', content: <SheetCountFields value={options} onChange={patch} /> },
      ]}
    >
      {sheets.map((sheet, index) => (
        <BlockPages
          key={index}
          blocks={[
            { height: 10, keepWithNext: true, node: <p className="font-bold" style={{ fontSize: '4mm' }}>{INSTRUCTION[kind]}</p> },
            ...sheet.lines.map(block),
          ]}
          header={{ title, school: options.school, showNameLine: options.showNameLine }}
          studentName={sheet.studentName}
          large={options.largeText}
          font={getPrintFont(options.font)}
        />
      ))}
      {kind !== 'vo' &&
        options.answerKey &&
        paginate(answers, 8).map((page, index) => (
          <AnswerKeyPage key={index} title={title} seed={options.seed}>
            {page.map(({ s, i, measures }) => (
              <div key={`${s}-${i}`} style={{ height: '30mm' }}>
                <p style={{ fontSize: '3.5mm' }}>Phiếu {s + 1} · Dòng {i + 1}</p>
                <Line measures={measures} beats={beats} kind={kind} first={i === 0} answer />
              </div>
            ))}
          </AnswerKeyPage>
        ))}
    </ToolLayout>
  );
}
