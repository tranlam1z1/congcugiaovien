/** Gọi ngẫu nhiên trên màn hình, không trùng cho tới khi chơi lại. */
import { Dices, Eye, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { usePresenterKeys } from '@/core/present/usePresenterKeys';
import { createRng, randomSeed } from '@/core/rng';
import type { Item } from './cards';

export function Stage({ items, hideLabel }: { items: Item[]; hideLabel: boolean }) {
  // Bắt đầu bằng 0 để HTML dựng sẵn khớp; đổi khi chơi lại.
  const [seed, setSeed] = useState(0);
  const [count, setCount] = useState(0);
  const [shown, setShown] = useState(false);
  const order = createRng(seed).shuffle(items);
  const called = order.slice(0, count);
  const current = called.at(-1);

  const call = () => {
    if (count >= items.length) return;
    if (count === 0) setSeed(randomSeed());
    setCount(count + 1);
    setShown(false);
  };
  const { primary } = usePresenterKeys(call);

  if (!items.length) return <p role="status">Chưa có mục nào để gọi.</p>;

  return (
    <div className="flex w-full flex-col items-center gap-4 [.stage-full_&]:pt-20">
      <p className="text-muted [.stage-full_&]:text-[1.5rem]">
        Đã gọi {count}/{items.length}
      </p>
      <p aria-live="polite" data-called className="min-h-[1.4em] text-[4em] leading-tight font-bold text-accent">
        {current ? current.call : '?'}
      </p>
      {hideLabel && current && (
        <p className="min-h-[1.4em] text-[2em] font-bold">{shown ? `= ${current.label}` : ''}</p>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        <button ref={primary} type="button" className="btn btn-primary" disabled={count >= items.length} onClick={call}>
          <Dices aria-hidden className="size-[1.2em]" />
          Gọi tiếp
        </button>
        {hideLabel && (
          <button type="button" className="btn" disabled={!current} onClick={() => setShown(true)}>
            <Eye aria-hidden className="size-[1.2em]" />
            Xem kết quả
          </button>
        )}
        <button type="button" className="btn" onClick={() => setCount(0)}>
          <RotateCcw aria-hidden className="size-[1.2em]" />
          Chơi lại
        </button>
      </div>
      <ul aria-label="Đã gọi" className="flex flex-wrap justify-center gap-2 [.stage-full_&]:text-[1.5rem]">
        {[...called].reverse().slice(1).map((item) => (
          <li key={item.label} className="rounded-lg border border-line px-3">
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
