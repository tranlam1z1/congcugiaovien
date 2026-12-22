// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, expect, test, vi } from 'vitest';
import { publicPaths, seoFor } from '@/core/seo';
import AccountPage from './AccountPage';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const USER = { email: 'lan@x.vn', name: 'Cô Lan', plan: 'free', proUntil: null, admin: false };

function open(url: string, user: typeof USER | null) {
  const me = { user, config: { priceMonth: 49000, priceYear: 399000, limitGuest: 5, limitFree: 30, access: {} } };
  // ACCOUNTS tắt khi test nên useMe chỉ đọc bản đã nhớ.
  localStorage.setItem('kcc:me', JSON.stringify(me));
  vi.stubGlobal('fetch', async (path: string) =>
    Response.json(path === '/api/saved' ? [] : { school: '', level: '', subject: '' }),
  );
  function Where() {
    const { pathname, search } = useLocation();
    return <output data-testid="url">{pathname + search}</output>;
  }
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        {['/tai-khoan', '/dang-nhap', '/thanh-toan'].map((path) => (
          <Route key={path} path={path} element={<AccountPage />} />
        ))}
      </Routes>
      <Where />
    </MemoryRouter>,
  );
}

const url = () => screen.getByTestId('url').textContent;
const title = () => screen.getByRole('heading', { level: 1 }).textContent;

test('/dang-nhap: khách thấy nút Google', () => {
  open('/dang-nhap', null);
  expect(title()).toBe('Đăng nhập');
  expect(screen.getByRole('link', { name: 'Đăng nhập với Google' })).toBeTruthy();
});

test('/dang-nhap: đã đăng nhập thì sang tài khoản, có ô hồ sơ', async () => {
  open('/dang-nhap', USER);
  expect(await screen.findByLabelText('Trường')).toBeTruthy();
  expect(url()).toBe('/tai-khoan');
});

test('PayOS trả về /tai-khoan?don= thì sang /thanh-toan', async () => {
  open('/tai-khoan?don=7', USER);
  expect(url()).toBe('/thanh-toan?don=7');
  expect(title()).toBe('Thanh toán');
  expect(screen.getByText(/Đang chờ xác nhận/)).toBeTruthy();
  expect(screen.queryByLabelText('Trường')).toBeNull();
});

test('/bang-gia được prerender và có tiêu đề riêng', () => {
  expect(publicPaths()).toContain('/bang-gia');
  expect(seoFor('/bang-gia').title).toMatch(/^Bảng giá/);
  expect(seoFor('/bang-gia').noindex).toBeFalsy();
});

test('tạo tài khoản bằng mật khẩu: gửi đủ ô rồi vào tài khoản', async () => {
  open('/dang-nhap', null);
  const calls: [string, unknown][] = [];
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (init?.body) calls.push([path, JSON.parse(String(init.body))]);
    if (path === '/api/auth/register') return new Response(null, { status: 204 });
    if (path === '/api/me') return Response.json({ user: USER, config: { limitFree: 30, access: {}, priceMonth: 1, priceYear: 1 } });
    return Response.json(path === '/api/saved' ? [] : { school: '', level: '', subject: '' });
  });
  expect(screen.queryByLabelText('Email nhận mã')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Tạo tài khoản mới' }));
  const values = { 'Tên đăng nhập': 'colan', Email: 'lan@x.vn', 'Số điện thoại': '0912345678', 'Mật khẩu': 'mat-khau-dai' };
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  fireEvent.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  expect(await screen.findByLabelText('Trường')).toBeTruthy();
  expect(url()).toBe('/tai-khoan');
  expect(calls[0]).toEqual([
    '/api/auth/register',
    { username: 'colan', email: 'lan@x.vn', phone: '0912345678', password: 'mat-khau-dai' },
  ]);
});
