/** Bảng sửa nhận xét từng em: mức học tập, phẩm chất, lời nhận xét, viết lại. */
import { Copy, Download, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  LEARNING_LABEL,
  LEARNINGS,
  QUALITIES,
  QUALITY_LABEL,
  type Learning,
  type Quality,
  type Row,
  type StudentNote,
} from './comment';

type Props = {
  rows: Row[];
  notes: Record<string, StudentNote>;
  onNoteChange: (name: string, note: StudentNote) => void;
  onRewriteAll: () => void;
  onClear: () => void;
  onDownload: () => void;
  clipboardText: string;
};

function StudentRow({
  row,
  index,
  note,
  onChange,
}: {
  row: Row;
  index: number;
  note: StudentNote | undefined;
  onChange: (note: StudentNote) => void;
}) {
  const edited = note?.text !== undefined;
  const label = `${index + 1}. ${row.name}`;
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-auto font-semibold">{label}</span>
        <select
          aria-label={`Học tập của ${row.name}`}
          className="input w-auto"
          value={row.learning}
          // Đổi mức thì viết lại lời theo mức mới.
          onChange={(e) =>
            onChange({ ...note, learning: e.target.value as Learning, text: undefined })
          }
        >
          {LEARNINGS.map((l) => (
            <option key={l} value={l}>
              {LEARNING_LABEL[l]}
            </option>
          ))}
        </select>
        <select
          aria-label={`Phẩm chất của ${row.name}`}
          className="input w-auto"
          value={row.quality}
          onChange={(e) =>
            onChange({ ...note, quality: e.target.value as Quality, text: undefined })
          }
        >
          {QUALITIES.map((q) => (
            <option key={q} value={q}>
              {QUALITY_LABEL[q]}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn"
          aria-label={`Viết lại nhận xét của ${row.name}`}
          onClick={() =>
            onChange({ ...note, variant: (note?.variant ?? 0) + 1, text: undefined })
          }
        >
          <RefreshCw aria-hidden className="size-5" />
          Viết lại
        </button>
      </div>
      <textarea
        aria-label={`Nhận xét của ${row.name}`}
        className="input"
        rows={3}
        value={row.comment}
        onChange={(e) => onChange({ ...note, text: e.target.value })}
      />
      {edited && <p className="text-muted">Đã sửa tay. Bấm “Viết lại” để lấy lời gợi ý mới.</p>}
    </li>
  );
}

export function Editor({
  rows,
  notes,
  onNoteChange,
  onRewriteAll,
  onClear,
  onDownload,
  clipboardText,
}: Props) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const fallback = useRef<HTMLTextAreaElement>(null);
  useEffect(() => setCopyStatus('idle'), [clipboardText]);
  useEffect(() => {
    if (copyStatus === 'failed') fallback.current?.select();
  }, [copyStatus]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(clipboardText);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
  };

  return (
    <section aria-label="Nhận xét từng em" className="flex basis-full flex-col gap-3">
      <p className="rounded-xl border-2 border-accent bg-surface p-3">
        Đây là <strong>bản nháp gợi ý</strong>. Thầy cô cần rà soát, sửa cho đúng từng em trước khi
        ghi vào học bạ. Nhận xét chỉ lưu trên máy này.
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn" disabled={!rows.length} onClick={onRewriteAll}>
          <RefreshCw aria-hidden className="size-5" />
          Viết lại tất cả
        </button>
        <button type="button" className="btn" disabled={!rows.length} onClick={copy}>
          <Copy aria-hidden className="size-5" />
          Chép tất cả
        </button>
        <button type="button" className="btn" disabled={!rows.length} onClick={onDownload}>
          <Download aria-hidden className="size-5" />
          Tải CSV (mở bằng Excel)
        </button>
        <button type="button" className="btn" disabled={!rows.length} onClick={onClear}>
          <Trash2 aria-hidden className="size-5" />
          Xoá hết
        </button>
      </div>
      <p role="status">
        {copyStatus === 'copied' && 'Đã chép. Dán vào Excel sẽ thành các cột Họ tên, Học tập, Phẩm chất, Nhận xét.'}
        {copyStatus === 'failed' &&
          'Trình duyệt không cho chép tự động. Nội dung đã được bôi đen bên dưới, nhấn Ctrl+C.'}
      </p>
      {copyStatus === 'failed' && (
        <textarea
          ref={fallback}
          readOnly
          aria-label="Nội dung để chép"
          className="input"
          rows={6}
          value={clipboardText}
        />
      )}
      <ul className="flex flex-col gap-3">
        {rows.map((row, index) => (
          <StudentRow
            key={`${index}-${row.name}`}
            row={row}
            index={index}
            note={notes[row.name]}
            onChange={(note) => onNoteChange(row.name, note)}
          />
        ))}
      </ul>
    </section>
  );
}
