import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/core/account';

export const DRAFT_SAVED = 'Đã lưu nháp. Quản trị viên bấm Xuất bản thì web mới đổi.';

let unsaved = false;
/** Gọi trước khi rời mục đang soạn: `true` là được rời. */
export const confirmLeave = () => !unsaved || confirm('Nội dung vừa sửa chưa lưu nháp. Rời đi sẽ mất. Tiếp tục?');

/** Bản đang soạn của một mục: nháp nếu có, không thì bản đang chạy. */
export function useDraft<T>(key: 'config' | 'content' | 'vocab' | 'bank') {
  const [value, setLoaded] = useState<T>();
  const [status, setStatus] = useState('');
  const edits = useRef(0);
  const setValue = useCallback((next: T) => {
    edits.current++;
    unsaved = true;
    setLoaded(next);
  }, []);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (unsaved) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      unsaved = false;
    };
  }, []);

  useEffect(() => {
    api<{ draft: boolean; value: T }>(`admin/draft?key=${key}`).then(
      (loaded) => {
        setLoaded(loaded.value);
        if (loaded.draft) setStatus('Đang sửa bản nháp chưa xuất bản.');
      },
      (cause: Error) => setStatus(cause.message),
    );
  }, [key]);

  const save = useCallback(
    async (body: unknown) => {
      const sent = edits.current;
      try {
        await api(`admin/${key}`, body);
        // Sửa tiếp trong lúc đang gửi thì vẫn là chưa lưu.
        if (sent === edits.current) unsaved = false;
        setStatus(DRAFT_SAVED);
      } catch (cause) {
        setStatus((cause as Error).message);
      }
    },
    [key],
  );

  return { value, setValue, status, setStatus, save };
}
