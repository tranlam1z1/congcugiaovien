// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { blocked, takeGuestTurn } from './account';

test('gói cao mở được công cụ gói thấp, không ngược lại', () => {
  expect(blocked('guest', 'guest')).toBeNull();
  expect(blocked('pro', 'free')).toBeNull();
  expect(blocked('guest', 'free')).toMatch('Đăng nhập');
  expect(blocked('free', 'pro')).toMatch('Pro');
});

test('khách hết lượt trong ngày, sang ngày mới đếm lại', () => {
  localStorage.clear();
  expect([1, 2, 3].map(() => takeGuestTurn(2, 'a'))).toEqual([true, true, false]);
  expect(takeGuestTurn(2, 'b')).toBe(true);
});
