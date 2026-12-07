import { useEffect, useState } from 'react';
import { createHandwriting, type Handwriting } from './cursive';
import { anyHandwritingFont } from './handwritingFonts';

const loading = new Map<string, Promise<Handwriting>>();

function load(fontId: string) {
  const { url, xHeight } = anyHandwritingFont(fontId);
  let font = loading.get(url);
  if (!font) {
    font = fetch(url)
      .then(async (response) => {
        if (!response.ok) throw new Error(`Không tải được font (${response.status})`);
        return createHandwriting(new Uint8Array(await response.arrayBuffer()), xHeight);
      })
      .catch((error: unknown) => {
        // Lần mở sau được thử lại.
        loading.delete(url);
        throw error;
      });
    loading.set(url, font);
  }
  return font;
}

/**
 * Font chữ viết tay (mặc định Playwrite VN, xem `handwritingFonts.ts`);
 * `failed` khi không tải được, `retry` để thử lại.
 */
export function useHandwriting(enabled = true, fontId = 'playwrite') {
  const [state, setState] = useState<{ font: Handwriting | null; failed: boolean }>({
    font: null,
    failed: false,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setState({ font: null, failed: false });
      return;
    }
    let current = true;
    setState({ font: null, failed: false });
    load(fontId)
      .then((font) => current && setState({ font, failed: false }))
      .catch((error: unknown) => {
        console.error(error);
        if (current) setState({ font: null, failed: true });
      });
    return () => {
      current = false;
    };
  }, [attempt, enabled, fontId]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}
