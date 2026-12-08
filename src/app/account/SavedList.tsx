import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { SavedItem } from '@/components/SavedItems';
import { api } from '@/core/account';
import { getTool } from '@/core/registry';

/** Nội dung đã lưu của mọi công cụ, ở trang Tài khoản. */
export function SavedList() {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [error, setError] = useState('');
  const load = () => api<SavedItem[]>('saved').then(setItems, (cause: Error) => setError(cause.message));
  useEffect(() => {
    load();
  }, []);

  if (!items.length && !error) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="heading-2">Nội dung đã lưu</h2>
      {error && <p role="alert">{error}</p>}
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.id} className="card flex flex-wrap items-center gap-3 p-3">
            <span className="mr-auto">
              {item.name} · <Link to={`/${item.tool}`} className="underline">{getTool(item.tool)?.name ?? item.tool}</Link>
            </span>
            <button
              type="button"
              className="btn"
              onClick={() =>
                window.confirm(`Xoá mẫu “${item.name}” khỏi tài khoản?`) &&
                api('saved/delete', { id: item.id }).then(load, (cause: Error) => setError(cause.message))
              }
            >
              Xoá
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
