// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { blocked, overLimit, takeGuestTurn } from './account';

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

test('giới hạn tùy chọn theo gói', () => {
  expect(overLimit('guest', 'phieu-toan', { copies: 1, students: ' ', logo: '' })).toBeNull();
  expect(overLimit('guest', 'phieu-toan', { copies: 2 })).toMatch('tối đa 1');
  expect(overLimit('free', 'phieu-toan', { copies: 4 })).toMatch('tối đa 3');
  expect(overLimit('free', 'bingo', { cards: 60 })).toBeNull();
  expect(overLimit('free', 'phieu-toan', { students: 'An' })).toMatch('tên học sinh');
  expect(overLimit('free', 'giay-o-ly', { logo: 'data:x' })).toMatch('Logo');
  expect(overLimit('free', 'tao-ma-qr', { logo: 'data:x' })).toBeNull();
  expect(overLimit('pro', 'phieu-toan', { copies: 60, students: 'An', logo: 'x' })).toBeNull();
});

test('dùng số đề và tên gói admin đặt', () => {
  expect(overLimit('guest', 'phieu-toan', { copies: 2 }, { copiesGuest: 2 })).toBeNull();
  expect(overLimit('free', 'phieu-toan', { copies: 3 }, { copiesFree: 2 })).toContain('tối đa 2');
  expect(blocked('free', 'pro', { pro: 'Vàng' })).toContain('gói Vàng');
});
