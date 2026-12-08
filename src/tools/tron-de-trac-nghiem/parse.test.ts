import { describe, expect, it } from 'vitest';
import { createRng } from '@/core/rng';
import { letter, mix, parseExam, type Question } from './parse';

const PINNED = ['Cả A và B', 'Tất cả đều đúng', 'Không có đáp án nào đúng'];

function randomExam(seed: number): Question[] {
  const rng = createRng(seed);
  return Array.from({ length: rng.int(1, 20) }, (_, q) => {
    const n = rng.int(2, 6);
    const pinned = rng.next() < 0.3;
    const right = rng.int(0, n - 1);
    return {
      stem: `Câu hỏi số ${q}`,
      options: Array.from({ length: n }, (_, i) => ({
        text: pinned && i === n - 1 ? rng.pick(PINNED) : `đáp án ${q}.${i}`,
        correct: i === right || rng.next() < 0.2,
      })),
    };
  });
}

const sorted = (q: Question) => q.options.map((o) => `${o.text}|${o.correct}`).sort();

describe('mix', () => {
  it('1.000 seed: đủ câu, đáp án khớp phương án đúng, "Cả…" đứng cuối, cùng seed cùng đề', () => {
    for (let seed = 0; seed < 1000; seed++) {
      const questions = randomExam(seed);
      const settings = { count: 4, firstCode: 101, seed, shuffleQuestions: true, shuffleOptions: true };
      const versions = mix(questions, settings);
      expect(mix(questions, settings)).toEqual(versions);
      expect(versions.map((v) => v.code)).toEqual([101, 102, 103, 104]);
      expect(versions[0]!.questions).toEqual(questions);
      for (const { questions: list, answers } of versions) {
        expect(list.map((q) => q.stem).sort()).toEqual(questions.map((q) => q.stem).sort());
        list.forEach((q, i) => {
          const source = questions.find((s) => s.stem === q.stem)!;
          expect(sorted(q)).toEqual(sorted(source));
          expect(answers[i]).toBe(q.options.flatMap((o, j) => (o.correct ? [letter(j)] : [])).join(','));
          if (PINNED.includes(source.options.at(-1)!.text)) {
            expect(q.options.at(-1)).toEqual(source.options.at(-1));
          }
        });
      }
    }
  }, 60_000);

  it('tắt đảo thì mọi mã giống đề gốc', () => {
    const questions = randomExam(3);
    const versions = mix(questions, { count: 3, firstCode: 1, seed: 9, shuffleQuestions: false, shuffleOptions: false });
    for (const v of versions) expect(v.questions).toEqual(questions);
  });
});

describe('parseExam', () => {
  it('đọc lại đúng đề vừa viết ra', () => {
    for (let seed = 0; seed < 200; seed++) {
      const questions = randomExam(seed);
      const text = questions
        .map((q, i) => `Câu ${i + 1}. ${q.stem}\n${q.options.map((o, j) => `${o.correct ? '*' : ''}${letter(j)}. ${o.text}`).join('\n')}`)
        .join('\n\n');
      expect(parseExam(text)).toEqual({ questions, warnings: [] });
    }
  });

  it('phương án cùng dòng, * sau chữ cái, thân đề nhiều dòng, cảnh báo thiếu đáp án', () => {
    const { questions, warnings } = parseExam(
      'Đề số 1\nCâu 1: Ai?\nC. Mác nói gì\nA. một   B. *hai\nCâu 2) Gì?\nA. x\nB. y',
    );
    expect(questions[0]!.stem).toBe('Ai?\nC. Mác nói gì');
    expect(questions[0]!.options).toEqual([
      { text: 'một', correct: false },
      { text: 'hai', correct: true },
    ]);
    expect(warnings).toEqual(['Câu 2 chưa đánh * đáp án đúng.']);
  });
});
