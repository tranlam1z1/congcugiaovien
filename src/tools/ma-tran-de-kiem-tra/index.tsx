import { FileText, Plus, Trash2 } from 'lucide-react';
import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { NumberField, SelectField, TextAreaField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { saveFile } from '@/core/download';
import { officeBlocked, useMe } from '@/core/account';
import { DOCX_TYPE } from '@/core/export/docx';
import { A4Page } from '@/core/print/A4Page';
import { packBlocks, type Block } from '@/core/print/BlockPages';
import { FitLine } from '@/core/print/FitLine';
import { getPrintFont, PRINT_FONTS } from '@/core/print/fonts';
import { MAX_HEADING_LENGTH } from '@/core/print/SheetHeader';
import { emMm, fontFactor, wrapText } from '@/core/print/wrap';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import {
  HEADINGS,
  infoLine,
  LEVEL_NAME,
  LEVELS,
  matrixDocx,
  MAX_TOPICS,
  parsePoints,
  show,
  totals,
  toTopics,
  WIDTHS,
  type Topic,
} from './matrix';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  subject: 'Toán',
  grade: '6',
  time: '45 phút',
  points: { nb: '0,5', th: '0,5', vd: '1' },
  topics: [
    { name: 'Số tự nhiên', requirement: 'Thực hiện được các phép tính với số tự nhiên.', nb: 4, th: 2, vd: 1 },
    { name: 'Tính chia hết', requirement: 'Nhận biết được ước, bội, số nguyên tố.', nb: 2, th: 2, vd: 1 },
    { name: 'Hình học trực quan', requirement: 'Mô tả được một số hình phẳng quen thuộc.', nb: 2, th: 2, vd: 1 },
  ] as Topic[],
};

const PT = 11;
const PAGE = { width: 297 - 24, height: 210 - 24 };
const HEAD_MM = 26;
const TABLE_HEAD_MM = 9;

