/** Đóng dấu ngoài luồng giao diện. File không rời khỏi máy. */
import fontUrl from '@expo-google-fonts/be-vietnam-pro/700Bold/BeVietnamPro_700Bold.ttf?url';
import { ToolError } from '../cong-cu-pdf-anh/pdfOps';
import { stamp, type StampSettings } from './stamp';

export type Job = { file: File; settings: StampSettings; pages?: number[]; previewOnly: boolean };

export type Message =
  | { type: 'progress'; done: number; total: number }
  | { type: 'done'; data: Uint8Array }
  | { type: 'error'; message: string };

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<Job>) => void) | null;
  postMessage: (message: Message, transfer?: Transferable[]) => void;
};

scope.onmessage = async ({ data: { file, settings, pages, previewOnly } }) => {
  try {
    const response = await fetch(fontUrl);
    if (!response.ok) throw new ToolError('Không tải được font. Kiểm tra mạng rồi thử lại.');
    const data = await stamp({ name: file.name, data: await file.arrayBuffer() }, settings, {
      font: await response.arrayBuffer(),
      pages,
      previewOnly,
      onProgress: (done, total) => scope.postMessage({ type: 'progress', done, total }),
    });
    scope.postMessage({ type: 'done', data }, [data.buffer]);
  } catch (error) {
    console.error(error);
    scope.postMessage({
      type: 'error',
      message:
        error instanceof ToolError ? error.message : 'Chưa xử lý được. File có thể quá lớn hoặc bị hỏng.',
    });
  }
};
