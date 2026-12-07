import { useMemo } from 'react';
import { CheckGroup } from '@/components/CheckGroup';
import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { NumberField, SelectField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { intIn, oneOf, someOf } from '@/core/options';
import { AnswerPages } from '@/core/print/AnswerPages';
import { bodyHeights, BlockPages, type Block } from '@/core/print/BlockPages';
import { getPrintFont, type PrintFont } from '@/core/print/fonts';
import { paginate } from '@/core/print/paper';
import { textMetrics } from '@/core/print/wrap';
import { deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { formatMoney } from '@/core/vi/numbers';
import {
  CLOCK_STYLES,
  DENOMINATIONS,
  generateClocks,
  generateMoney,
  LEVEL_LABEL,
  LEVELS,
  MONEY_KINDS,
  MONEY_LABEL,
  moneyAnswer,
  timeText,
  type Clock,
  type ClockStyle,
  type Level,
  type MoneyKind,
  type MoneyQuestion,
} from './generator';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  topic: 'dong-ho' as 'dong-ho' | 'tien',
  level: 'ruoi' as Level,
  style: 'doc' as ClockStyle,
  perPage: 6 as 6 | 12,
  pages: 1,
  values: [1000, 2000, 5000, 10000] as number[],
  moneyKinds: ['tong'] as MoneyKind[],
  count: 5,
};

/** Điểm trên mặt đồng hồ bán kính tính từ tâm (50, 50), góc theo chiều kim từ số 12. */
const at = (angle: number, radius: number) =>
  [
    50 + radius * Math.sin((angle * Math.PI) / 180),
    50 - radius * Math.cos((angle * Math.PI) / 180),
  ] as const;

function ClockFace({ clock, size }: { clock: Clock; size: number }) {
  const hourAngle = (clock.hour % 12) * 30 + clock.minute / 2;
  const [hx, hy] = at(hourAngle, 18);
  // Kim phút dừng trước vòng số để không che chữ.
  const [mx, my] = at(clock.minute * 6, 28);
  return (
    <svg width={`${size}mm`} height={`${size}mm`} viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="48" fill="none" stroke="#000" strokeWidth="1.6" />
      {Array.from({ length: 60 }, (_, i) => {
        const [x1, y1] = at(i * 6, 47);
        const [x2, y2] = at(i * 6, i % 5 ? 45 : 43);
        return (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#000" strokeWidth={i % 5 ? 0.5 : 1.2} />
        );
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const [x, y] = at((i + 1) * 30, 35.5);
        return (
          <text key={i} x={x} y={y + 3.6} textAnchor="middle" fontSize="10" fontWeight="700" fill="#000">
            {i + 1}
          </text>
        );
      })}
      {!clock.draw && (
        <>
          <line x1="50" y1="50" x2={hx} y2={hy} stroke="#000" strokeWidth="3.6" strokeLinecap="round" />
          <line x1="50" y1="50" x2={mx} y2={my} stroke="#000" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      <circle cx="50" cy="50" r="2.4" fill="#000" />
    </svg>
  );
}

function clockBlocks(clocks: Clock[], perPage: 6 | 12, large: boolean, font: PrintFont, first: number): Block[] {
  const { line } = textMetrics(large, font);
  const columns = perPage === 6 ? 2 : 3;
  const rows = perPage / columns;
  const instruction = line + 3;
  // Cả trang đầu vừa đúng số đồng hồ đã chọn.
  const height = Math.floor(((first - instruction) / rows) * 10) / 10;
  const size = Math.min(perPage === 6 ? 70 : 52, height - line - 5);
  const both = clocks.some((c) => c.draw) && clocks.some((c) => !c.draw);
  return [
    {
      height: instruction,
      keepWithNext: true,
      node: (
        <p className="font-bold">
          {both
            ? 'Viết giờ hoặc vẽ thêm kim cho đúng:'
            : clocks[0]?.draw
              ? 'Vẽ kim đồng hồ cho đúng giờ:'
              : 'Đồng hồ chỉ mấy giờ?'}
        </p>
      ),
    },
    ...paginate(clocks, columns).map(
      (row): Block => ({
        height,
        node: (
          <ul className="grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {row.map((clock, i) => (
              <li key={i} className="flex flex-col items-center">
                <ClockFace clock={clock} size={size} />
                <p className="whitespace-nowrap">{clock.draw ? <b>{timeText(clock)}</b> : '……… giờ ……… phút'}</p>
              </li>
            ))}
          </ul>
        ),
      }),
    ),
  ];
}

/** Hình tiền giản lược: khung chữ nhật ghi mệnh giá, cố ý không giống tiền thật. */
function Note({ value }: { value: number }) {
  return (
    <span
      className="inline-flex h-[13mm] w-[30mm] items-center justify-center rounded-[2mm] border border-black"
      // Font mặc định cho vừa khung mệnh giá.
      style={{ fontFamily: "'Be Vietnam Pro'" }}
    >
      <span className="inline-flex h-[10mm] w-[27mm] items-center justify-center rounded-[5mm] border border-dashed border-black text-[11pt] font-bold whitespace-nowrap">
        {formatMoney(value).replace(' đồng', ' đ')}
      </span>
    </span>
  );
}

