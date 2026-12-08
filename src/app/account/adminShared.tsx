import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { api } from '@/core/account';

export function useAdmin<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const load = useCallback(() => {
    api<T>(path).then(
      (next) => {
        setData(next);
        setError('');
      },
      (cause: Error) => setError(cause.message),
    );
  }, [path]);
  useEffect(load, [load]);
  const send = async (target: string, body: unknown) => {
    try {
      await api(target, body);
      load();
    } catch (cause) {
      setError((cause as Error).message);
    }
  };
  const status = error ? <p role="alert">{error}</p> : !data && <p role="status">Đang tải…</p>;
  return { data, send, status };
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
