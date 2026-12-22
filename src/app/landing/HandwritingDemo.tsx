import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { DongOLi, PrintFontFaces } from '@/core/handwriting/DongOLi';
import { xttFont } from '@/core/handwriting/xtt';

/** Chữ đậm làm mẫu, nét chấm để tô, rồi dòng trống để tự viết. */
const ROWS = [
  { nhom: 'deu', hasText: true },
  { nhom: 'cham', hasText: true },
  { nhom: 'deu', hasText: false },
] as const;

export function HandwritingDemo({
  text,
  onChange,
}: {
  text: string;
  onChange: (text: string) => void;
}) {
  // Có chữ là trình duyệt tải hơn 600 KB font: đợi trang tải xong. Dòng kẻ giữ sẵn chỗ.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const show = () => setReady(true);
    if (document.readyState === 'complete') {
      const timer = setTimeout(show);
      return () => clearTimeout(timer);
    }
    window.addEventListener('load', show, { once: true });
    return () => window.removeEventListener('load', show);
  }, []);

  return (
    <section aria-label="Tập viết" className="flex min-w-0 flex-col gap-3 p-3">
      <PrintFontFaces />
      <label className="flex min-h-24 flex-col gap-1 font-semibold">
        Chữ cần tập viết
        <input
          className="input font-normal"
          value={text}
          maxLength={12}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>

      <div className="flex-1 overflow-hidden rounded-md border border-stone-200 bg-white p-3 text-stone-900 shadow-lg">
        <p className="mb-2 text-center text-sm font-bold">PHIẾU TẬP VIẾT</p>
        {ROWS.map((row, i) => (
          <DongOLi
            key={i}
            text={ready && row.hasText ? text : ''}
            family={xttFont(row.nhom, 'C').family}
            u="5px"
          />
        ))}
      </div>

      <Link to="/tap-viet-chu" className="link gap-1">
        Mở công cụ Tập viết
        <ArrowRight aria-hidden className="size-4 shrink-0" />
      </Link>
    </section>
  );
}
