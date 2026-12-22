// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import AdminPage from './AdminPage';
import { saveSheet } from './excel';

const confirm = vi.fn(() => false);
beforeEach(() => {
  vi.stubGlobal('confirm', confirm);
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (init?.body) return new Response(null, { status: 204 });
    if (path.includes('admin/draft?key=vocab')) return Response.json({ draft: false, value: [] });
    if (path.includes('admin/draft?key=config')) {
      return Response.json({ draft: false, value: { priceMonth: 49000, priceYear: 399000, limitGuest: 5, limitFree: 30, access: {} } });
    }
    return path.includes('library') ? Response.json([]) : Response.json({ error: 'x' }, { status: 500 });
  });
});
afterEach(() => {
  cleanup();
  confirm.mockReset();
  vi.unstubAllGlobals();
});

const open = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const leaving = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
const show = () => render(<MemoryRouter><AdminPage /></MemoryRouter>);

test('đổi mục khi còn nội dung chưa lưu thì hỏi; lưu rồi thì không', async () => {
  show();
  open('Từ vựng');
  fireEvent.click(await screen.findByRole('button', { name: 'Thêm chủ đề' }));
  expect(leaving()).toBe(true);
  open('Thư viện hình');
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText('Chủ đề')).toBeTruthy();

  open('Lưu nháp');
  await screen.findByText(/Đã lưu nháp/);
  expect(leaving()).toBe(false);
  open('Thư viện hình');
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(await screen.findByRole('button', { name: 'Thêm vào thư viện' })).toBeTruthy();
});

test('đồng ý bỏ thì sang mục khác và không hỏi lại; sửa ngày lễ cũng tính là chưa lưu', async () => {
  confirm.mockReturnValue(true);
  show();
  open('Gói và quyền');
  fireEvent.change(await screen.findByLabelText('Ngày lễ và lịch nghỉ'), { target: { value: '2027-02-06 Tết' } });
  open('Thư viện hình');
  open('Từ vựng');
  expect(confirm).toHaveBeenCalledTimes(1);
});

test('Excel: ô quá dài thì báo dòng nào, không tạo file hỏng', async () => {
  await expect(saveSheet('x.xlsx', ['Loại', 'Nhóm'], [['a', 'b'], ['Tranh', 'M'.repeat(32_768)]], [8, 8])).rejects.toThrow('Dòng 3');
});
