import { useCallback, useEffect, useState } from 'react';
import { api } from '@/core/account';

export const DRAFT_SAVED = 'Đã lưu nháp. Quản trị viên bấm Xuất bản thì web mới đổi.';

/** Bản đang soạn của một mục: nháp nếu có, không thì bản đang chạy. */
export function useDraft<T>(key: 'config' | 'content' | 'vocab' | 'bank') {
  const [value, setValue] = useState<T>();
  const [status, setStatus] = useState('');

  useEffect(() => {
    api<{ draft: boolean; value: T }>(`admin/draft?key=${key}`).then(
      (loaded) => {
        setValue(loaded.value);
        if (loaded.draft) setStatus('Đang sửa bản nháp chưa xuất bản.');
      },
      (cause: Error) => setStatus(cause.message),
    );
  }, [key]);

  const save = useCallback(
    async (body: unknown) => {
      try {
        await api(`admin/${key}`, body);
        setStatus(DRAFT_SAVED);
      } catch (cause) {
        setStatus((cause as Error).message);
      }
    },
    [key],
  );

  return { value, setValue, status, setStatus, save };
}
