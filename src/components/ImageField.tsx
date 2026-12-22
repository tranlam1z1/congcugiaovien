import { ImagePlus, X } from 'lucide-react';
import { useState } from 'react';
import { ACCOUNTS } from '@/core/access';
import { api, useMe } from '@/core/account';
import { readImageFile } from '@/core/image';
import type { LibraryImage } from '@/core/library';

/** Chọn một ảnh nhỏ (logo). Ảnh được thu nhỏ và chỉ lưu trên máy. */
export function ImageField({
  label,
  value,
  onChange,
  maxSize,
  maxChars,
}: {
  label: string;
  /** Data URL, rỗng khi chưa chọn. */
  value: string;
  onChange: (value: string) => void;
  /** Cạnh dài tối đa (px). */
  maxSize?: number;
  /** Độ dài data URL tối đa; ảnh nặng hơn thì thu nhỏ thêm. */
  maxChars?: number;
}) {
  const [me] = useMe();
  const pickSchoolLogo = () => {
    setError('');
    api<{ logo: string }>('school/shared').then(
      ({ logo }) => (logo ? onChange(logo) : setError('Trường chưa tải logo lên.')),
      (cause: Error) => setError(cause.message),
    );
  };
  const [error, setError] = useState('');
  const [library, setLibrary] = useState<LibraryImage[]>();
  const toggleLibrary = () => {
    setError('');
    if (library) return setLibrary(undefined);
    api<LibraryImage[]>('library').then(setLibrary, (cause: Error) => setError(cause.message));
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <label className="btn cursor-pointer focus-within:outline-3 focus-within:outline-accent">
          <ImagePlus aria-hidden className="size-5" />
          {label}
          <input
            type="file"
            className="sr-only"
            accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (!file) return;
              try {
                setError('');
                onChange(await readImageFile(file, maxSize, maxChars));
              } catch {
                setError('Chưa mở được ảnh này. Chọn file PNG hoặc JPG khác.');
              }
            }}
          />
        </label>
        {ACCOUNTS && (
          <button type="button" className="btn" aria-expanded={!!library} onClick={toggleLibrary}>
            Chọn từ thư viện
          </button>
        )}
        {ACCOUNTS && me.school && /logo/i.test(label) && (
          <button type="button" className="btn" onClick={pickSchoolLogo}>
            Dùng logo trường
          </button>
        )}
        {value && (
          <>
            <img src={value} alt="Ảnh đã chọn" className="max-h-11 max-w-20 object-contain" />
            <button
              type="button"
              className="btn btn-icon"
              aria-label="Bỏ ảnh"
              title="Bỏ ảnh"
              onClick={() => onChange('')}
            >
              <X aria-hidden className="size-5" />
            </button>
          </>
        )}
      </div>
      {library?.length === 0 && <p role="status">Thư viện chưa có hình.</p>}
      {!!library?.length && (
        <ul className="flex max-h-48 flex-wrap gap-2 overflow-y-auto">
          {library.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="btn h-16 w-16 p-1"
                title={`${item.name} · ${item.source} · ${item.license}`}
                aria-label={item.name}
                onClick={() => {
                  onChange(item.data);
                  setLibrary(undefined);
                }}
              >
                <img src={item.data} alt="" className="max-h-full max-w-full object-contain" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
