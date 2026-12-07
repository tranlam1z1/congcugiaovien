/** Ghép trang ngoài luồng giao diện. File không rời khỏi máy. */
import { nup, type Settings } from './nup';

export type Job = { file: File; settings: Settings; firstOnly: boolean };
export type Message = { data: Uint8Array } | { error: string };

self.onmessage = async ({ data: { file, settings, firstOnly } }: MessageEvent<Job>) => {
  try {
    self.postMessage({ data: await nup(await file.arrayBuffer(), settings, firstOnly) } satisfies Message);
  } catch (error) {
    console.error(error);
    self.postMessage({ error: 'Chưa ghép được. File có thể bị khóa bằng mật khẩu, quá lớn hoặc bị hỏng.' } satisfies Message);
  }
};
