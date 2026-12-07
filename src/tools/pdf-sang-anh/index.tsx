import { useEffect, useRef, useState } from 'react';
import { SelectField, TextField } from '@/components/fields';
import { saveFile } from '@/core/download';
import { oneOf } from '@/core/options';
import { openPdfRenderer, PdfOpenError, type PdfRenderer } from '@/core/pdfRender';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { createZip, type ZipEntry } from '@/core/zip';
import { baseName, formatSize, parseRanges } from '../cong-cu-pdf-anh/ranges';
import { confirmSize, FilePicker, isPdf } from '../cong-cu-pdf-anh/shared';

const DPIS = [72, 96, 150, 200, 300] as const;

const DEFAULTS = {
  format: 'png' as 'png' | 'jpg',
  dpi: 150 as (typeof DPIS)[number],
};

type Status =
  | { type: 'idle' }
  | { type: 'working'; done: number; total: number }
  | { type: 'done'; message: string }
  | { type: 'error'; message: string };

const FAILED = 'Chưa xử lý được. File có thể quá lớn so với máy; thử ít trang hơn hoặc giảm độ phân giải.';

export default function PdfSangAnh({ tool }: { tool: ToolMeta }) {
  const [options, patch] = useToolOptions(tool.slug, DEFAULTS);
  const format = oneOf(options.format, ['png', 'jpg'] as const, 'png');
  const dpi = oneOf(options.dpi, DPIS, 150);
  const [source, setSource] = useState<{ name: string; pdf: PdfRenderer } | null>(null);
  const [pages, setPages] = useState('');
  const [status, setStatus] = useState<Status>({ type: 'idle' });
  const [previews, setPreviews] = useState<string[]>([]);
  /** Tăng lên để việc đang chạy tự dừng. */
  const run = useRef(0);
  const opening = useRef(0);

  useEffect(() => () => void run.current++, []);
  useEffect(() => () => source?.pdf.close(), [source]);

  // Hình xem trước của tối đa 12 trang đầu, vẽ lần lượt.
  useEffect(() => {
    if (!source) return;
    let stopped = false;
    setPreviews([]);
    void (async () => {
      for (let i = 0; i < Math.min(12, source.pdf.pages); i++) {
        try {
          const { canvas } = await source.pdf.render(i, 20);
          if (stopped) return;
          setPreviews((list) => [...list, canvas.toDataURL('image/jpeg', 0.7)]);
        } catch {
          return;
        }
      }
    })();
    return () => {
      stopped = true;
    };
  }, [source]);

  const open = async (file: File) => {
    if (!confirmSize(file.size)) return;
    const id = ++opening.current;
    run.current++;
    setSource(null);
    setStatus({ type: 'idle' });
    setPages('');
    try {
      const pdf = await openPdfRenderer(file.name, new Uint8Array(await file.arrayBuffer()));
      if (id === opening.current) setSource({ name: file.name, pdf });
      else pdf.close();
    } catch (error) {
      console.error(error);
      setStatus({ type: 'error', message: error instanceof PdfOpenError ? error.message : FAILED });
    }
  };

  const range = source && pages.trim() ? parseRanges(pages, source.pdf.pages) : null;
  const selected = !source
    ? []
    : range
      ? [...new Set(range.groups.flat())].sort((a, b) => a - b)
      : Array.from({ length: source.pdf.pages }, (_, i) => i);

  const convert = async () => {
    if (!source) return;
    const id = ++run.current;
    const base = baseName(source.name);
    const type = format === 'png' ? 'image/png' : 'image/jpeg';
    const files: ZipEntry[] = [];
    let reduced = false;
    setStatus({ type: 'working', done: 0, total: selected.length });
    try {
      for (const [n, index] of selected.entries()) {
        const result = await source.pdf.render(index, dpi);
        const blob = await new Promise<Blob | null>((done) => result.canvas.toBlob(done, type, 0.92));
        // Trả bộ nhớ của canvas ngay.
        result.canvas.width = result.canvas.height = 0;
        if (id !== run.current) return;
        if (!blob) throw new Error('Không tạo được ảnh');
        reduced ||= result.reduced;
        files.push({ name: `${base}-trang-${index + 1}.${format}`, data: new Uint8Array(await blob.arrayBuffer()) });
        setStatus({ type: 'working', done: n + 1, total: selected.length });
      }
      const single = files.length === 1;
      const name = single ? files[0]!.name : `${base}-anh.zip`;
      const data = single ? files[0]!.data : createZip(files);
      saveFile(name, data, single ? type : 'application/zip');
      setStatus({
        type: 'done',
        message: `Đã tải ${name} (${formatSize(data.length)}).${reduced ? ' Trang quá lớn nên một số ảnh đã được giảm độ phân giải.' : ''}`,
      });
    } catch (error) {
      console.error(error);
      if (id === run.current) setStatus({ type: 'error', message: FAILED });
    }
  };

  const working = status.type === 'working';

  return (
    <div className="flex flex-col gap-4">
      <FilePicker label="Chọn file PDF" accept="application/pdf,.pdf" multiple={false} filter={isPdf} onFiles={([file]) => void open(file!)} />
      {source && (
        <>
          <p role="status" className="font-semibold">
            {source.name} · {source.pdf.pages} trang
          </p>
          <ol aria-label="Xem trước" className="flex flex-wrap gap-2">
            {previews.map((url, i) => (
              <li key={i} className="flex flex-col items-center">
                <img src={url} alt={`Trang ${i + 1}`} className="max-h-36 border border-line bg-white" />
                <span className="text-sm">{i + 1}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <SelectField
          label="Định dạng ảnh"
          value={format}
          options={[
            { value: 'png', label: 'PNG (nét, nặng hơn)' },
            { value: 'jpg', label: 'JPG (nhẹ)' },
          ]}
          onChange={(value) => patch({ format: value })}
        />
        <SelectField
          label="Độ phân giải"
          value={String(dpi)}
          options={DPIS.map((d) => ({ value: String(d), label: `${d} dpi` }))}
          onChange={(value) => patch({ dpi: Number(value) as (typeof DPIS)[number] })}
        />
        <TextField label="Trang cần xuất" value={pages} placeholder="Tất cả, hoặc 1-3, 5" onChange={setPages} />
      </div>
      {range?.error && <p role="alert">{range.error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" disabled={!selected.length || working} onClick={() => void convert()}>
          {working ? 'Đang xử lý…' : selected.length > 1 ? `Tải ${selected.length} ảnh (zip)` : 'Tải ảnh'}
        </button>
        {status.type === 'working' && (
          <>
            <progress aria-label="Tiến độ" className="h-3 w-48 accent-accent" value={status.done} max={status.total} />
            <span className="tabular-nums">
              {status.done}/{status.total}
            </span>
            <button
              type="button"
              className="btn"
              onClick={() => {
                run.current++;
                setStatus({ type: 'idle' });
              }}
            >
              Dừng
            </button>
          </>
        )}
      </div>
      <p role="status">{status.type === 'done' && status.message}</p>
      {status.type === 'error' && (
        <p role="alert" className="rounded-lg border-2 border-accent bg-surface p-3">
          {status.message}
        </p>
      )}
    </div>
  );
}
