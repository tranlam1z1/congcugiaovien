import { describe, expect, test } from 'vitest';
import { ADVICE, BODY, OPENING, QUALITY } from './bank';
import {
  buildRows,
  csvCell,
  givenName,
  LEARNINGS,
  QUALITIES,
  toClipboardText,
  toCsv,
  writeComment,
  type Settings,
} from './comment';

const SETTINGS: Settings = { address: 'em', focus: 'chung', learning: 'ht', quality: 'd', seed: 1 };
const FOCUSES = Object.keys(BODY) as (keyof typeof BODY)[];

describe('writeComment', () => {
  test('1.000 lần: đủ bốn câu đúng mức, không còn chỗ trống {S}', () => {
    const names = ['Nguyễn Minh An', 'Trần Bảo Ngọc', 'Lê Văn Bình'];
    for (let seed = 1; seed <= 1000; seed++) {
      const learning = LEARNINGS[seed % 3]!;
      const quality = QUALITIES[Math.floor(seed / 3) % 3]!;
      const focus = FOCUSES[seed % FOCUSES.length]!;
      const address = (['em', 'con', 'ten'] as const)[seed % 3]!;
      const name = names[seed % names.length]!;
      const text = writeComment(name, undefined, { address, focus, learning, quality, seed });
      expect(text).not.toMatch(/[{}]/);
      const subject = address === 'ten' ? givenName(name) : address === 'con' ? 'Con' : 'Em';
      const middle = address === 'ten' ? subject : subject.toLowerCase();
      const fill = (s: string) => s.replaceAll('{S}', subject).replaceAll('{s}', middle);
      expect(OPENING[learning].some((s) => text.startsWith(fill(s)))).toBe(true);
      expect(BODY[focus][learning].some((s) => text.includes(s))).toBe(true);
      expect(QUALITY[quality].some((s) => text.includes(fill(s)))).toBe(true);
      expect(ADVICE[learning].some((s) => text.endsWith(fill(s)))).toBe(true);
    }
  });

  test('cùng em, cùng mức thì giống nhau; viết lại thì đổi', () => {
    const a = writeComment('Nguyễn Minh An', undefined, SETTINGS);
    expect(writeComment('Nguyễn Minh An', undefined, SETTINGS)).toBe(a);
    const variants = new Set(
      Array.from({ length: 10 }, (_, variant) =>
        writeComment('Nguyễn Minh An', { variant }, SETTINGS),
      ),
    );
    expect(variants.size).toBeGreaterThan(3);
  });

  test('xưng tên bé dùng tên gọi', () => {
    const text = writeComment('Trần Bảo Ngọc', undefined, { ...SETTINGS, address: 'ten' });
    expect(text.startsWith('Ngọc ')).toBe(true);
  });
});

describe('buildRows', () => {
  test('mức riêng thắng mức chung; lời sửa tay giữ nguyên', () => {
    const rows = buildRows(
      ['An', 'Bình'],
      { An: { learning: 'htt', text: 'Lời thầy viết.' }, Bình: { quality: 'ccg' } },
      SETTINGS,
    );
    expect(rows[0]).toMatchObject({ learning: 'htt', quality: 'd', comment: 'Lời thầy viết.' });
    expect(rows[1]).toMatchObject({ learning: 'ht', quality: 'ccg' });
    expect(QUALITY.ccg.some((s) => rows[1]!.comment.includes(s.replace('{S}', 'Em')))).toBe(true);
  });
});

describe('xuất', () => {
  test('CSV có BOM, bọc ngoặc, chặn công thức', () => {
    expect(csvCell('=SUM(A1)')).toBe(`"'=SUM(A1)"`);
    expect(csvCell('nói "hay"\nlắm')).toBe('"nói ""hay"" lắm"');
    const csv = toCsv([{ name: 'An', learning: 'htt', quality: 't', comment: 'Giỏi.' }]);
    expect(csv.startsWith('﻿"STT","Họ và tên"')).toBe(true);
    expect(csv).toContain('"1","An","Hoàn thành tốt","Tốt","Giỏi."');
  });

  test('văn bản chép cách cột bằng tab, mỗi em một dòng', () => {
    const text = toClipboardText([
      { name: 'An', learning: 'ht', quality: 'd', comment: 'Dòng một\nDòng hai' },
      { name: 'Bình', learning: 'cht', quality: 'ccg', comment: 'Cố lên.' },
    ]);
    expect(text).toBe('An\tHoàn thành\tĐạt\tDòng một Dòng hai\nBình\tChưa hoàn thành\tCần cố gắng\tCố lên.');
  });
});
