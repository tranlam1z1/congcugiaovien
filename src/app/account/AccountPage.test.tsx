// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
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
