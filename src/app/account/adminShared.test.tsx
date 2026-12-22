// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Orders } from './AdminOrders';
import { Library, Schools } from './AdminSchool';
import { Users } from './AdminUsers';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const user = (email: string) => ({ id: 1, email, name: '', pro_until: null, locked: 0, used_month: 0 });
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

/** Máy chủ giả: GET trả `list`; POST chờ tới khi gọi `finish`. */
function slowServer(list: unknown[]) {
  const posts: unknown[] = [];
  let answer = (_: Response) => {};
  vi.stubGlobal('fetch', (_: string, init?: RequestInit) => {
    if (!init?.body) return Promise.resolve(Response.json(list));
    posts.push(JSON.parse(String(init.body)));
    return new Promise<Response>((resolve) => (answer = resolve));
  });
  return { posts, finish: (response = new Response(null, { status: 204 })) => act(async () => answer(response)) };
}

test('kết quả tìm cũ về sau không đè kết quả mới', async () => {
  const answers = new Map<string, () => void>();
  vi.stubGlobal('fetch', (path: string) =>
    new Promise<Response>((resolve) => {
      const q = path.split('q=')[1]!;
      answers.set(q, () => resolve(Response.json([user(`${q}@x.vn`)])));
    }),
  );
  render(<Users />);
  type('Tìm theo email hoặc tên', 'a');
  type('Tìm theo email hoặc tên', 'ab');
  await act(async () => answers.get('ab')!());
  await screen.findByText('ab@x.vn');
  await act(async () => answers.get('a')!());
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
  expect(screen.getByText('ab@x.vn')).toBeTruthy();
});

test('đổi ô tìm lúc đang gửi: tải lại theo ô tìm mới', async () => {
  const gets: string[] = [];
  let finish = () => {};
  vi.stubGlobal('fetch', (path: string, init?: RequestInit) => {
    if (init?.body) return new Promise<Response>((resolve) => (finish = () => resolve(new Response(null, { status: 204 }))));
    gets.push(path.split('q=')[1]!);
    return Promise.resolve(Response.json([user('lan@x.vn')]));
  });
  render(<Users />);
  await screen.findByText('lan@x.vn');
  type('Lý do cấp', 'tặng');
  fireEvent.click(button('Cấp Pro'));
  type('Tìm theo email hoặc tên', 'lan');
  await act(async () => finish());
  await vi.waitFor(() => expect(gets).toEqual(['', 'lan', 'lan']));
});

test('cấp Pro: bấm hai lần chỉ gửi một lần, xong thì bấm lại được', async () => {
  const { posts, finish } = slowServer([user('lan@x.vn')]);
  render(<Users />);
  await screen.findByText('lan@x.vn');
  type('Lý do cấp', 'tặng');
  fireEvent.click(button('Cấp Pro'));
  fireEvent.click(button('Cấp Pro'));
  expect(posts).toHaveLength(1);
  await finish();
  await vi.waitFor(() => expect(button('Cấp Pro').disabled).toBe(false));
});

test('khoá tài khoản phải xác nhận', async () => {
  const { posts } = slowServer([user('lan@x.vn')]);
  const confirm = vi.fn(() => false);
  vi.stubGlobal('confirm', confirm);
  render(<Users />);
  await screen.findByText('lan@x.vn');
  fireEvent.click(button('Khoá'));
  expect(posts).toHaveLength(0);
  confirm.mockReturnValue(true);
  fireEvent.click(button('Khoá'));
  expect(posts).toMatchObject([{ id: 1, action: 'lock' }]);
});

test('tạo gói trường: chỉ gửi một lần, lưu xong thì xoá form', async () => {
  const { posts, finish } = slowServer([]);
  render(<Schools />);
  type('Tên trường', 'Tiểu học A');
  fireEvent.click(button('Tạo gói'));
  fireEvent.click(button('Tạo gói'));
  expect(posts).toHaveLength(1);
  await finish();
  await vi.waitFor(() => expect(screen.getByLabelText<HTMLInputElement>('Tên trường').value).toBe(''));
});

test('thêm hình lỗi: giữ nguyên form để sửa', async () => {
  const { posts, finish } = slowServer([]);
  render(<Library />);
  type('Tên', 'Cá');
  fireEvent.click(button('Thêm vào thư viện'));
  fireEvent.click(button('Thêm vào thư viện'));
  expect(posts).toHaveLength(1);
  await finish(Response.json({ error: 'Cần đủ tên, nguồn và giấy phép.' }, { status: 400 }));
  expect(await screen.findByText('Cần đủ tên, nguồn và giấy phép.')).toBeTruthy();
  expect(screen.getByLabelText<HTMLInputElement>('Tên').value).toBe('Cá');
  expect(button('Thêm vào thư viện').disabled).toBe(false);
});

test('đơn hàng: đủ 200 đơn thì hiện nút tải thêm, tìm thì quay về trang đầu', async () => {
  const gets: string[] = [];
  vi.stubGlobal('fetch', async (path: string) => {
    gets.push(path.split('?')[1]!);
    const total = path.includes('q=&') ? Math.min(205, Number(path.split('n=')[1])) : 1;
    const orders = Array.from({ length: total }, (_, i) => ({ code: i, email: null, period: 'month', amount: 1, status: 'paid', created_at: '', paid_at: null }));
    return Response.json({ orders, log: [] });
  });
  render(<Orders />);
  fireEvent.click(await screen.findByText('Tải thêm'));
  await screen.findByText('204');
  expect(screen.queryByText('Tải thêm')).toBeNull();
  type('Tìm theo mã đơn hoặc email', 'lan@x');
  await vi.waitFor(() => expect(gets).toEqual(['q=&n=200', 'q=&n=400', 'q=lan%40x&n=200']));
});
