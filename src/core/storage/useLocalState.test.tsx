// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { useLocalState } from './useLocalState';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const EMPTY: object = {};
const DEFAULTS = { title: '', count: 3 };

test('hai nơi đọc cùng khoá với mặc định khác nhau: mỗi nơi giữ mặc định của mình', () => {
  const saved = renderHook(() => useLocalState<object>('thu', EMPTY));
  const tool = renderHook(() => useLocalState('thu', DEFAULTS));
  expect(tool.result.current[0]).toEqual(DEFAULTS);
  expect(saved.result.current[0]).toEqual({});

  act(() => saved.result.current[1]({ title: 'Mới' }));
  expect(tool.result.current[0]).toEqual({ title: 'Mới', count: 3 });
  expect(saved.result.current[0]).toEqual({ title: 'Mới' });
});
