/** Trình chiếu: bấm số hàng để xem câu hỏi và mở đáp án. */
import { Eye, KeyRound, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { usePresenterKeys } from '@/core/present/usePresenterKeys';
import type { Puzzle } from './puzzle';

export function Stage({ title, puzzle }: { title: string; puzzle: Puzzle }) {
  const [current, setCurrent] = useState<number | null>(null);
  const [open, setOpen] = useState<number[]>([]);
  const [keyShown, setKeyShown] = useState(false);

  const reveal = (row: number) => setOpen((list) => (list.includes(row) ? list : [...list, row]));
  // Space: hiện câu hỏi kế tiếp, bấm lần nữa mở đáp án.
  const next = () => {
    if (current !== null && !open.includes(current)) return reveal(current);
    const following = puzzle.rows.findIndex((_, i) => !open.includes(i));
    if (following >= 0) setCurrent(following);
    else setKeyShown(true);
  };
  const { primary } = usePresenterKeys(next);

  if (!puzzle.rows.length) return <p role="status">{puzzle.errors[0]}</p>;
  const row = current === null ? undefined : puzzle.rows[current];

  return (
    <div className="flex w-full flex-col items-center gap-4 [.stage-full_&]:pt-20">
      <h2 className="font-bold">{title}</h2>
      <div
        className="w-full overflow-x-auto"
        style={{ fontSize: `min(1em, ${70 / (puzzle.columns + 2)}vw, ${34 / puzzle.rows.length}dvh)` }}
      >
        <div className="mx-auto flex w-max flex-col gap-[0.15em]">
          {puzzle.rows.map((item, r) => (
            <div key={r} className="flex items-center">
              <button
                type="button"
                aria-label={`Hàng ${r + 1}`}
                aria-pressed={current === r}
                className="toggle mr-[0.4em] flex size-[1.6em] min-h-0 items-center justify-center rounded-full"
                onClick={() => setCurrent(r)}
              >
                {r + 1}
              </button>
              <span style={{ width: `${(puzzle.before - item.key) * 1.6}em` }} />
              {item.letters.map((letter, c) => {
                const isKey = c === item.key;
                const visible = open.includes(r) || (keyShown && isKey);
                return (
                  <span
                    key={c}
                    data-key={isKey || undefined}
                    className={`flex size-[1.6em] items-center justify-center border-2 border-ink font-bold ${
                      isKey ? 'bg-accent text-on-accent' : 'bg-surface'
                    }`}
                  >
                    {visible ? letter : ''}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <p aria-live="polite" className="min-h-[2.7em] max-w-[30em] font-semibold">
        {row ? `Hàng ${current! + 1} (${row.letters.length} chữ cái): ${row.clue || 'chưa có câu hỏi'}` : 'Chọn một hàng.'}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button ref={primary} type="button" className="btn btn-primary" onClick={next}>
          Tiếp
        </button>
        <button type="button" className="btn" disabled={current === null} onClick={() => reveal(current!)}>
          <Eye aria-hidden className="size-[1.2em]" />
          Mở đáp án hàng này
        </button>
        <button type="button" className="btn" aria-pressed={keyShown} onClick={() => setKeyShown(!keyShown)}>
          <KeyRound aria-hidden className="size-[1.2em]" />
          {keyShown ? 'Ẩn từ khóa' : 'Mở từ khóa'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setOpen([]);
            setCurrent(null);
            setKeyShown(false);
          }}
        >
          <RotateCcw aria-hidden className="size-[1.2em]" />
          Chơi lại
        </button>
      </div>
    </div>
  );
}
