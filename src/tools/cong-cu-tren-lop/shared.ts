import { useEffect, useRef } from 'react';
import { usePresenting } from '@/components/PresentStage';

/** Bút trình chiếu thường gửi PageDown hoặc mũi tên phải. */
const NEXT_KEYS = ['ArrowRight', 'PageDown', ' '];

/** Khi trình chiếu: Space, mũi tên phải, PageDown gọi `onPress`. */
export function usePresenterKey(onPress: () => void) {
  const presenting = usePresenting();
  const latest = useRef(onPress);
  latest.current = onPress;

  useEffect(() => {
    if (!presenting) return;
    const onKey = (event: KeyboardEvent) => {
      if (!NEXT_KEYS.includes(event.key) || event.repeat) return;
      // Space trên nút đang focus là bấm nút đó.
      if (event.key === ' ' && (event.target as HTMLElement).closest('button')) return;
      event.preventDefault();
      latest.current();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [presenting]);
}

let audio: AudioContext | null = null;

/** Gọi trong lúc bấm nút để trình duyệt cho phát tiếng sau đó. */
export function unlockAudio() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {
    audio = null;
  }
  return audio;
}

const BELL_HZ = 880;
const BELL_SECONDS = 0.5;
const BELL_GAP_SECONDS = 0.65;

/** Chuông hết giờ: vài tiếng "ting" tạo bằng Web Audio, không cần file âm thanh. */
export function ring(times = 3) {
  const context = unlockAudio();
  if (!context) return;
  for (let i = 0; i < times; i++) {
    const start = context.currentTime + i * BELL_GAP_SECONDS;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = BELL_HZ;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.4, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + BELL_SECONDS);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + BELL_SECONDS);
  }
}

export const prefersReducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
