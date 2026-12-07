/** Các khung phiếu học tập, vẽ trong vùng rộng × cao (mm). */
import type { ReactNode } from 'react';
import { fitText } from '@/core/print/wrap';

export const TEMPLATES = ['tu-duy', 'venn', 'kwl', 'so-sanh', 'chuoi', '5w1h', 'doc-sach'] as const;
export type Template = (typeof TEMPLATES)[number];

export const TEMPLATE_INFO: Record<
  Template,
  { name: string; hint: string; labels: string; landscape: boolean }
> = {
  'tu-duy': {
    name: 'Sơ đồ tư duy',
    hint: 'Dòng đầu là chủ đề ở giữa, mỗi dòng sau là một nhánh (3–8 nhánh).',
    labels: 'Chủ đề\nÝ 1\nÝ 2\nÝ 3\nÝ 4\nÝ 5\nÝ 6',
    landscape: true,
  },
  venn: {
    name: 'Sơ đồ Venn',
    hint: 'Hai hoặc ba dòng, mỗi dòng là tên một vòng tròn.',
    labels: 'Đối tượng A\nĐối tượng B',
    landscape: true,
  },
  kwl: {
    name: 'Bảng KWL',
    hint: 'Ba dòng là tiêu đề ba cột.',
    labels: 'K · Em đã biết\nW · Em muốn biết\nL · Em đã học được',
    landscape: false,
  },
  'so-sanh': {
    name: 'Bảng so sánh',
    hint: 'Dòng đầu: tên các cột cách nhau dấu |. Mỗi dòng sau là một tiêu chí.',
    labels: 'Tiêu chí | Đối tượng A | Đối tượng B\nHình dạng\nKích thước\nĐặc điểm\nCông dụng',
    landscape: false,
  },
  chuoi: {
    name: 'Chuỗi sự kiện',
    hint: 'Mỗi dòng là một bước (2–6 bước).',
    labels: 'Mở đầu\nSau đó\nTiếp theo\nKết thúc',
    landscape: false,
  },
  '5w1h': {
    name: 'Sơ đồ 5W1H',
    hint: 'Sáu dòng là tiêu đề sáu ô.',
    labels: 'Ai? (Who)\nCái gì? (What)\nỞ đâu? (Where)\nKhi nào? (When)\nVì sao? (Why)\nNhư thế nào? (How)',
    landscape: false,
  },
  'doc-sach': {
    name: 'Phiếu đọc sách',
    hint: 'Mỗi dòng là một mục cần ghi (tối đa 8).',
    labels:
      'Tên sách\nTác giả\nNhân vật em thích\nNội dung chính\nĐiều em thích nhất\nBài học rút ra',
    landscape: false,
  },
};

const mm = (v: number) => `${v}mm`;

type Rect = { x: number; y: number; w: number; h: number };

/** Chữ tự co để nằm gọn trong khung. */
function Label({ text, box, max = 5.5, align = 'center' }: { text: string; box: Rect; max?: number; align?: 'center' | 'left' }) {
  const { size, lines } = fitText(text, box.w - 2, box.h, { max, factor: 1.1 });
  return (
    <div
      className="absolute flex flex-col justify-center font-bold"
      style={{
        left: mm(box.x + 1),
        top: mm(box.y),
        width: mm(box.w - 2),
        height: mm(box.h),
        fontSize: mm(size),
        lineHeight: 1.25,
        textAlign: align,
      }}
    >
      {lines.map((line, i) => (
        <span key={i} className="whitespace-nowrap">
          {line}
        </span>
      ))}
    </div>
  );
}

function Frame({ box, radius = 3, children }: { box: Rect; radius?: number; children?: ReactNode }) {
  return (
    <div
      className="absolute border-2 border-black"
      style={{ left: mm(box.x), top: mm(box.y), width: mm(box.w), height: mm(box.h), borderRadius: mm(radius) }}
    >
      {children}
    </div>
  );
}

/** Các dòng chấm để viết, bên trong khung. */
function Ruled({ box, gap = 9 }: { box: Rect; gap?: number }) {
  const count = Math.max(0, Math.floor((box.h - 2) / gap));
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="absolute border-b border-dotted border-black"
          style={{ left: mm(box.x + 3), width: mm(box.w - 6), top: mm(box.y + (i + 1) * gap - 1) }}
        />
      ))}
    </>
  );
}

