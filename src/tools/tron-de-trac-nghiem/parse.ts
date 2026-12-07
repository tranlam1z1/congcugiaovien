/** Đọc đề trắc nghiệm dán từ Word và trộn thành nhiều mã đề (PRD 4.2). Logic thuần. */
import { createRng, deriveSeed } from '@/core/rng';

export type Option = { text: string; correct: boolean };
export type Question = { stem: string; options: Option[] };

const QUESTION = /^(?:câu|question)\s*\d+\s*[.:)]\s*(.*)$/i;
const OPTION = /^(\*?)\s*([A-H])\s*[.)]\s*(\*?)\s*(.*)$/;
/** Nhiều phương án nằm cùng dòng, cách nhau bằng tab hoặc hai khoảng trắng. */
const SAME_LINE = /(?:\t|\s{2,})(?=\*?\s*[B-H]\s*[.)])/;

export function parseExam(text: string) {
  const questions: Question[] = [];
  let current: Question | undefined;
  for (const raw of text.normalize('NFC').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const start = QUESTION.exec(line);
    if (start) {
      current = { stem: start[1]!.trim(), options: [] };
      questions.push(current);
      continue;
    }
    // Chữ đứng trước "Câu 1" (tên đề, lời dặn) bỏ qua.
    if (!current) continue;
    const parts = OPTION.test(line) ? line.split(SAME_LINE) : [line];
    for (const part of parts) {
      const option = OPTION.exec(part.trim());
      // Chỉ nhận chữ cái tiếp theo thứ tự, để câu "C. Mác là ai" trong thân đề không thành phương án.
      if (option && option[2] === String.fromCharCode(65 + current.options.length)) {
        current.options.push({
          text: option[4]!.trim(),
          correct: option[1] === '*' || option[3] === '*',
        });
      } else if (current.options.length) {
        const last = current.options.at(-1)!;
        last.text = `${last.text} ${part.trim()}`.trim();
      } else {
        current.stem = current.stem ? `${current.stem}\n${part.trim()}` : part.trim();
      }
    }
  }
  const warnings: string[] = [];
  questions.forEach((q, i) => {
    if (q.options.length < 2) warnings.push(`Câu ${i + 1} có ít hơn 2 phương án.`);
    else if (!q.options.some((o) => o.correct)) warnings.push(`Câu ${i + 1} chưa đánh * đáp án đúng.`);
  });
  return { questions, warnings };
}

/** Phương án phải đứng cuối. */
const PINNED = /^(cả|tất cả|không có đáp án|không đáp án)(?=\s|[.,]|$)/i;

export const letter = (index: number) => String.fromCharCode(65 + index);

export type Version = { code: number; questions: Question[]; answers: string[] };

/** Mã đầu tiên giữ nguyên thứ tự; các mã sau đảo câu và đảo đáp án. */
export function mix(
  questions: readonly Question[],
  {
    count,
    firstCode,
    seed,
    shuffleQuestions,
    shuffleOptions,
  }: {
    count: number;
    firstCode: number;
    seed: number;
    shuffleQuestions: boolean;
    shuffleOptions: boolean;
  },
): Version[] {
  return Array.from({ length: count }, (_, index) => {
    const rng = createRng(deriveSeed(seed, index));
    let list = [...questions];
    if (index > 0) {
      if (shuffleQuestions) list = rng.shuffle(list);
      if (shuffleOptions) {
        list = list.map((q) => ({
          ...q,
          options: [
            ...rng.shuffle(q.options.filter((o) => !PINNED.test(o.text))),
            ...q.options.filter((o) => PINNED.test(o.text)),
          ],
        }));
      }
    }
    return {
      code: firstCode + index,
      questions: list,
      answers: list.map(
        (q) => q.options.flatMap((o, i) => (o.correct ? [letter(i)] : [])).join(',') || '?',
      ),
    };
  });
}
