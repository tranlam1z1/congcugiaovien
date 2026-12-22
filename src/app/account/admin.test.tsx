// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { svgToText, toPicture } from '@/core/art/customPicture';
import { byGroup, type BankRow } from '@/core/bank';
import { composeComment } from '@/tools/nhan-xet-hoc-sinh/generate';
import { parseWordKinds } from '@/tools/phieu-bai-tap-cuoi-tuan-lop-1-2/plan';
import { answerOf, generate, KINDS } from '@/tools/toan-loi-van-lop-1-3/generator';
import { badGroup, Bank, toRow } from './AdminBank';
import { Publish } from './AdminPublish';
import { changes } from './diff';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const row = (kind: BankRow['kind'], group: string, text: string): BankRow => ({ kind, group, text });

test('so bản nháp: báo đúng chỗ đổi, chèn đầu danh sách chỉ báo dòng thêm', () => {
  expect(changes({ a: 1, b: { c: 'x' } }, { a: 1, b: { c: 'y' }, d: true })).toEqual([
    { path: 'b › c', before: 'x', after: 'y' },
    { path: 'd', before: undefined, after: 'true' },
  ]);
  expect(changes([{ t: 'a' }, { t: 'b' }], [{ t: 'mới' }, { t: 'a' }, { t: 'b' }])).toEqual([{ path: 'Thêm', after: 'mới' }]);
});

test('Excel: nhận nhãn tiếng Việt, báo loại lạ và nhóm viết sai', () => {
  expect(toRow(['Danh hiệu giấy khen', '', 'Cây văn nghệ'], 0)).toEqual(row('danh-hieu', '', 'Cây văn nghệ'));
  expect(() => toRow(['Lạ', '', 'x'], 0)).toThrow('Dòng 2');
  expect(badGroup([row('danh-hieu', '', 'x'), row('cuoi-tuan', '3-35', 'gap')])).toBeNull();
  expect(badGroup([row('cuoi-tuan', '3-36', 'gap')])).toContain('3-36');
  expect(badGroup([row('nhan-xet', 'than toan', 'x')])).toContain('than toan');
});

test('SVG thành tranh: cần id, không nhận hình khác path', () => {
  const svg = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100">${body}</svg>`;
  const text = svgToText(svg('<path id="a" d="M1 1L9 9Z"/><path id="b" d="M2 2\nL8 8Z"/>'));
  expect(text).toBe('0 0 200 100\nM1 1L9 9Z\nM2 2 L8 8Z');
  expect(toPicture(row('tranh', 'Cá', text))).toMatchObject({ name: 'Cá', box: { x: 0, y: -50, side: 200 } });
  expect(() => svgToText(svg('<path d="M1 1Z"/>'))).toThrow('id');
  expect(() => svgToText(svg('<rect id="a" width="1" height="1"/>'))).toThrow('path');
});

test('mẫu toán lời văn: điền hết biến, đáp án khớp số trong đề', () => {
  const templates = byGroup(KINDS.map((kind) => row('loi-van', kind, 'MẪU {tên} {bạn}: {a} và {b} {vật} | Số {vật} là')));
  let used = 0;
  for (let seed = 1; seed <= 1000; seed++) {
    for (const problem of generate(KINDS, 4, 3, 100, seed, templates)) {
      if (!problem.text.startsWith('MẪU')) continue;
      used++;
      const [a, b] = problem.calculation.split(/ [+−×:] /);
      expect(problem.text).toContain(`: ${a} và ${b} ${problem.unit} `);
      expect(answerOf(problem)).not.toMatch(/[{}|]|undefined/);
    }
  }
  expect(used).toBeGreaterThan(1000);
});

test('câu nhận xét thêm được dùng đúng nhóm', () => {
  const input = { name: 'An', pronoun: 'em', focus: 'toan', subject: '', study: 'tot', quality: 'tot' } as const;
  const many = (extra: Record<string, string[]>) =>
    Array.from({ length: 200 }, (_, seed) => composeComment(input, seed, extra)).join('\n');
  expect(many({ 'than toan tot': ['{X} CÂU THÊM.'] })).toContain('Em CÂU THÊM.');
  expect(many({ 'than toan chua': ['{X} CÂU THÊM.'] })).not.toContain('CÂU THÊM');
});

test('dạng lời văn theo tuần bỏ tên lạ', () => {
  expect(parseWordKinds('gap, la , them')).toEqual(['them', 'gap']);
  expect(parseWordKinds()).toEqual([]);
});

test('trang Xuất bản hiện thay đổi và gửi đúng id', async () => {
  const posts: unknown[] = [];
  const draft = { id: 7, key: 'config', by_email: 'bt@x.vn', at: '2026-12-22', value: { priceMonth: 59000 }, live: { priceMonth: 49000 } };
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (!init?.body) return Response.json({ drafts: posts.length ? [] : [draft], versions: [] });
    posts.push([path, JSON.parse(String(init.body))]);
    return new Response(null, { status: 204 });
  });
  render(<Publish />);
  expect(await screen.findByText('59000')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /^Xuất bản/ }));
  expect(await screen.findByText('Không có bản nháp nào.')).toBeTruthy();
  expect(posts).toEqual([['/api/admin/publish', { id: 7 }]]);
});

test('ngân hàng: thêm dòng rồi lưu nháp', async () => {
  const posts: unknown[] = [];
  vi.stubGlobal('fetch', async (_: string, init?: RequestInit) => {
    if (!init?.body) return Response.json({ draft: false, value: [] });
    posts.push(JSON.parse(String(init.body)));
    return new Response(null, { status: 204 });
  });
  render(<Bank />);
  fireEvent.change(await screen.findByLabelText('Loại nội dung'), { target: { value: 'danh-hieu' } });
  fireEvent.click(screen.getByRole('button', { name: 'Thêm dòng' }));
  fireEvent.change(screen.getByLabelText('Nội dung'), { target: { value: 'Cây văn nghệ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Lưu nháp' }));
  expect(await screen.findByText(/Đã lưu nháp/)).toBeTruthy();
  expect(posts).toEqual([{ rows: [row('danh-hieu', '', 'Cây văn nghệ')] }]);
});