function Titled({ box, title, gap }: { box: Rect; title: string; gap?: number }) {
  const head = { ...box, h: Math.min(14, box.h * 0.4) };
  return (
    <>
      <Frame box={box} />
      <Label text={title} box={head} />
      <Ruled box={{ ...box, y: box.y + head.h - 2, h: box.h - head.h + 2 }} gap={gap} />
    </>
  );
}

function Canvas({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  return (
    <div data-item className="relative" style={{ width: mm(w), height: mm(h) }}>
      {children}
    </div>
  );
}

export function Board({ template, labels, w, h }: { template: Template; labels: string[]; w: number; h: number }) {
  if (template === 'tu-duy') {
    const [center = '', ...rest] = labels;
    const branches = rest.slice(0, 8);
    const count = Math.max(1, branches.length);
    const nodeW = Math.min(76, w * 0.28);
    const rows = Math.ceil(count / 2);
    const nodeH = Math.min(48, (h - (rows - 1) * 6) / rows);
    const hub: Rect = { x: w / 2 - 38, y: h / 2 - 19, w: 76, h: 38 };
    const boxes = branches.map((_, i): Rect => {
      const left = i % 2 === 0;
      const row = Math.floor(i / 2);
      const space = rows === 1 ? 0 : (h - rows * nodeH) / (rows - 1);
      const y = rows === 1 ? (h - nodeH) / 2 : row * (nodeH + space);
      return { x: left ? 0 : w - nodeW, y, w: nodeW, h: nodeH };
    });
    return (
      <Canvas w={w} h={h}>
        <svg width={mm(w)} height={mm(h)} viewBox={`0 0 ${w} ${h}`} className="absolute top-0 left-0">
          {boxes.map((box, i) => (
            <path
              key={i}
              d={`M${w / 2} ${h / 2}Q${w / 2} ${box.y + box.h / 2} ${box.x === 0 ? box.w : box.x} ${box.y + box.h / 2}`}
              fill="none"
              stroke="#000"
              strokeWidth="0.7"
            />
          ))}
          <ellipse cx={w / 2} cy={h / 2} rx="40" ry="21" fill="#fff" stroke="#000" strokeWidth="1" />
        </svg>
        <Label text={center} box={{ x: hub.x + 8, y: hub.y + 5, w: hub.w - 16, h: hub.h - 10 }} max={8} />
        {boxes.map((box, i) => (
          <Titled key={i} box={box} title={branches[i]!} gap={8} />
        ))}
      </Canvas>
    );
  }

  if (template === 'venn') {
    const three = labels.length >= 3;
    const names = labels.slice(0, three ? 3 : 2);
    const r = three ? Math.min(w / 3.4, (h - 20) / 3.1) : Math.min(w / 3.3, (h - 16) / 2);
    const centers: [number, number][] = three
      ? [
          [w / 2 - r * 0.6, 10 + r],
          [w / 2 + r * 0.6, 10 + r],
          [w / 2, 10 + r * 2.05],
        ]
      : [
          [w / 2 - r * 0.65, 14 + r],
          [w / 2 + r * 0.65, 14 + r],
        ];
    return (
      <Canvas w={w} h={h}>
        <svg width={mm(w)} height={mm(h)} viewBox={`0 0 ${w} ${h}`} className="absolute top-0 left-0">
          {centers.slice(0, names.length).map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#000" strokeWidth="0.8" />
          ))}
        </svg>
        {names.map((name, i) => {
          const [x] = centers[i]!;
          const box: Rect =
            three && i === 2
              ? { x: x + r + 2, y: centers[2]![1], w: Math.min(60, w - x - r - 3), h: 14 }
              : { x: x - 35 + (i === 0 ? -r * 0.25 : r * 0.25), y: 0, w: 70, h: 10 };
          return <Label key={i} text={name} box={box} />;
        })}
      </Canvas>
    );
  }

  if (template === 'kwl') {
    const titles = labels.slice(0, 3);
    const width = w / Math.max(1, titles.length);
    return (
      <Canvas w={w} h={h}>
        {titles.map((title, i) => {
          const box = { x: i * width, y: 0, w: width, h };
          return (
            <div key={i}>
              <Frame box={box} radius={0} />
              <Frame box={{ ...box, h: 18 }} radius={0} />
              <Label text={title} box={{ ...box, h: 18 }} />
              <Ruled box={{ ...box, y: 20, h: h - 22 }} />
            </div>
          );
        })}
      </Canvas>
    );
  }

  if (template === 'so-sanh') {
    const columns = (labels[0] ?? '').split('|').map((c) => c.trim()).slice(0, 5);
    const rows = labels.slice(1, 11);
    const rowCount = Math.max(1, rows.length);
    const width = w / Math.max(1, columns.length);
    const rowH = Math.min(55, (h - 16) / rowCount);
    return (
      <Canvas w={w} h={h}>
        {Array.from({ length: rowCount + 1 }, (_, r) =>
          columns.map((column, c) => {
            const box = { x: c * width, y: r === 0 ? 0 : 16 + (r - 1) * rowH, w: width, h: r === 0 ? 16 : rowH };
            const text = r === 0 ? column : c === 0 ? (rows[r - 1] ?? '') : '';
            return (
              <div key={`${r}-${c}`}>
                <Frame box={box} radius={0} />
                {text && <Label text={text} box={box} />}
              </div>
            );
          }),
        )}
      </Canvas>
    );
  }

  if (template === 'chuoi') {
    const steps = labels.slice(0, 6);
    const count = Math.max(1, steps.length);
    const arrow = 12;
    const boxH = (h - (count - 1) * arrow) / count;
    return (
      <Canvas w={w} h={h}>
        <svg width={mm(w)} height={mm(h)} viewBox={`0 0 ${w} ${h}`} className="absolute top-0 left-0">
          {steps.slice(1).map((_, i) => {
            const y = (i + 1) * boxH + i * arrow;
            return (
              <path
                key={i}
                d={`M${w / 2 - 4} ${y + 1.5}H${w / 2 + 4}V${y + 6}H${w / 2 + 8}L${w / 2} ${y + 11}L${w / 2 - 8} ${y + 6}H${w / 2 - 4}Z`}
                fill="none"
                stroke="#000"
                strokeWidth="0.6"
              />
            );
          })}
        </svg>
        {steps.map((step, i) => (
          <Titled key={i} box={{ x: 0, y: i * (boxH + arrow), w, h: boxH }} title={step} />
        ))}
      </Canvas>
    );
  }

  if (template === '5w1h') {
    const titles = labels.slice(0, 6);
    const bw = (w - 6) / 2;
    const bh = (h - 12) / 3;
    return (
      <Canvas w={w} h={h}>
        {titles.map((title, i) => (
          <Titled key={i} box={{ x: (i % 2) * (bw + 6), y: Math.floor(i / 2) * (bh + 6), w: bw, h: bh }} title={title} />
        ))}
      </Canvas>
    );
  }

  const fields = labels.slice(0, 8);
  const stars = 22;
  const count = Math.max(1, fields.length);
  const bh = (h - stars - count * 4) / count;
  return (
    <Canvas w={w} h={h}>
      {fields.map((field, i) => {
        const box = { x: 0, y: i * (bh + 4), w, h: bh };
        return (
          <div key={i}>
            <Frame box={box} />
            <Label text={`${field}:`} box={{ ...box, x: 2, w: w - 4, h: 9 }} align="left" max={5} />
            <Ruled box={{ ...box, y: box.y + 7, h: bh - 7 }} gap={8} />
          </div>
        );
      })}
      <Label text="Em chấm cuốn sách:" box={{ x: 0, y: h - 18, w: 70, h: 16 }} align="left" />
      <svg width={mm(90)} height={mm(18)} viewBox="0 0 90 18" className="absolute" style={{ left: mm(72), top: mm(h - 19) }}>
        {Array.from({ length: 5 }, (_, i) => (
          <path
            key={i}
            d="M9 1L11.2 6.5L17 6.9L12.5 10.6L14 16.3L9 13.1L4 16.3L5.5 10.6L1 6.9L6.8 6.5Z"
            transform={`translate(${i * 18} 0)`}
            fill="none"
            stroke="#000"
            strokeWidth="0.7"
          />
        ))}
      </svg>
    </Canvas>
  );
}
