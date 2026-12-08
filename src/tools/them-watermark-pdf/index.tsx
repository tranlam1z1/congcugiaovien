import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckboxField, ColorField, NumberField, SelectField, TextField } from '@/components/fields';
import { ImageField } from '@/components/ImageField';
import { saveFile } from '@/core/download';
import { intIn, oneOf } from '@/core/options';
import { openPdfRenderer } from '@/core/pdfRender';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { baseName, formatSize, parseRanges } from '../cong-cu-pdf-anh/ranges';
import { confirmSize, FilePicker, isPdf } from '../cong-cu-pdf-anh/shared';
import { NUMBER_FORMATS, POSITIONS, type Position } from './positions';
import type { StampSettings } from './stamp';
import type { Job, Message } from './worker';

const DEFAULTS: StampSettings = {
  mark: 'chu',
  text: 'TÀI LIỆU NỘI BỘ',
  size: 48,
  color: '#c62828',
  logo: '',
  logoWidth: 30,
  opacity: 25,
  angle: 45,
  position: 'giua',
  tile: false,
  numbers: true,
  numberFormat: NUMBER_FORMATS[0],
  numberPosition: 'duoi-giua',
  numberSize: 11,
  start: 1,
};

const POSITION_LABEL: Record<Position, string> = {
  'tren-trai': 'Trên, trái',
  'tren-giua': 'Trên, giữa',
  'tren-phai': 'Trên, phải',
  'giua-trai': 'Giữa, trái',
  giua: 'Chính giữa',
  'giua-phai': 'Giữa, phải',
  'duoi-trai': 'Dưới, trái',
  'duoi-giua': 'Dưới, giữa',
  'duoi-phai': 'Dưới, phải',
};
const positionOptions = (list: readonly Position[]) => list.map((value) => ({ value, label: POSITION_LABEL[value] }));
const EDGE_POSITIONS = POSITIONS.filter((p) => p.startsWith('tren') || p.startsWith('duoi'));

type Status =
  | { type: 'idle' }
  | { type: 'working'; done: number; total: number }
  | { type: 'done'; message: string }
  | { type: 'error'; message: string };

