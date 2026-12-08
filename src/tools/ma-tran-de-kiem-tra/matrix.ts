/** Tính ma trận đề: tổng câu, tổng điểm, tỉ lệ từng mức. */
import { createDocx, type DocxCell } from '@/core/export/docx';
import { intIn } from '@/core/options';

export const LEVELS = ['nb', 'th', 'vd'] as const;
export type Level = (typeof LEVELS)[number];
export const LEVEL_NAME: Record<Level, string> = { nb: 'Nhận biết', th: 'Thông hiểu', vd: 'Vận dụng' };

export type Topic = { name: string; requirement: string } & Record<Level, number>;

export const MAX_TOPICS = 30;

export function toTopics(raw: unknown): Topic[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_TOPICS).map((item) => {
    const t = (item ?? {}) as Record<string, unknown>;
    return {
      name: typeof t.name === 'string' ? t.name : '',
      requirement: typeof t.requirement === 'string' ? t.requirement : '',
      nb: intIn(t.nb, 0, 99, 0),
      th: intIn(t.th, 0, 99, 0),
      vd: intIn(t.vd, 0, 99, 0),
    };
  });
}

/** "0,25" hoặc "0.25". */
export function parsePoints(text: string) {
  const value = Number(String(text).replace(',', '.').trim());
  return Number.isFinite(value) && value >= 0 && value <= 10 ? value : 0;
}

const round = (value: number) => Math.round(value * 100) / 100;
export const show = (value: number) => String(round(value)).replace('.', ',');

export function totals(topics: Topic[], points: Record<Level, number>) {
  const counts = Object.fromEntries(
    LEVELS.map((l) => [l, topics.reduce((sum, t) => sum + t[l], 0)]),
  ) as Record<Level, number>;
  const scores = Object.fromEntries(
    LEVELS.map((l) => [l, round(counts[l] * points[l])]),
  ) as Record<Level, number>;
  const questions = LEVELS.reduce((sum, l) => sum + counts[l], 0);
  const score = round(LEVELS.reduce((sum, l) => sum + scores[l], 0));
  // Làm tròn theo phần dư lớn nhất để ba tỉ lệ cộng đúng 100.
  const exact = (l: Level) => (score ? (scores[l] / score) * 100 : 0);
  const ratios = Object.fromEntries(LEVELS.map((l) => [l, Math.floor(exact(l))])) as Record<Level, number>;
  const missing = score ? 100 - LEVELS.reduce((sum, l) => sum + ratios[l], 0) : 0;
  [...LEVELS]
    .sort((a, b) => (exact(b) % 1) - (exact(a) % 1))
    .slice(0, missing)
    .forEach((l) => ratios[l]++);
  const rowScore = (t: Topic) => round(LEVELS.reduce((sum, l) => sum + t[l] * points[l], 0));
  const rowCount = (t: Topic) => t.nb + t.th + t.vd;
  return { counts, scores, ratios, questions, score, rowScore, rowCount };
}

export type MatrixInfo = { title: string; school: string; subject: string; grade: string; time: string };

export const infoLine = ({ subject, grade, time }: MatrixInfo) =>
  `Môn: ${subject || '……'}   ·   Lớp: ${grade || '……'}   ·   Thời gian: ${time || '……'}`;

export const HEADINGS = ['TT', 'Chủ đề', 'Yêu cầu cần đạt', 'NB', 'TH', 'VD', 'Số câu', 'Điểm'];
/** Bề rộng cột (mm) trên A4 ngang. */
export const WIDTHS = [11, 52, 110, 17, 17, 17, 22, 22];

export function matrixDocx(info: MatrixInfo, topics: Topic[], points: Record<Level, number>) {
  const t = totals(topics, points);
  const cell = (text: string | number, bold = false): DocxCell => ({ text: String(text), bold });
  const footer = (label: string, values: (string | number)[]): DocxCell[] => [
    { text: label, bold: true, span: 3 },
    ...values.map((v) => cell(v, true)),
  ];
  return createDocx(
    [
      ...(info.school ? [{ type: 'p' as const, runs: [{ text: info.school }] }] : []),
      { type: 'p', align: 'center', runs: [{ text: info.title, bold: true }] },
      { type: 'p', align: 'center', runs: [{ text: infoLine(info) }] },
      {
        type: 'table',
        widths: WIDTHS,
        headerRows: 1,
        rows: [
          HEADINGS.map((h) => cell(h, true)),
          ...topics.map((topic, i) => [
            cell(i + 1),
            { text: topic.name, align: 'left' as const },
            { text: topic.requirement, align: 'left' as const },
            cell(topic.nb),
            cell(topic.th),
            cell(topic.vd),
            cell(t.rowCount(topic)),
            cell(show(t.rowScore(topic))),
          ]),
          footer('Tổng số câu', [t.counts.nb, t.counts.th, t.counts.vd, t.questions, '']),
          footer('Tổng điểm', [show(t.scores.nb), show(t.scores.th), show(t.scores.vd), '', show(t.score)]),
          footer('Tỉ lệ (%)', [t.ratios.nb, t.ratios.th, t.ratios.vd, '', t.score ? 100 : 0]),
        ],
      },
      {
        type: 'p',
        runs: [
          {
            text: `Điểm mỗi câu: ${LEVELS.map((l) => `${LEVEL_NAME[l]} ${show(points[l])}`).join(' · ')}.`,
            italic: true,
          },
        ],
      },
    ],
    { landscape: true, margin: 12 },
  );
}
