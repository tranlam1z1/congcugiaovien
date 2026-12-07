/** Đo độ ồn bằng micro ngay trên máy: không ghi âm, không gửi dữ liệu đi đâu. */
import { Mic, MicOff } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { lightFor, noiseLevel, type Light } from './logic';

/** Làm mượt để đèn không nhấp nháy theo từng tiếng động ngắn. */
const SMOOTHING = 0.85;

const LIGHTS: { id: Light; label: string; color: string }[] = [
  { id: 'xanh', label: 'Yên lặng', color: '#16a34a' },
  { id: 'vang', label: 'Hơi ồn', color: '#eab308' },
  { id: 'do', label: 'Ồn quá!', color: '#dc2626' },
];

type Session = { stream: MediaStream; context: AudioContext; frame: number };

function errorMessage(cause: unknown) {
  const name = cause instanceof DOMException ? cause.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Chưa được phép dùng micro. Bấm biểu tượng ổ khoá cạnh địa chỉ trang, cho phép micro rồi thử lại.';
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return 'Không tìm thấy micro. Cắm micro hoặc dùng máy có micro rồi thử lại.';
  }
  if (name === 'NotReadableError') {
    return 'Micro đang bị ứng dụng khác dùng. Tắt ứng dụng đó rồi thử lại.';
  }
  return 'Chưa mở được micro. Tải lại trang rồi thử lại.';
}

export function NoiseMeter({ sensitivity }: { sensitivity: number }) {
  const [level, setLevel] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);
  const alive = useRef(true);
  const session = useRef<Session | null>(null);
  const sensitivityRef = useRef(sensitivity);
  sensitivityRef.current = sensitivity;

  const stop = () => {
    const current = session.current;
    session.current = null;
    if (!current) return;
    cancelAnimationFrame(current.frame);
    current.stream.getTracks().forEach((track) => track.stop());
    void current.context.close();
    setLevel(null);
  };

  useEffect(() => {
    // StrictMode gỡ rồi gắn lại effect: phải bật lại cờ.
    alive.current = true;
    return () => {
      alive.current = false;
      stop();
    };
  }, []);

  const start = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Trình duyệt này không cho đo âm thanh. Dùng Chrome, Edge hoặc Safari bản mới.');
      return;
    }
    setStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      // Đã rời công cụ trong lúc chờ cho phép: tắt micro ngay.
      if (!alive.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      let smooth = 0;
      const tick = () => {
        analyser.getFloatTimeDomainData(samples);
        smooth = SMOOTHING * smooth + (1 - SMOOTHING) * noiseLevel(samples, sensitivityRef.current);
        setLevel(Math.round(smooth));
        session.current!.frame = requestAnimationFrame(tick);
      };
      session.current = { stream, context, frame: requestAnimationFrame(tick) };
      setLevel(0);
    } catch (cause) {
      console.error(cause);
      setError(errorMessage(cause));
    } finally {
      setStarting(false);
    }
  };

  const light = level === null ? null : lightFor(level);
  const active = LIGHTS.find((l) => l.id === light);

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="flex gap-[0.5em]" aria-hidden>
        {LIGHTS.map((l) => (
          <span
            key={l.id}
            data-light={l.id}
            data-on={l.id === light || undefined}
            className="block size-[clamp(4rem,14vw,10rem)] rounded-full border-4 border-line"
            style={{ background: l.color, opacity: l.id === light ? 1 : 0.18 }}
          />
        ))}
      </div>
      <p role="status" className="min-h-[1.4em] text-[clamp(2rem,6vw,5rem)] font-bold">
        {active ? active.label : ''}
      </p>
      {level !== null && (
        <div
          role="meter"
          aria-label="Mức ồn"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={level}
          className="h-4 w-full max-w-xl overflow-hidden rounded-full border border-line"
        >
          <div className="h-full bg-accent" style={{ width: `${level}%` }} />
        </div>
      )}
      {level === null ? (
        <button type="button" className="btn btn-primary" disabled={starting} onClick={start}>
          <Mic aria-hidden className="size-[1.2em]" />
          Bắt đầu đo
        </button>
      ) : (
        <button type="button" className="btn" onClick={stop}>
          <MicOff aria-hidden className="size-[1.2em]" />
          Dừng đo
        </button>
      )}
      {error && (
        <p role="alert" className="max-w-xl rounded-lg border-2 border-accent bg-surface p-3 text-base">
          {error}
        </p>
      )}
      <p className="max-w-xl text-base text-muted">
        Chỉ đo độ to ngay trên máy này, không ghi âm và không gửi âm thanh đi đâu. Lớp quá ồn dù
        đang yên thì giảm độ nhạy ở mục “Đo tiếng ồn”.
      </p>
    </div>
  );
}
