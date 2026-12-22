import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { TextField } from '@/components/fields';
import { api } from '@/core/account';

export function useAdmin<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const latestPath = useRef(path);
  const turn = useRef(0);
  const load = useCallback(async () => {
    // Chỉ nhận kết quả của lượt tải mới nhất: lượt cũ có thể về sau.
    const mine = ++turn.current;
    try {
      const next = await api<T>(latestPath.current);
      if (mine !== turn.current) return;
      setData(next);
      setError('');
    } catch (cause) {
      if (mine === turn.current) setError((cause as Error).message);
    }
  }, []);
  useEffect(() => {
    latestPath.current = path;
    void load();
  }, [path, load]);
  /** Trả về `true` khi máy chủ đã nhận. `busy` giữ tới khi bảng tải lại xong. */
  const send = async (target: string, body: unknown): Promise<boolean> => {
    setBusy(true);
    try {
      await api(target, body);
      await load();
      return true;
    } catch (cause) {
      setError((cause as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const status = error ? <p role="alert">{error}</p> : !data && <p role="status">Đang tải…</p>;
  return { data, send, status, busy };
}

const PAGE = 200;

/** Ô tìm và nút tải thêm cho danh sách dài; `query` ghép vào đường dẫn API. */
export function usePaged(label: string) {
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const search = (
    <TextField
      label={label}
      value={q}
      onChange={(next) => {
        setQ(next);
        setLimit(PAGE);
      }}
    />
  );
  const more = (shown = 0) =>
    shown >= limit && (
      <button type="button" className="btn self-start" onClick={() => setLimit(limit + PAGE)}>
        Tải thêm
      </button>
    );
  return { query: `q=${encodeURIComponent(q)}&n=${limit}`, search, more };
}

export const Table = ({ head, children }: { head: string[]; children: ReactNode }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left [&_td]:border-t [&_td]:border-line [&_td]:p-2 [&_td]:align-top [&_th]:p-2">
      <thead>
        <tr>
          {head.map((title) => (
            <th key={title} scope="col">
              {title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);
