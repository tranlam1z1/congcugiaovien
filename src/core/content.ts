/** Thông báo và trang tĩnh do admin soạn (PRD mục 6). Chưa có hoặc API lỗi thì dùng bản trong code. */
import { useEffect } from 'react';
import { ACCOUNTS } from './access';
import { api } from './account';
import { useLocalState } from './storage/useLocalState';

export type Notice = { text: string; link: string; from: string; to: string };
export type Content = { notice: Notice; pages: { about: string; privacy: string; faq: string } };

export const EMPTY_CONTENT: Content = {
  notice: { text: '', link: '', from: '', to: '' },
  pages: { about: '', privacy: '', faq: '' },
};

/** `day` dạng YYYY-MM-DD; để trống `from`/`to` là không giới hạn. */
export const activeNotice = (notice: Notice, day: string) =>
  notice.text.trim() && (!notice.from || day >= notice.from) && (!notice.to || day <= notice.to)
    ? notice
    : null;

let pending: Promise<Content> | null = null;

export function useContent() {
  const [content, setContent] = useLocalState<Content>('content', EMPTY_CONTENT);
  useEffect(() => {
    if (!ACCOUNTS) return;
    (pending ??= api<Content>('content').finally(() => (pending = null)))
      .then(setContent)
      .catch((error: unknown) => console.warn(error));
  }, [setContent]);
  return content;
}
