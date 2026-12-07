import { useEffect, useRef, useState } from 'react';
import { CheckboxField, NumberField, SelectField } from '@/components/fields';
import { saveFile } from '@/core/download';
import { intIn, oneOf } from '@/core/options';
import { openPdfRenderer } from '@/core/pdfRender';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { baseName } from '../cong-cu-pdf-anh/ranges';
import { confirmSize, FilePicker, isPdf } from '../cong-cu-pdf-anh/shared';
import { PER_SHEET, type Settings } from './nup';
import type { Job, Message } from './worker';

const DEFAULTS: Settings = { perSheet: 2, booklet: false, border: true, gap: 4 };

export default function GhepTrang({ tool }: { tool: ToolMeta }) {
  const [saved, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const settings: Settings = {
    perSheet: oneOf(saved.perSheet, PER_SHEET, 2),
    booklet: saved.booklet === true,
    border: saved.border === true,
    gap: intIn(saved.gap, 0, 20, 4),
  };
  const [file, setFile] = useState<File | null>(null);
  const [working, setWorking] = useState(false);
  const [status, setStatus] = useState('');
  const [preview, setPreview] = useState('');
  const worker = useRef<Worker | null>(null);
  const stop = () => {
    worker.current?.terminate();
    worker.current = null;
    setWorking(false);
  };
  useEffect(() => () => worker.current?.terminate(), []);
  const signature = JSON.stringify(settings);
  useEffect(() => setPreview(''), [signature, file]);

  const run = (firstOnly: boolean) => {
    if (!file) return;
    stop();
    setStatus('');
    setWorking(true);
    const next = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.current = next;
    next.onmessage = async ({ data }: MessageEvent<Message>) => {
      stop();
      if ('error' in data) return setStatus(data.error);
      if (!firstOnly) {
        const name = `${baseName(file.name)}-ghep-trang.pdf`;
        saveFile(name, data.data, 'application/pdf');
        return setStatus(`Đã tải ${name}.`);
      }
      try {
        const pdf = await openPdfRenderer(file.name, data.data);
        const { canvas } = await pdf.render(0, 72);
        setPreview(canvas.toDataURL('image/jpeg', 0.85));
        pdf.close();
      } catch (error) {
        console.error(error);
        setStatus('Chưa vẽ được hình xem thử.');
      }
    };
    next.onerror = (event) => {
      console.error(event);
      stop();
      setStatus('Chưa xử lý được. Bạn tải lại trang rồi thử lại.');
    };
    next.postMessage({ file, settings, firstOnly } satisfies Job);
  };

  return (
    <div className="flex flex-col gap-4">
      <FilePicker
        label="Chọn file PDF"
        accept="application/pdf,.pdf"
        multiple={false}
        filter={isPdf}
        onFiles={([next]) => {
          if (!next || !confirmSize(next.size)) return;
          stop();
          setStatus('');
          setFile(next);
        }}
      />
      {file && <p className="font-semibold">{file.name}</p>}
      <fieldset className="card flex max-w-xl flex-col gap-3 p-4">
        <legend className="px-1 font-semibold">Cách ghép</legend>
        <CheckboxField label="In thành sách gấp đôi" checked={settings.booklet} onChange={(booklet) => patch({ booklet })} />
        {settings.booklet ? (
          <p>In hai mặt, chọn “lật theo cạnh ngắn”, xếp chồng các tờ rồi gấp đôi.</p>
        ) : (
          <SelectField label="Số trang trên một tờ" value={String(settings.perSheet)} options={PER_SHEET.map((n) => ({ value: String(n), label: `${n} trang` }))} onChange={(value) => patch({ perSheet: Number(value) })} />
        )}
        <CheckboxField label="Kẻ viền quanh mỗi trang" checked={settings.border} onChange={(border) => patch({ border })} />
        <NumberField label="Khoảng cách giữa các trang (mm)" value={settings.gap} min={0} max={20} onChange={(gap) => patch({ gap })} />
        <button type="button" className="btn" onClick={reset}>
          Về mặc định
        </button>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" disabled={!file || working} onClick={() => run(false)}>
          Tải PDF đã ghép
        </button>
        <button type="button" className="btn" disabled={!file || working} onClick={() => run(true)}>
          Xem thử tờ đầu
        </button>
        {working && (
          <>
            <progress aria-label="Tiến độ" className="h-3 w-48 accent-accent" />
            <button type="button" className="btn" onClick={stop}>
              Dừng
            </button>
          </>
        )}
      </div>
      <p role="status">{status}</p>
      {preview && <img src={preview} alt="Xem thử tờ đầu đã ghép" className="max-h-[70dvh] w-fit max-w-full border border-line bg-white" />}
    </div>
  );
}
