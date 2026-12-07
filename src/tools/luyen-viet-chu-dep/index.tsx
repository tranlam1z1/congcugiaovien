import { useCallback, useDeferredValue, useMemo } from 'react';
import { ToolLayout } from '@/components/ToolLayout';
import { taiFont, xttMissing } from '@/core/handwriting/xtt';
import { MAX_PAGES } from '@/core/handwriting/lines';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { buildClusters, layoutPages, rowsPerPage } from './layout';
import { ContentFields, FontFields, HeaderFields, PaperFields, RowFields } from './OptionFields';
import { DEFAULTS, resolve } from './options';
import { PhieuPage } from './Pages';

export default function LuyenVietChuDep({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const phieu = resolve(options);

  // Gõ vào ô nhập phải mượt: bản xem trước theo sau một nhịp.
  const shown = useDeferredValue(options);
  const missing = useMemo(() => xttMissing(options.noiDung), [options.noiDung]);

  const { pages, dropped, long, preview } = useMemo(() => {
    const preview = resolve(shown);
    const { clusters, long } = buildClusters(preview);
    return { ...layoutPages(clusters, rowsPerPage(preview)), long, preview };
  }, [shown]);

  const { fontMau, fontTo } = preview;
  const beforePrint = useCallback(
    () => taiFont([fontMau.family, fontTo.family]),
    [fontMau.family, fontTo.family],
  );

  const notice =
    pages.length === 0 ? (
      <p role="status">Nhập chữ cần luyện ở mục “Nội dung” để tạo phiếu.</p>
    ) : dropped > 0 ? (
      <p role="alert">
        Nội dung quá dài: chỉ in {MAX_PAGES} trang, bỏ {dropped} dòng cuối.
      </p>
    ) : long.length > 0 ? (
      <p role="status">
        Dòng {long.join(', ')} dài hơn một dòng kẻ nên được ngắt xuống dòng dưới.
      </p>
    ) : null;

  const props = { options, phieu, onChange: patch };

  return (
    <ToolLayout
      tool={tool}
      onReset={reset}
      actions={notice}
      beforePrint={beforePrint}
      options={[
        { title: 'Nội dung', content: <ContentFields options={options} onChange={patch} missing={missing} /> },
        { title: 'Kiểu chữ và màu', content: <FontFields {...props} /> },
        { title: 'Số dòng', content: <RowFields {...props} /> },
        { title: 'Ô li', content: <PaperFields {...props} /> },
        { title: 'Đầu phiếu', content: <HeaderFields {...props} /> },
      ]}
    >
      {pages.map((rows, i) => (
        <PhieuPage key={i} phieu={preview} rows={rows} />
      ))}
    </ToolLayout>
  );
}
