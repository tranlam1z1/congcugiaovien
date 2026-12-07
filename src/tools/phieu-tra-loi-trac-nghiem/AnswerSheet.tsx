/**
 * Một phiếu trả lời vẽ trọn trong một SVG đơn vị mm, rộng 186 mm. Khung chứa nhỏ hơn thì
 * SVG tự co đều nên in 1, 2 hay 4 phiếu mỗi tờ đều không tràn.
 */
import type { ReactNode } from 'react';

export type SheetConfig = {
  questions: number;
  choices: 4 | 5;
  trueFalse: number;
  short: number;
  showId: boolean;
  showCode: boolean;
  title: string;
  school: string;
};

export const SHEET_WIDTH = 186;

function Text({
  x,
  y,
  size = 3.4,
  bold,
  middle,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  bold?: boolean;
  middle?: boolean;
  children: ReactNode;
}) {
  return (
    <text x={x} y={y} fontSize={size} fontWeight={bold ? 700 : 400} textAnchor={middle ? 'middle' : 'start'} fill="#000">
      {children}
    </text>
  );
}

const Line = ({ d, width = 0.25, dashed }: { d: string; width?: number; dashed?: boolean }) => (
  <path d={d} fill="none" stroke="#000" strokeWidth={width} strokeDasharray={dashed ? '0.4 0.9' : undefined} />
);

function Bubble({ x, y, label }: { x: number; y: number; label?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r="2.1" fill="none" stroke="#000" strokeWidth="0.25" />
      {label !== undefined && (
        <Text x={x} y={y + 0.9} size={2.5} middle>
          {label}
        </Text>
      )}
    </g>
  );
}

/** Lưới tô chữ số: hàng ô viết rồi các ô tròn 0–9. */
function DigitGrid({ x, title, digits }: { x: number; title: string; digits: number }) {
  return (
    <g>
      <Text x={x + (digits * 5) / 2} y={3.5} size={3} bold middle>
        {title}
      </Text>
      {Array.from({ length: digits }, (_, c) => (
        <g key={c}>
          <rect x={x + c * 5} y="5" width="5" height="6" fill="none" stroke="#000" strokeWidth="0.3" />
          {Array.from({ length: 10 }, (_, d) => (
            <Bubble key={d} x={x + c * 5 + 2.5} y={14.2 + d * 4.7} label={String(d)} />
          ))}
        </g>
      ))}
    </g>
  );
}

export function sheetColumns(questions: number) {
  return questions <= 10 ? 2 : questions <= 30 ? 3 : questions <= 80 ? 4 : 5;
}

