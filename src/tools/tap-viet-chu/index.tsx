import andika from '@expo-google-fonts/andika/400Regular/Andika_400Regular.ttf?url';
import playwrite from '@expo-google-fonts/playwrite-vn/400Regular/PlaywriteVN_400Regular.ttf?url';
import { useEffect, useMemo, useState } from 'react';
import { HeaderFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { ToolLayout } from '@/components/ToolLayout';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { ContentFields, LibraryFields, PaperFields, WritingFields } from './Fields';
import { createShaper, type Shaper } from './glyphs';
import { DEFAULTS, drawGrid, layoutPages, resolve, samplesOf, type Settings } from './layout';
import { WorksheetPage } from './Pages';

const FONT_URLS: Record<Settings['fontId'], string> = { 'playwrite-vn': playwrite, andika };
const shapers = new Map<string, Shaper>();

/** Tải font một lần; trả về null khi đang tải. */
function useShaper(url: string) {
  const [state, setState] = useState<{ url: string; shaper?: Shaper }>({ url });
  useEffect(() => {
    let current = true;
    const done = (shaper?: Shaper) => current && setState({ url, shaper });
    const cached = shapers.get(url);
    if (cached) done(cached);
    else {
      fetch(url)
        .then(async (response) => {
          if (!response.ok) throw new Error(`Không tải được font (${response.status})`);
          const shaper = createShaper(new Uint8Array(await response.arrayBuffer()));
          shapers.set(url, shaper);
          done(shaper);
        })
        .catch((cause) => {
          console.error(cause);
          if (current) setFailed(url);
        });
    }
    return () => {
      current = false;
    };
  }, [url]);
  const [failed, setFailed] = useState('');
  return { shaper: state.url === url ? state.shaper : undefined, failed: failed === url };
}

export default function TapVietChu({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const settings = resolve(options);
  const { shaper, failed } = useShaper(FONT_URLS[settings.fontId]);

  const sheet = useMemo(() => {
    if (!shaper) return null;
    const current = resolve(options);
    return {
      pages: layoutPages(options, current, shaper),
      grid: drawGrid(options, current),
      missing: [...new Set(samplesOf(options.text).flatMap((line) => shaper(line).missing))],
    };
  }, [options, shaper]);

  const props = { options, onChange: patch };

  return (
    <ToolLayout
      tool={tool}
      paper={settings.paper}
      orientation={settings.orientation}
      onReset={reset}
      actions={
        <>
          {failed && <p role="alert">Chưa tải được font chữ. Bạn tải lại trang để thử lại.</p>}
          {sheet && sheet.missing.length > 0 && (
            <p role="alert">Font không có ký tự: {sheet.missing.join(' ')}</p>
          )}
        </>
      }
      options={[
        { title: 'Nội dung', content: <ContentFields {...props} /> },
        { title: 'Kiểu luyện viết', content: <WritingFields {...props} /> },
        { title: 'Dòng kẻ và giấy', content: <PaperFields {...props} /> },
        {
          title: 'Đầu phiếu',
          content: (
            <HeaderFields
              value={{ ...COMMON_DEFAULTS, ...options, font: COMMON_DEFAULTS.font }}
              // Chỉ phát ra title, school, showNameLine.
              onChange={(changes) => patch(changes as Partial<typeof DEFAULTS>)}
              defaultTitle=""
            />
          ),
        },
        { title: 'Phiếu đã lưu', content: <LibraryFields {...props} /> },
      ]}
    >
      {shaper &&
        sheet?.pages.map((rows, page) => (
          <WorksheetPage
            key={page}
            rows={rows}
            grid={sheet.grid}
            page={page}
            pageCount={sheet.pages.length}
            options={options}
            settings={settings}
            shape={shaper}
          />
        ))}
    </ToolLayout>
  );
}
