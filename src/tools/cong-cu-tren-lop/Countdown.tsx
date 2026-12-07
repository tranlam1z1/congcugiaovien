/** Đồng hồ đếm ngược chữ lớn, chuông khi hết giờ. Tính theo giờ máy nên không chạy chậm khi tab ẩn. */
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatTime } from './logic';
import { ring, unlockAudio, usePresenterKey } from './shared';

const TICK_MS = 200;
const PRESETS = [1, 3, 5, 10, 15];

export function Countdown({
  minutes,
  sound,
  onMinutesChange,
}: {
  minutes: number;
  sound: boolean;
  onMinutesChange: (minutes: number) => void;
}) {
  const total = minutes * 60_000;
  const [left, setLeft] = useState(total);
  /** Mốc hết giờ khi đang chạy. */
  const [endAt, setEndAt] = useState<number | null>(null);
  const soundRef = useRef(sound);
  soundRef.current = sound;

  // Đổi số phút khi đang dừng thì đặt lại.
  useEffect(() => {
    setEndAt(null);
    setLeft(total);
  }, [total]);

  useEffect(() => {
    if (endAt === null) return;
    const id = window.setInterval(() => {
      const next = endAt - Date.now();
      if (next <= 0) {
        window.clearInterval(id);
        setEndAt(null);
        setLeft(0);
        if (soundRef.current) ring();
        return;
      }
      setLeft(next);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [endAt]);

  const running = endAt !== null;
  const finished = left === 0;

  const toggle = () => {
    if (running) {
      setLeft(Math.max(0, endAt - Date.now()));
      setEndAt(null);
      return;
    }
    // Mở khoá âm thanh ngay trong cú bấm để chuông kêu được khi hết giờ.
    if (sound) unlockAudio();
    const from = finished ? total : left;
    setLeft(from);
    setEndAt(Date.now() + from);
  };

  const restart = () => {
    setEndAt(null);
    setLeft(total);
  };

  usePresenterKey(toggle);

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <p
        role="timer"
        aria-label="Thời gian còn lại"
        className={`text-[clamp(4rem,18vw,14rem)] leading-none font-bold tabular-nums ${finished ? 'text-accent' : ''}`}
      >
        {formatTime(left)}
      </p>
      <p role="status" className="min-h-[1.5em] font-semibold text-accent">
        {finished ? 'Hết giờ!' : ''}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className="btn btn-primary" onClick={toggle}>
          {running ? (
            <Pause aria-hidden className="size-[1.2em]" />
          ) : (
            <Play aria-hidden className="size-[1.2em]" />
          )}
          {running ? 'Tạm dừng' : left < total && !finished ? 'Tiếp tục' : 'Bắt đầu'}
        </button>
        <button type="button" className="btn" disabled={left === total && !running} onClick={restart}>
          <RotateCcw aria-hidden className="size-[1.2em]" />
          Đặt lại
        </button>
      </div>
      <div role="group" aria-label="Chọn nhanh số phút" className="flex flex-wrap justify-center gap-2">
        {PRESETS.map((value) => (
          <button
            key={value}
            type="button"
            className="chip aria-pressed:border-2 aria-pressed:border-accent aria-pressed:font-semibold aria-pressed:text-accent"
            aria-pressed={minutes === value}
            disabled={running}
            onClick={() => onMinutesChange(value)}
          >
            {value} phút
          </button>
        ))}
      </div>
    </div>
  );
}
