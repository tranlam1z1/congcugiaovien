/** Mở và vẽ trang PDF bằng pdfjs (phân tích file chạy trong worker riêng của nó). */
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

/** Quá mức này canvas của nhiều trình duyệt báo lỗi. */
const MAX_PIXELS = 36_000_000;

export class PdfOpenError extends Error {}

export async function openPdfRenderer(name: string, data: Uint8Array) {
  // Chỉ nạp khi cần: thư viện không chạy được lúc dựng sẵn HTML.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const task = pdfjs.getDocument({ data });
  let document;
  try {
    document = await task.promise;
  } catch (error) {
    void task.destroy();
    throw new PdfOpenError(
      (error as Error).name === 'PasswordException'
        ? `“${name}” có mật khẩu. Hãy gỡ mật khẩu rồi chọn lại.`
        : `Không đọc được “${name}”. File có thể bị hỏng hoặc không phải PDF.`,
    );
  }
  return {
    pages: document.numPages,
    /** Vẽ trang (tính từ 0) lên canvas nền trắng. `reduced`: đã phải hạ độ phân giải. */
    async render(index: number, dpi: number) {
      const page = await document.getPage(index + 1);
      const base = page.getViewport({ scale: 1 });
      const wanted = dpi / 72;
      const scale = Math.min(wanted, Math.sqrt(MAX_PIXELS / (base.width * base.height)));
      const viewport = page.getViewport({ scale });
      const canvas = window.document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport, background: '#ffffff' }).promise;
      page.cleanup();
      return { canvas, reduced: scale < wanted - 0.001 };
    },
    close: () => void task.destroy(),
  };
}

export type PdfRenderer = Awaited<ReturnType<typeof openPdfRenderer>>;
