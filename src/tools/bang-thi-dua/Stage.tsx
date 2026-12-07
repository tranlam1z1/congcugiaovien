/** Bấm cộng trừ sao trên màn hình; số sao lưu trên máy. */
import { ListOrdered, Minus, Plus, RotateCcw, Star } from 'lucide-react';
import { useState } from 'react';

export function Stage({
  title,
  names,
  stars,
  onChange,
}: {
  title: string;
  names: string[];
  stars: Record<string, number>;
  onChange: (stars: Record<string, number>) => void;
}) {
  const [ranked, setRanked] = useState(false);
  const scoreOf = (name: string) => Number(stars[name]) || 0;
  const list = ranked ? [...names].sort((a, b) => scoreOf(b) - scoreOf(a)) : names;
  // Hai đội bằng sao thì cùng hạng.
  const rankOf = (name: string) => 1 + names.filter((n) => scoreOf(n) > scoreOf(name)).length;

  return (
    <div className="flex w-full flex-col items-center gap-4 [.stage-full_&]:pt-20">
      <h2 className="font-bold">{title}</h2>
      <ul className="grid w-full grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-3">
        {list.map((name) => (
          <li key={name} data-team={name} className="flex items-center gap-3 rounded-xl border-2 border-line bg-surface p-3 text-left">
            {ranked && <b className="w-[2em] shrink-0 text-center text-accent">{rankOf(name)}</b>}
            <span className="min-w-0 flex-1 font-semibold break-words">{name}</span>
            <span className="flex items-center gap-1 font-bold tabular-nums">
              <Star aria-hidden className="size-[1em] fill-current text-accent" />
              <span aria-label={`${name}: ${scoreOf(name)} sao`}>{scoreOf(name)}</span>
            </span>
            <button
              type="button"
              className="btn btn-icon"
              aria-label={`Bớt một sao của ${name}`}
              disabled={scoreOf(name) <= 0}
              onClick={() => onChange({ ...stars, [name]: scoreOf(name) - 1 })}
            >
              <Minus aria-hidden className="size-[1em]" />
            </button>
            <button
              type="button"
              className="btn btn-icon"
              aria-label={`Thêm một sao cho ${name}`}
              onClick={() => onChange({ ...stars, [name]: scoreOf(name) + 1 })}
            >
              <Plus aria-hidden className="size-[1em]" />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className="btn" aria-pressed={ranked} onClick={() => setRanked(!ranked)}>
          <ListOrdered aria-hidden className="size-[1.2em]" />
          {ranked ? 'Theo thứ tự' : 'Xếp hạng'}
        </button>
        <button type="button" className="btn" onClick={() => window.confirm('Đặt tất cả về 0 sao?') && onChange({})}>
          <RotateCcw aria-hidden className="size-[1.2em]" />
          Xoá hết sao
        </button>
      </div>
    </div>
  );
}