export function AnswerSheet({ config, studentName }: { config: SheetConfig; studentName?: string }) {
  const { questions, choices, trueFalse, short } = config;
  const idWidth = (config.showId ? 30 : 0) + (config.showCode ? 15 : 0) + (config.showId && config.showCode ? 5 : 0);
  const left = SHEET_WIDTH - idWidth - (idWidth ? 6 : 0);
  const parts: ReactNode[] = [];
  const partCount = [questions, trueFalse, short].filter(Boolean).length;
  let part = 0;
  let y = idWidth ? 64 : 44;

  const heading = (text: string) => {
    part++;
    parts.push(
      <Text key={`h${part}`} x={0} y={y + 4} size={3.8} bold>
        {partCount > 1 ? `Phần ${'I'.repeat(part)}. ` : ''}
        {text}
      </Text>,
    );
    y += 7;
  };

  if (questions) {
    heading('Trắc nghiệm nhiều lựa chọn');
    const columns = sheetColumns(questions);
    const rows = Math.ceil(questions / columns);
    const width = SHEET_WIDTH / columns;
    const gap = Math.min(7, (width - 11) / choices);
    for (let i = 0; i < questions; i++) {
      const x = Math.floor(i / rows) * width;
      const cy = y + (i % rows) * 5.4 + 2.7;
      parts.push(
        <g key={`q${i}`}>
          <Text x={x + 1} y={cy + 1.1} size={3} bold>
            {i + 1}
          </Text>
          {Array.from({ length: choices }, (_, c) => (
            <Bubble key={c} x={x + 10.5 + c * gap} y={cy} label={String.fromCharCode(65 + c)} />
          ))}
        </g>,
      );
    }
    y += rows * 5.4 + 3;
  }

  if (trueFalse) {
    heading('Trắc nghiệm đúng sai');
    const width = SHEET_WIDTH / 4;
    for (let i = 0; i < trueFalse; i++) {
      const x = (i % 4) * width;
      const top = y + Math.floor(i / 4) * 31;
      parts.push(
        <g key={`t${i}`}>
          <rect x={x + 1} y={top} width={width - 3} height="29" fill="none" stroke="#000" strokeWidth="0.25" />
          <Text x={x + 4} y={top + 4.5} size={3} bold>{`Câu ${i + 1}`}</Text>
          <Text x={x + 24} y={top + 4.5} size={2.8} middle>
            Đúng
          </Text>
          <Text x={x + 36} y={top + 4.5} size={2.8} middle>
            Sai
          </Text>
          {['a', 'b', 'c', 'd'].map((item, r) => {
            const cy = top + 9.5 + r * 5.2;
            return (
              <g key={item}>
                <Text x={x + 6} y={cy + 1}>{`${item})`}</Text>
                <Bubble x={x + 24} y={cy} />
                <Bubble x={x + 36} y={cy} />
              </g>
            );
          })}
        </g>,
      );
    }
    y += Math.ceil(trueFalse / 4) * 31 + 2;
  }

  if (short) {
    heading('Trả lời ngắn');
    const width = SHEET_WIDTH / 6;
    for (let i = 0; i < short; i++) {
      const x = i * width;
      parts.push(
        <g key={`s${i}`}>
          <rect x={x + 0.5} y={y} width={width - 1.5} height="68" fill="none" stroke="#000" strokeWidth="0.25" />
          <Text x={x + width / 2} y={y + 4.5} size={3} bold middle>{`Câu ${i + 1}`}</Text>
          {Array.from({ length: 4 }, (_, c) => {
            const cx = x + 7 + c * 5.6;
            return (
              <g key={c}>
                <rect x={cx - 2.8} y={y + 6} width="5.6" height="6" fill="none" stroke="#000" strokeWidth="0.3" />
                {c === 0 && <Bubble x={cx} y={y + 15} label="−" />}
                {(c === 1 || c === 2) && <Bubble x={cx} y={y + 19.4} label="," />}
                {Array.from({ length: 10 }, (_, d) => (
                  <Bubble key={d} x={cx} y={y + 23.8 + d * 4.4} label={String(d)} />
                ))}
              </g>
            );
          })}
        </g>,
      );
    }
    y += 70;
  }

  const dots = (from: number, line: number) => <Line d={`M${from} ${line + 0.6}H${left}`} dashed />;
  const height = y + 2;

  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${SHEET_WIDTH} ${height}`} preserveAspectRatio="xMidYMin meet">
      <Text x={0} y={4}>
        {config.school}
      </Text>
      <Text x={left / 2} y={12} size={left < 130 ? 4.6 : 5.6} bold middle>
        {config.title}
      </Text>
      <Text x={0} y={21}>Họ và tên:</Text>
      {dots(20, 21)}
      {studentName && (
        <Text x={22} y={20.6} bold>
          {studentName}
        </Text>
      )}
      <Text x={0} y={28}>Lớp:</Text>
      <Line d={`M9 28.6H${left / 3}`} dashed />
      <Text x={left / 3 + 3} y={28}>Môn:</Text>
      {dots(left / 3 + 13, 28)}
      <Text x={0} y={35}>Ngày thi:</Text>
      {dots(17, 35)}
      <Text x={0} y={41.5} size={2.8}>
        Tô kín một ô tròn bằng bút chì. Muốn sửa phải tẩy thật sạch.
      </Text>
      {idWidth > 0 && (
        <>
          {config.showId && <DigitGrid x={SHEET_WIDTH - idWidth} title="Số báo danh" digits={6} />}
          {config.showCode && <DigitGrid x={SHEET_WIDTH - 15} title="Mã đề" digits={3} />}
        </>
      )}
      {/* Ô vuông định vị ở bốn góc. */}
      {[
        [0, y - 2],
        [SHEET_WIDTH - 4, y - 2],
      ].map(([x, top]) => (
        <rect key={x} x={x} y={top} width="4" height="4" fill="#000" />
      ))}
      {parts}
    </svg>
  );
}