export default function Watermark({ tool }: { tool: ToolMeta }) {
  const [saved, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const settings: StampSettings = {
    ...saved,
    mark: oneOf(saved.mark, ['khong', 'chu', 'logo'] as const, 'chu'),
    size: intIn(saved.size, 6, 200, 48),
    logoWidth: intIn(saved.logoWidth, 5, 100, 30),
    opacity: intIn(saved.opacity, 1, 100, 25),
    angle: intIn(saved.angle, -180, 180, 45),
    position: oneOf(saved.position, POSITIONS, 'giua'),
    numberFormat: oneOf(saved.numberFormat, NUMBER_FORMATS, NUMBER_FORMATS[0]),
    numberPosition: oneOf(saved.numberPosition, EDGE_POSITIONS, 'duoi-giua'),
    numberSize: intIn(saved.numberSize, 6, 48, 11),
    start: intIn(saved.start, 0, 99999, 1),
  };
  const [file, setFile] = useState<{ file: File; pages: number } | null>(null);
  const [rangeText, setRangeText] = useState('');
  const [status, setStatus] = useState<Status>({ type: 'idle' });
  const [preview, setPreview] = useState('');
  const worker = useRef<Worker | null>(null);

  const stop = useCallback(() => {
    worker.current?.terminate();
    worker.current = null;
  }, []);
  useEffect(() => stop, [stop]);

  // Đổi tùy chọn thì hình xem thử cũ không còn đúng.
  const signature = JSON.stringify([settings, rangeText]);
  useEffect(() => setPreview(''), [signature, file]);

  const range = file && rangeText.trim() ? parseRanges(rangeText, file.pages) : null;
  const selected = range ? [...new Set(range.groups.flat())].sort((a, b) => a - b) : undefined;

  const open = async (next: File) => {
    if (!confirmSize(next.size)) return;
    stop();
    setFile(null);
    setStatus({ type: 'idle' });
    try {
      const pdf = await openPdfRenderer(next.name, new Uint8Array(await next.arrayBuffer()));
      setFile({ file: next, pages: pdf.pages });
      pdf.close();
    } catch (error) {
      console.error(error);
      setStatus({ type: 'error', message: (error as Error).message });
    }
  };

  const start = (previewOnly: boolean) => {
    if (!file) return;
    stop();
    setStatus({ type: 'working', done: 0, total: 0 });
    const next = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.current = next;
    const fail = (message: string) => {
      stop();
      setStatus({ type: 'error', message });
    };
    next.onmessage = async ({ data }: MessageEvent<Message>) => {
      if (data.type === 'progress') return setStatus({ type: 'working', done: data.done, total: data.total });
      if (data.type === 'error') return fail(data.message);
      stop();
      if (!previewOnly) {
        const name = `${baseName(file.file.name)}-dong-dau.pdf`;
        saveFile(name, data.data, 'application/pdf');
        setStatus({ type: 'done', message: `Đã tải ${name} (${formatSize(data.data.length)}).` });
        return;
      }
      try {
        const pdf = await openPdfRenderer(file.file.name, data.data);
        const { canvas } = await pdf.render(0, 72);
        setPreview(canvas.toDataURL('image/jpeg', 0.85));
        pdf.close();
        setStatus({ type: 'idle' });
      } catch (error) {
        console.error(error);
        fail('Chưa vẽ được hình xem thử.');
      }
    };
    next.onerror = (event) => {
      console.error(event);
      fail('Chưa xử lý được. Bạn tải lại trang rồi thử lại.');
    };
    next.postMessage({ file: file.file, settings, pages: selected, previewOnly } satisfies Job);
  };

  const working = status.type === 'working';
  const ready = file && !working && !range?.error;

  return (
    <div className="flex flex-col gap-4">
      <FilePicker label="Chọn file PDF" accept="application/pdf,.pdf" multiple={false} filter={isPdf} onFiles={([f]) => void open(f!)} />
      {file && (
        <p role="status" className="font-semibold">
          {file.file.name} · {file.pages} trang
        </p>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <fieldset className="card flex flex-col gap-3 p-4">
          <legend className="px-1 font-semibold">Đóng dấu</legend>
          <SelectField
            label="Loại dấu"
            value={settings.mark}
            options={[
              { value: 'chu', label: 'Chữ' },
              { value: 'logo', label: 'Logo' },
              { value: 'khong', label: 'Không đóng dấu' },
            ]}
            onChange={(mark) => patch({ mark })}
          />
          {settings.mark === 'chu' && (
            <>
              <TextField label="Chữ đóng dấu" value={settings.text} maxLength={80} onChange={(text) => patch({ text })} />
              <NumberField label="Cỡ chữ (point)" value={settings.size} min={6} max={200} onChange={(size) => patch({ size })} />
              <ColorField label="Màu chữ" value={settings.color} onChange={(color) => patch({ color })} />
            </>
          )}
          {settings.mark === 'logo' && (
            <>
              <ImageField label="Chọn logo" value={settings.logo} onChange={(logo) => patch({ logo })} />
              <NumberField label="Bề rộng logo (% trang)" value={settings.logoWidth} min={5} max={100} onChange={(logoWidth) => patch({ logoWidth })} />
            </>
          )}
          {settings.mark !== 'khong' && (
            <>
              <NumberField label="Độ đậm (%)" value={settings.opacity} min={1} max={100} onChange={(opacity) => patch({ opacity })} />
              <NumberField label="Góc xoay (độ)" value={settings.angle} min={-180} max={180} onChange={(angle) => patch({ angle })} />
              <CheckboxField label="Lặp thành lưới kín trang" checked={settings.tile} onChange={(tile) => patch({ tile })} />
              {!settings.tile && (
                <SelectField label="Vị trí dấu" value={settings.position} options={positionOptions(POSITIONS)} onChange={(position) => patch({ position })} />
              )}
            </>
          )}
        </fieldset>
        <fieldset className="card flex flex-col gap-3 p-4">
          <legend className="px-1 font-semibold">Số trang</legend>
          <CheckboxField label="Đánh số trang" checked={settings.numbers} onChange={(numbers) => patch({ numbers })} />
          {settings.numbers && (
            <>
              <SelectField
                label="Định dạng"
                value={settings.numberFormat}
                options={NUMBER_FORMATS.map((f) => ({ value: f, label: f.replace('{n}', '1').replace('{N}', '10') }))}
                onChange={(numberFormat) => patch({ numberFormat })}
              />
              <SelectField label="Vị trí số trang" value={settings.numberPosition} options={positionOptions(EDGE_POSITIONS)} onChange={(numberPosition) => patch({ numberPosition })} />
              <NumberField label="Cỡ số (point)" value={settings.numberSize} min={6} max={48} onChange={(numberSize) => patch({ numberSize })} />
              <NumberField label="Bắt đầu từ số" value={settings.start} min={0} max={99999} onChange={(value) => patch({ start: value })} />
            </>
          )}
          <TextField label="Áp dụng cho trang" value={rangeText} placeholder="Tất cả, hoặc 2-5, 8" onChange={setRangeText} />
          {range?.error && <p role="alert">{range.error}</p>}
          <button type="button" className="btn" onClick={reset}>
            Về mặc định
          </button>
        </fieldset>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" disabled={!ready} onClick={() => start(false)}>
          Tải PDF đã đóng dấu
        </button>
        <button type="button" className="btn" disabled={!ready} onClick={() => start(true)}>
          Xem thử trang đầu
        </button>
        {status.type === 'working' && (
          <>
            <progress aria-label="Tiến độ" className="h-3 w-48 accent-accent" {...(status.total ? { value: status.done, max: status.total } : {})} />
            <button
              type="button"
              className="btn"
              onClick={() => {
                stop();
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
      {preview && <img src={preview} alt="Xem thử trang đầu đã đóng dấu" className="max-h-[70dvh] w-fit max-w-full border border-line bg-white" />}
    </div>
  );
}
