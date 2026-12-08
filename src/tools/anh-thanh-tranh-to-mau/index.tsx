import { useEffect, useState } from 'react';
import { CheckboxField, NumberField, SelectField, TextField } from '@/components/fields';
import { ImageField } from '@/components/ImageField';
import { ToolLayout } from '@/components/ToolLayout';
import { loadImage, readImageFile } from '@/core/image';
import { intIn, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { FitLine } from '@/core/print/FitLine';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import type { Job } from './worker';

const DEFAULTS = { detail: 5, thickness: 2, orientation: 'portrait' as 'portrait' | 'landscape', crop: false, cropX: 50, cropY: 50, title: '' };
const MAX_SIDE = 1200;

export default function AnhThanhTranh({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const detail = intIn(options.detail, 1, 10, 5);
  const thickness = intIn(options.thickness, 1, 6, 2);
  const orientation = oneOf(options.orientation, ['portrait', 'landscape'] as const, 'portrait');
  // Ảnh chỉ nằm trong bộ nhớ của trang, không lưu lại.
  const cropX = intIn(options.cropX, 0, 100, 50);
  const cropY = intIn(options.cropY, 0, 100, 50);
  const [source, setSource] = useState('');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const box = orientation === 'portrait' ? { width: 186, height: 260 } : { width: 273, height: 173 };

  useEffect(() => {
    setResult('');
    setError('');
    if (!source) return;
    let cancelled = false;
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    const fail = (cause: unknown) => {
      console.error(cause);
      if (!cancelled) setError('Chưa xử lý được ảnh này. Chọn ảnh khác.');
    };
    loadImage(source).then((image) => {
      if (cancelled) return;
      // Cắt đầy khung theo tỉ lệ khung; vị trí cắt 0% là mép trái/trên.
      const ratio = box.width / box.height;
      const w = options.crop ? Math.min(image.naturalWidth, image.naturalHeight * ratio) : image.naturalWidth;
      const h = options.crop ? Math.min(image.naturalHeight, image.naturalWidth / ratio) : image.naturalHeight;
      const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const context = canvas.getContext('2d')!;
      context.drawImage(image, ((image.naturalWidth - w) * cropX) / 100, ((image.naturalHeight - h) * cropY) / 100, w, h, 0, 0, canvas.width, canvas.height);
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
      worker.onmessage = ({ data: out }: MessageEvent<Uint8ClampedArray<ArrayBuffer>>) => {
        context.putImageData(new ImageData(out, canvas.width, canvas.height), 0, 0);
        setResult(canvas.toDataURL('image/png'));
      };
      worker.onerror = fail;
      worker.postMessage({ data, width: canvas.width, height: canvas.height, detail, thickness } satisfies Job);
    }, fail);
    return () => {
      cancelled = true;
      worker.terminate();
    };
  }, [source, detail, thickness, options.crop, cropX, cropY, box.width, box.height]);

  const picker = (
    <label className="btn btn-primary w-fit cursor-pointer focus-within:outline-3 focus-within:outline-accent">
      Chọn ảnh
      <input
        type="file"
        className="sr-only"
        accept="image/png,image/jpeg,image/webp"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          try {
            setSource(await readImageFile(file, MAX_SIDE));
          } catch {
            setError('Chưa mở được ảnh này. Chọn file PNG hoặc JPG khác.');
          }
        }}
      />
    </label>
  );

  return (
    <ToolLayout
      tool={tool}
      orientation={orientation}
      onReset={() => {
        setSource('');
        reset();
      }}
      editor={
        <div className="flex flex-wrap items-center gap-3">
          {picker}
          <p role="status">{error || (source && !result ? 'Đang vẽ nét…' : '')}</p>
        </div>
      }
      options={[
        {
          title: 'Nét vẽ',
          content: (
            <>
              <NumberField label="Độ chi tiết (1–10)" value={detail} min={1} max={10} onChange={(value) => patch({ detail: value })} />
              <NumberField label="Độ dày nét (1–6)" value={thickness} min={1} max={6} onChange={(value) => patch({ thickness: value })} />
              <ImageField label="Đổi ảnh" value={source} onChange={setSource} />
            </>
          ),
        },
        {
          title: 'Trang in',
          content: (
            <>
              <SelectField label="Hướng giấy" value={orientation} options={[{ value: 'portrait', label: 'Dọc' }, { value: 'landscape', label: 'Ngang' }]} onChange={(value) => patch({ orientation: value })} />
              <CheckboxField label="Cắt ảnh cho đầy khung" checked={options.crop} onChange={(crop) => patch({ crop })} />
              {options.crop && (
                <>
                  <NumberField label="Vị trí cắt ngang (0 trái – 100 phải)" value={cropX} min={0} max={100} onChange={(value) => patch({ cropX: value })} />
                  <NumberField label="Vị trí cắt dọc (0 trên – 100 dưới)" value={cropY} min={0} max={100} onChange={(value) => patch({ cropY: value })} />
                </>
              )}
              <TextField label="Tên tranh" value={options.title} maxLength={60} onChange={(title) => patch({ title })} />
            </>
          ),
        },
      ]}
    >
      <A4Page>
        {result ? (
          <img src={result} alt="Tranh tô màu từ ảnh" className="block object-contain" style={{ width: `${box.width}mm`, height: `${box.height - (options.title ? 12 : 0)}mm` }} />
        ) : (
          <p className="text-center" style={{ fontSize: '5mm' }}>
            Chọn một ảnh để tạo tranh tô màu.
          </p>
        )}
        {options.title && <FitLine text={options.title} width={box.width} size={7} bold className="text-center" />}
      </A4Page>
    </ToolLayout>
  );
}
