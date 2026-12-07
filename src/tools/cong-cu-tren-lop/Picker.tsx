/** Gọi tên hoặc bốc thăm: ngẫu nhiên đều, mỗi mục một lần cho tới khi bốc lại từ đầu. */
import { RotateCcw, Shuffle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { drawNext, remaining } from './logic';
import { prefersReducedMotion, usePresenterKey } from './shared';

const SPIN_MS = 1200;
const SPIN_STEP_MS = 70;

export function Picker({
  items,
  drawn,
  onDraw,
  onRestart,
  noun,
  drawLabel,
  restartLabel,
  empty,
}: {
  items: string[];
  drawn: string[];
  onDraw: (item: string) => void;
  onRestart: () => void;
  /** "em", "mục" */
  noun: string;
  drawLabel: string;
  restartLabel: string;
  /** Thông báo khi chưa có mục nào. */
  empty: string;
}) {
  const [spinning, setSpinning] = useState<string | null>(null);
  const timer = useRef<number>();
  const left = remaining(items, drawn);
  const current = spinning ?? drawn.at(-1) ?? null;

  useEffect(() => () => window.clearInterval(timer.current), []);

  const draw = () => {
    if (spinning !== null) return;
    const chosen = drawNext(items, drawn);
    if (chosen === null) return;
    if (prefersReducedMotion() || left.length === 1) {
      onDraw(chosen);
      return;
    }
    const started = Date.now();
    let step = 0;
    timer.current = window.setInterval(() => {
      if (Date.now() - started >= SPIN_MS) {
        window.clearInterval(timer.current);
        setSpinning(null);
        onDraw(chosen);
        return;
      }
      step++;
      setSpinning(left[step % left.length]!);
    }, SPIN_STEP_MS);
    setSpinning(left[0]!);
  };

  usePresenterKey(draw);

  if (items.length === 0) return <p className="text-muted">{empty}</p>;

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <p
        aria-live="polite"
        aria-atomic
        className="min-h-[1.4em] text-[clamp(2.5rem,8vw,7rem)] leading-tight font-bold break-words text-accent"
      >
        {/* Đang quay thì không đọc từng tên cho trình đọc màn hình. */}
        <span aria-hidden={spinning !== null || undefined}>{current ?? '?'}</span>
      </p>
      <p role="status">
        {left.length === 0
          ? `Đã bốc hết ${items.length} ${noun}. Bấm “${restartLabel}” để làm lại.`
          : `Còn ${left.length}/${items.length} ${noun}`}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          className="btn btn-primary"
          disabled={left.length === 0 || spinning !== null}
          onClick={draw}
        >
          <Shuffle aria-hidden className="size-[1.2em]" />
          {drawLabel}
        </button>
        <button
          type="button"
          className="btn"
          disabled={drawn.length === 0 || spinning !== null}
          onClick={onRestart}
        >
          <RotateCcw aria-hidden className="size-[1.2em]" />
          {restartLabel}
        </button>
      </div>
      {drawn.length > 0 && (
        <details className="max-w-full text-base">
          <summary className="cursor-pointer">Đã bốc ({drawn.length})</summary>
          <ol className="list-decimal pl-6 text-left">
            {drawn.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