function moneyBlock(q: MoneyQuestion, number: number, large: boolean, font: PrintFont): Block {
  const { line } = textMetrics(large, font);
  if (q.kind === 'tong') {
    return {
      height: line * 2 + 20,
      node: (
        <>
          <div className="flex items-center gap-[1.5mm]">
            <span>{number})</span>
            {q.notes.map((value, i) => (
              <Note key={i} value={value} />
            ))}
          </div>
          <p className="mt-[3mm]">Có tất cả: ……………………… đồng.</p>
        </>
      ),
    };
  }
  return {
    height: line * 4 + 10,
    node: (
      <>
        <p>
          {number}) Em mua một {q.item} giá <b>{formatMoney(q.price)}</b>.
        </p>
        <p>
          Em đưa cô bán hàng <b>{formatMoney(q.paid)}</b>. Cô trả lại em bao nhiêu tiền?
        </p>
        <p>Trả lời: ……………………………………………</p>
      </>
    ),
  };
}

export default function DongHoTien({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const topic = oneOf(options.topic, ['dong-ho', 'tien'] as const, 'dong-ho');
  const level = oneOf(options.level, LEVELS, 'ruoi');
  const style = oneOf(options.style, CLOCK_STYLES, 'doc');
  const perPage = oneOf(options.perPage, [6, 12] as const, 6);
  const pages = intIn(options.pages, 1, 5, 1);
  const values = DENOMINATIONS.filter((v) => Array.isArray(options.values) && options.values.includes(v));
  const notes = values.length ? values : DEFAULTS.values;
  const moneyKinds = someOf(options.moneyKinds, MONEY_KINDS, ['tong']);
  const count = intIn(options.count, 1, 20, 5);

  const sheets = useMemo(
    () =>
      sheetNames(options).map((studentName, index) => {
        const seed = deriveSeed(options.seed, index);
        return {
          studentName,
          clocks: generateClocks(level, style, perPage * pages, seed),
          money: generateMoney(moneyKinds, notes, count, seed),
        };
      }),
    [options],
  );

  const font = getPrintFont(options.font);
  const fallbackTitle = topic === 'dong-ho' ? 'Em xem đồng hồ' : 'Em tập tính tiền';
  const title = options.title.trim() || fallbackTitle;
  const header = { title, school: options.school, showNameLine: options.showNameLine };
  const { first } = bodyHeights(header, options.largeText, font);

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      seed={{ value: options.seed, onChange: (seed) => patch({ seed }) }}
      answerKey={{ checked: options.answerKey, onChange: (answerKey) => patch({ answerKey }) }}
      options={[
        {
          title: 'Dạng bài',
          content: (
            <>
              <SelectField
                label="Chủ đề"
                value={topic}
                options={[
                  { value: 'dong-ho', label: 'Đồng hồ' },
                  { value: 'tien', label: 'Tiền Việt Nam' },
                ]}
                onChange={(value) => patch({ topic: value })}
              />
              {topic === 'dong-ho' ? (
                <>
                  <SelectField
                    label="Mức độ"
                    value={level}
                    options={LEVELS.map((l) => ({ value: l, label: LEVEL_LABEL[l] }))}
                    onChange={(value) => patch({ level: value })}
                  />
                  <SelectField
                    label="Kiểu bài"
                    value={style}
                    options={[
                      { value: 'doc', label: 'Đọc giờ' },
                      { value: 've', label: 'Vẽ kim' },
                      { value: 'tron', label: 'Trộn cả hai' },
                    ]}
                    onChange={(value) => patch({ style: value })}
                  />
                  <SelectField
                    label="Số đồng hồ mỗi trang"
                    value={String(perPage)}
                    options={[
                      { value: '6', label: '6 đồng hồ' },
                      { value: '12', label: '12 đồng hồ' },
                    ]}
                    onChange={(value) => patch({ perPage: Number(value) as 6 | 12 })}
                  />
                  <NumberField
                    label="Số trang mỗi phiếu"
                    value={pages}
                    min={1}
                    max={5}
                    onChange={(value) => patch({ pages: value })}
                  />
                </>
              ) : (
                <>
                  <CheckGroup
                    label="Dạng bài tiền"
                    value={moneyKinds}
                    options={MONEY_KINDS.map((k) => ({ value: k, label: MONEY_LABEL[k] }))}
                    onChange={(next) => patch({ moneyKinds: next })}
                  />
                  <CheckGroup
                    label="Mệnh giá"
                    value={notes}
                    options={DENOMINATIONS.map((v) => ({ value: v as number, label: formatMoney(v) }))}
                    onChange={(next) => patch({ values: next })}
                  />
                  <NumberField
                    label="Số câu"
                    value={count}
                    min={1}
                    max={20}
                    onChange={(value) => patch({ count: value })}
                  />
                </>
              )}
            </>
          ),
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
        {
          title: 'Đầu phiếu',
          content: <HeaderFields value={options} onChange={patch} defaultTitle={fallbackTitle} />,
        },
        {
          title: 'Số phiếu và học sinh',
          content: <SheetCountFields value={options} onChange={patch} />,
        },
      ]}
    >
      {sheets.map((sheet, index) => (
        <BlockPages
          key={index}
          blocks={
            topic === 'dong-ho'
              ? clockBlocks(sheet.clocks, perPage, options.largeText, font, first)
              : sheet.money.map((q, i) => moneyBlock(q, i + 1, options.largeText, font))
          }
          header={header}
          studentName={sheet.studentName}
          large={options.largeText}
          font={font}
        />
      ))}
      {options.answerKey && (
        <AnswerPages
          title={title}
          seed={options.seed}
          columns={topic === 'dong-ho' ? 3 : 4}
          blocks={sheets.map((sheet, index) => ({
            label: `Phiếu ${index + 1}${sheet.studentName ? ` · ${sheet.studentName}` : ''}`,
            answers:
              topic === 'dong-ho' ? sheet.clocks.map(timeText) : sheet.money.map(moneyAnswer),
          }))}
        />
      )}
    </ToolLayout>
  );
}