function Row({ cells, height, bold }: { cells: { text: string[]; width: number; left?: boolean }[]; height: number; bold?: boolean }) {
  return (
    <div className="flex border-l border-black" style={{ height: `${height}mm` }}>
      {cells.map((cell, i) => (
        <div
          key={i}
          className={`flex shrink-0 flex-col justify-center border-r border-b border-black px-[1.5mm] ${
            cell.left ? '' : 'items-center'
          } ${bold ? 'font-bold' : ''}`}
          style={{ width: `${cell.width}mm` }}
        >
          {cell.text.map((line, j) => (
            <p key={j} className="leading-[1.35] whitespace-nowrap">
              {line}
            </p>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function MaTran({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const [me] = useMe();
  const topics = toTopics(options.topics);
  const raw = { ...DEFAULTS.points, ...options.points };
  const points = { nb: parsePoints(raw.nb), th: parsePoints(raw.th), vd: parsePoints(raw.vd) };
  const sum = totals(topics, points);
  const fallbackTitle = 'MA TRẬN ĐỀ KIỂM TRA';
  const info = {
    title: options.title.trim() || fallbackTitle,
    school: options.school,
    subject: options.subject,
    grade: options.grade,
    time: options.time,
  };
  const setTopic = (index: number, change: Partial<Topic>) =>
    patch({ topics: topics.map((t, i) => (i === index ? { ...t, ...change } : t)) });

  const font = getPrintFont(options.font);
  const em = emMm(PT) * fontFactor(font);
  const line = emMm(PT) * 1.35 * (font.leading ?? 1);
  const wrap = (text: string, column: number) => wrapText(text, (WIDTHS[column]! - 4) / em);

  const rows: Block[] = topics.map((topic, i) => {
    const texts = [
      [String(i + 1)],
      wrap(topic.name, 1),
      wrap(topic.requirement, 2).slice(0, 18),
      ...[topic.nb, topic.th, topic.vd, sum.rowCount(topic)].map((v) => [String(v)]),
      [show(sum.rowScore(topic))],
    ];
    const height = Math.max(...texts.map((t) => t.length)) * line + 3;
    return {
      height,
      node: (
        <Row height={height} cells={texts.map((text, c) => ({ text, width: WIDTHS[c]!, left: c === 1 || c === 2 }))} />
      ),
    };
  });
  const footerRow = (label: string, values: (string | number)[]): Block => ({
    height: 8,
    keepWithNext: label !== 'Tỉ lệ (%)',
    node: (
      <Row
        bold
        height={8}
        cells={[
          { text: [label], width: WIDTHS[0]! + WIDTHS[1]! + WIDTHS[2]! },
          ...values.map((v, i) => ({ text: [String(v)], width: WIDTHS[i + 3]! })),
        ]}
      />
    ),
  });
  const blocks = [
    ...rows,
    footerRow('Tổng số câu', [sum.counts.nb, sum.counts.th, sum.counts.vd, sum.questions, '']),
    footerRow('Tổng điểm', [show(sum.scores.nb), show(sum.scores.th), show(sum.scores.vd), '', show(sum.score)]),
    footerRow('Tỉ lệ (%)', [sum.ratios.nb, sum.ratios.th, sum.ratios.vd, '', sum.score ? 100 : 0]),
    {
      height: line + 4,
      node: (
        <p className="pt-[2mm] italic">
          Điểm mỗi câu: {LEVELS.map((l) => `${LEVEL_NAME[l]} ${show(points[l])}`).join(' · ')}.
        </p>
      ),
    },
  ];
  const pages = packBlocks(blocks, PAGE.height - HEAD_MM - TABLE_HEAD_MM, PAGE.height - TABLE_HEAD_MM);

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      orientation="landscape"
      onReset={reset}
      actions={
        <button
          type="button"
          className="btn"
          onClick={() => {
            const reason = officeBlocked(me);
            if (reason) return window.alert(reason);
            saveFile(`${tool.slug}.docx`, matrixDocx(info, topics, points), DOCX_TYPE);
          }}
        >
          <FileText aria-hidden className="size-5" />
          Xuất Word
        </button>
      }
      editor={
        <section aria-label="Chủ đề trong ma trận" className="card flex flex-col gap-3 p-4">
          <p role="status" className="font-semibold">
            Tổng {sum.questions} câu · {show(sum.score)} điểm · NB {sum.ratios.nb}% · TH {sum.ratios.th}% · VD{' '}
            {sum.ratios.vd}%
          </p>
          {sum.score !== 10 && (
            <p role="alert" className="rounded-lg border-2 border-accent p-3">
              Tổng điểm đang là {show(sum.score)}, khác 10. Chỉnh số câu hoặc điểm mỗi câu.
            </p>
          )}
          {topics.map((topic, index) => (
            <fieldset key={index} className="grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-3">
              <legend className="px-1 font-semibold">Chủ đề {index + 1}</legend>
              <div className="sm:col-span-3">
                <TextField label="Tên chủ đề" value={topic.name} maxLength={120} onChange={(name) => setTopic(index, { name })} />
              </div>
              <div className="sm:col-span-3">
                <TextAreaField label="Yêu cầu cần đạt" rows={2} value={topic.requirement} onChange={(requirement) => setTopic(index, { requirement })} />
              </div>
              {LEVELS.map((level) => (
                <NumberField
                  key={level}
                  label={`Câu ${LEVEL_NAME[level].toLowerCase()}`}
                  value={topic[level]}
                  min={0}
                  max={99}
                  onChange={(value) => setTopic(index, { [level]: value })}
                />
              ))}
              <button type="button" className="btn sm:col-start-3" onClick={() => patch({ topics: topics.filter((_, i) => i !== index) })}>
                <Trash2 aria-hidden className="size-5" />
                Xoá chủ đề
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            className="btn"
            disabled={topics.length >= MAX_TOPICS}
            onClick={() => patch({ topics: [...topics, { name: '', requirement: '', nb: 0, th: 0, vd: 0 }] })}
          >
            <Plus aria-hidden className="size-5" />
            Thêm chủ đề
          </button>
        </section>
      }
      options={[
        {
          title: 'Thông tin đề',
          content: (
            <>
              <TextField label="Tiêu đề" value={options.title} placeholder={fallbackTitle} maxLength={MAX_HEADING_LENGTH} onChange={(title) => patch({ title })} />
              <TextField label="Trường" value={options.school} maxLength={MAX_HEADING_LENGTH} onChange={(school) => patch({ school })} />
              <TextField label="Môn" value={options.subject} maxLength={30} onChange={(subject) => patch({ subject })} />
              <TextField label="Lớp" value={options.grade} maxLength={15} onChange={(grade) => patch({ grade })} />
              <TextField label="Thời gian" value={options.time} maxLength={20} onChange={(time) => patch({ time })} />
            </>
          ),
        },
        {
          title: 'Điểm mỗi câu',
          content: LEVELS.map((level) => (
            <TextField
              key={level}
              label={LEVEL_NAME[level]}
              value={raw[level]}
              maxLength={5}
              onChange={(value) => patch({ points: { ...raw, [level]: value } })}
            />
          )),
        },
        {
          title: 'Chữ',
          content: (
            <SelectField
              label="Font chữ"
              value={options.font}
              options={PRINT_FONTS.map((f) => ({ value: f.id, label: f.label }))}
              onChange={(font) => patch({ font })}
            />
          ),
        },
      ]}
    >
      {pages.map((page, index) => (
        <A4Page key={index}>
          <div style={{ fontSize: `${PT}pt` }}>
            {index === 0 && (
              <header className="text-center" style={{ height: `${HEAD_MM}mm` }}>
                <FitLine text={info.school} width={PAGE.width} size={emMm(PT)} factor={fontFactor(font)} className="text-left" />
                <FitLine text={info.title} width={PAGE.width} size={emMm(PT) * 1.3} factor={fontFactor(font)} bold />
                <FitLine text={infoLine(info)} width={PAGE.width} size={emMm(PT)} factor={fontFactor(font)} />
              </header>
            )}
            <div data-item className="w-max">
              <div className="border-t border-black">
                <Row bold height={TABLE_HEAD_MM} cells={HEADINGS.map((h, c) => ({ text: [h], width: WIDTHS[c]! }))} />
              </div>
              {page.map((block, i) => (
                <div data-block key={i} style={{ height: `${block.height}mm` }}>
                  {block.node}
                </div>
              ))}
            </div>
          </div>
        </A4Page>
      ))}
    </ToolLayout>
  );
}
