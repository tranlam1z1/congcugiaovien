/** Phiếu số lớp 1–3: đếm hình, liền trước liền sau, tách số, đọc viết số, sắp xếp, tia số. */
import { createRng, type Rng } from '@/core/rng';
import { readNumber } from '@/core/vi/numbers';

export const KINDS = ['dem-hinh', 'lien-ke', 'tach-so', 'doc-viet', 'sap-xep', 'tia-so'] as const;
export type Kind = (typeof KINDS)[number];

export const KIND_INFO: Record<Kind, { label: string; instruction: string }> = {
  'dem-hinh': { label: 'Đếm hình viết số', instruction: 'Đếm rồi viết số vào ô:' },
  'lien-ke': { label: 'Số liền trước, liền sau', instruction: 'Viết số liền trước và số liền sau:' },
  'tach-so': { label: 'Tách số', instruction: 'Viết số thích hợp vào chỗ chấm:' },
  'doc-viet': { label: 'Đọc, viết số', instruction: 'Viết số hoặc cách đọc số:' },
  'sap-xep': { label: 'Sắp xếp tăng, giảm', instruction: 'Sắp xếp các số:' },
  'tia-so': { label: 'Tia số', instruction: 'Điền số còn thiếu trên tia số:' },
};

export const RANGES = [10, 20, 100, 1000] as const;
export type Range = (typeof RANGES)[number];

export const SHAPES = ['tron', 'vuong', 'tam-giac', 'sao', 'tim'] as const;
export type Shape = (typeof SHAPES)[number];

export type Question =
  | { kind: 'dem-hinh'; count: number; shape: Shape }
  | { kind: 'lien-ke'; value: number }
  | { kind: 'tach-so'; value: number }
  | { kind: 'doc-viet'; value: number; toWords: boolean }
  | { kind: 'sap-xep'; values: number[]; ascending: boolean }
  | { kind: 'tia-so'; start: number; step: number; hidden: number[] };

export const TICKS = 11;

/** Số khác nhau trong [min, max], không quá số lượng có thể. */
function distinct(rng: Rng, min: number, max: number, count: number) {
  const values = new Set<number>();
  while (values.size < Math.min(count, max - min + 1)) values.add(rng.int(min, max));
  return [...values];
}

export function answerOf(q: Question): string {
  switch (q.kind) {
    case 'dem-hinh':
      return String(q.count);
    case 'lien-ke':
      return `${q.value - 1}; ${q.value + 1}`;
    case 'tach-so': {
      const h = Math.floor(q.value / 100);
      const t = Math.floor(q.value / 10) % 10;
      return `${h ? `${h} trăm, ` : ''}${t} chục, ${q.value % 10} đơn vị`;
    }
    case 'doc-viet':
      return q.toWords ? readNumber(q.value) : String(q.value);
    case 'sap-xep':
      return [...q.values].sort((a, b) => (q.ascending ? a - b : b - a)).join('; ');
    case 'tia-so':
      return q.hidden.map((i) => q.start + i * q.step).join('; ');
  }
}

function make(rng: Rng, kind: Kind, range: Range): Question {
  switch (kind) {
    case 'dem-hinh':
      return { kind, count: rng.int(1, Math.min(range, 20)), shape: rng.pick(SHAPES) };
    case 'lien-ke':
      return { kind, value: rng.int(1, range - 1) };
    case 'tach-so':
      return { kind, value: rng.int(11, Math.max(19, range - 1)) };
    case 'doc-viet':
      return { kind, value: rng.int(1, range), toWords: rng.next() < 0.5 };
    case 'sap-xep':
      return { kind, values: distinct(rng, 0, range, 5), ascending: rng.next() < 0.5 };
    case 'tia-so': {
      const steps = [1, 2, 5, 10, 100].filter((s) => s * (TICKS - 1) <= range);
      const step = rng.pick(steps.length ? steps : [1]);
      const start = step * rng.int(0, Math.floor(range / step) - (TICKS - 1));
      // Giữ vạch đầu làm mốc.
      const hidden = distinct(rng, 1, TICKS - 1, 5).sort((a, b) => a - b);
      return { kind, start, step, hidden };
    }
  }
}

export type Section = { kind: Kind; questions: Question[] };

export function generate(kinds: readonly Kind[], count: number, range: Range, seed: number): Section[] {
  const rng = createRng(seed);
  return kinds.map((kind) => {
    const questions: Question[] = [];
    const seen = new Set<string>();
    for (let tries = 0; questions.length < count && tries < count * 30; tries++) {
      const question = make(rng, kind, range);
      const key = JSON.stringify(question);
      if (seen.has(key)) continue;
      seen.add(key);
      questions.push(question);
    }
    return { kind, questions };
  });
}
