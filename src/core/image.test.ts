// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { readImageFile } from './image';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('ảnh vượt số ký tự thì thu nhỏ tới khi vừa', async () => {
  class FakeImage {
    naturalWidth = 1200;
    naturalHeight = 600;
    onload = () => {};
    set src(_: string) {
      queueMicrotask(() => this.onload());
    }
  }
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('URL', { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: () => {} } as never);
  // Ảnh giả: mỗi điểm ảnh một ký tự.
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(function (this: HTMLCanvasElement) {
    return 'x'.repeat(this.width * this.height);
  });
  const file = new File([''], 'a.jpg');
  expect((await readImageFile(file, 600)).length).toBe(600 * 300);
  const small = (await readImageFile(file, 600, 50_000)).length;
  expect(small).toBeLessThanOrEqual(50_000);
  expect(small).toBeGreaterThan(25_000);
});
