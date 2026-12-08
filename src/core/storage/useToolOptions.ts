import { useCallback } from 'react';
import { useLocalState } from './useLocalState';

/** Tùy chọn đang hiển thị (đã gộp mặc định), để kiểm giới hạn gói trước khi in. */
export const shownOptions = new Map<string, object>();

/**
 * Tùy chọn của một công cụ, nhớ sau khi tải lại trang.
 * `defaults` phải là hằng số khai báo ngoài component.
 */
export function useToolOptions<T extends object>(slug: string, defaults: T) {
  const [options, setOptions, reset] = useLocalState<T>(`tool:${slug}`, defaults);
  shownOptions.set(slug, options);
  const patch = useCallback(
    (changes: Partial<T>) => setOptions((previous) => ({ ...previous, ...changes })),
    [setOptions],
  );
  return [options, patch, reset] as const;
}
