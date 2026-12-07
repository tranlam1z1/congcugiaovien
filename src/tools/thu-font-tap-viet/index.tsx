import { RotateCcw } from 'lucide-react';
import { useDeferredValue, useId } from 'react';
import { CheckboxField, SelectField, TextAreaField } from '@/components/fields';
import { DongOLi, PrintFontFaces } from '@/core/handwriting/DongOLi';
import { findXttFont, XTT_FONTS, xttMissing } from '@/core/handwriting/xtt';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';

const MIN_U = 4;
const MAX_U = 16;

const DEFAULTS = {
  text: 'Trường học Bác Hồ',
  fontId: 'xtt-tvndc' as string,
  /** Cạnh một ô li (px). */
  u: 8,
  keOLi: true,
};

const clampU = (value: number) =>
  Number.isFinite(value) ? Math.min(MAX_U, Math.max(MIN_U, Math.round(value))) : DEFAULTS.u;

export default function ThuFontTapViet({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const font = findXttFont(options.fontId);
  const u = clampU(options.u);
  const keOLi = options.keOLi !== false;
  const text = String(options.text ?? '');
  const shown = useDeferredValue(text);
  const missing = xttMissing(text);
  const sliderId = useId();

  return (
    <div className="flex flex-col gap-6">
      <PrintFontFaces />
      <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <section aria-label="Tùy chọn" className="card flex flex-col gap-4 p-4">
          <TextAreaField
            label="Chữ để thử"
            value={text}
            rows={3}
            onChange={(next) => patch({ text: next })}
          />
          {missing.length > 0 && (
            <p role="alert" className="font-medium">
              Font XTT không có ký tự: {missing.join(' ')}
            </p>
          )}
          <SelectField
            label="Font"
            value={font.id}
            options={XTT_FONTS.map((f) => ({ value: f.id, label: f.ten }))}
            onChange={(fontId) => patch({ fontId })}
          />
          <div className="flex flex-col gap-1">
            <label htmlFor={sliderId} className="font-medium">
              Cạnh một ô li: {u} px
            </label>
            <input
              id={sliderId}
              type="range"
              className="accent-accent"
              min={MIN_U}
              max={MAX_U}
              step={1}
              value={u}
              onChange={(e) => patch({ u: Number(e.target.value) })}
            />
          </div>
          <CheckboxField label="Kẻ ô li" checked={keOLi} onChange={(next) => patch({ keOLi: next })} />
          <button type="button" className="btn self-start" onClick={reset}>
            <RotateCcw aria-hidden className="size-5" />
            Về mặc định
          </button>
        </section>

        <section aria-label={`Xem thử ${font.ten}`} className="flex min-w-0 flex-col gap-2">
          <h2 className="heading-2">{font.ten}</h2>
          <div className="overflow-hidden rounded-lg border border-line">
            <DongOLi text={shown} family={font.family} u={`${u}px`} keOLi={keOLi} />
          </div>
        </section>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="heading-2">So sánh 9 font</h2>
        <p className="text-muted">Bấm vào một ô để chọn font đó.</p>
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {XTT_FONTS.map((f) => (
            <li key={f.id} className="min-w-0">
              <button
                type="button"
                aria-pressed={f.id === font.id}
                className="card flex w-full flex-col gap-2 p-3 text-left aria-pressed:border-2 aria-pressed:border-accent"
                onClick={() => patch({ fontId: f.id })}
              >
                <span className="font-semibold">{f.ten}</span>
                <span className="block overflow-hidden rounded border border-line">
                  <DongOLi text={shown} family={f.family} u={`${u}px`} keOLi={keOLi} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
