/** Đếm ẩn danh cho trang Tổng quan: không cookie, không ID. */
import { ACCOUNTS } from './access';

const send = (path: string, body: unknown) => {
  if (!ACCOUNTS) return;
  fetch(`/api/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    credentials: 'omit',
    keepalive: true,
  }).catch(() => {});
};

export const reportSearchMiss = (q: string) => send('tim-khong-ra', { q });

/**
 * Thông báo lỗi tự ném có thể chứa tên file hoặc tên học sinh, nên chỉ gửi loại lỗi và vị trí.
 * Lỗi của trình duyệt (TypeError…) thì gửi thêm câu báo, bỏ phần trong ngoặc kép.
 */
export function describeError(error: unknown, file = '', line = 0, column = 0): string {
  const name = error instanceof Error ? error.name : 'Error';
  const builtIn = ['TypeError', 'ReferenceError', 'RangeError'].includes(name);
  const message = builtIn ? `: ${(error as Error).message.replace(/(["'`]).*?\1/g, '…')}` : '';
  const frame = error instanceof Error ? error.stack?.match(/([^/\s(]+\.[jt]sx?)[^:\s]*:(\d+):(\d+)/) : null;
  const at = file ? `${file.split('/').pop()}:${line}:${column}` : frame ? `${frame[1]}:${frame[2]}:${frame[3]}` : '';
  return `${name}${message}${at && ` (${at})`}`.slice(0, 200);
}

const sent = new Set<string>();
const report = (message: string) => {
  // Một lỗi lặp trong vòng vẽ không được bắn hàng loạt.
  if (sent.size >= 5 || sent.has(message)) return;
  sent.add(message);
  send('loi', { message });
};

if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    // Bỏ lỗi của tiện ích trình duyệt và script bên ngoài.
    if (!event.filename.startsWith(location.origin)) return;
    report(describeError(event.error, event.filename, event.lineno, event.colno));
  });
  window.addEventListener('unhandledrejection', (event) => report(describeError(event.reason)));
}
