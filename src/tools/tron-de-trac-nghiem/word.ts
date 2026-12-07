import { createDocx, type DocxBlock } from '@/core/export/docx';
import { letter, type Version } from './parse';

export type ExamHeader = { school: string; title: string; duration: number; showNameLine: boolean };

export function examDocx(versions: Version[], header: ExamHeader, answerKey: boolean) {
  const blocks: DocxBlock[] = [];
  versions.forEach((version, index) => {
    if (index) blocks.push({ type: 'break' });
    if (header.school) blocks.push({ type: 'p', runs: [{ text: header.school }] });
    blocks.push(
      { type: 'p', align: 'center', runs: [{ text: header.title, bold: true }] },
      {
        type: 'p',
        align: 'center',
        runs: [{ text: `Thời gian: ${header.duration} phút · Mã đề: ${version.code}`, italic: true }],
      },
    );
    if (header.showNameLine) {
      blocks.push({
        type: 'p',
        runs: [{ text: 'Họ và tên: ........................................  Lớp: ..........' }],
      });
    }
    version.questions.forEach((q, i) => {
      const [first = '', ...rest] = q.stem.split('\n');
      blocks.push({ type: 'p', runs: [{ text: `Câu ${i + 1}. `, bold: true }, { text: first }] });
      for (const line of rest) blocks.push({ type: 'p', runs: [{ text: line }] });
      q.options.forEach((option, o) =>
        blocks.push({ type: 'p', indent: 8, runs: [{ text: `${letter(o)}. ${option.text}` }] }),
      );
    });
  });
  if (answerKey && versions.length) {
    blocks.push(
      { type: 'break' },
      { type: 'p', align: 'center', runs: [{ text: `Đáp án · ${header.title}`, bold: true }] },
    );
    // Mỗi bảng tối đa 8 mã cho vừa khổ giấy dọc.
    for (let from = 0; from < versions.length; from += 8) {
      const group = versions.slice(from, from + 8);
      blocks.push({
        type: 'table',
        widths: group.map(() => 180 / 8),
        headerRows: 1,
        rows: [
          group.map((v) => ({ text: `Mã ${v.code}`, bold: true })),
          ...group[0]!.answers.map((_, q) => group.map((v) => ({ text: `${q + 1}-${v.answers[q]}` }))),
        ],
      });
      blocks.push({ type: 'p', runs: [] });
    }
  }
  return createDocx(blocks, { margin: 15 });
}
