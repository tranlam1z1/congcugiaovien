import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api, useMe } from '@/core/account';
import { shownOptions } from '@/core/storage/useToolOptions';
import { useLocalState } from '@/core/storage/useLocalState';
import type { ToolMeta } from '@/core/types';
import { TextField } from './fields';

export type SavedItem = { id: number; tool: string; name: string; data: object; created_at: string };

type SharedItem = Omit<SavedItem, 'created_at'> & { mine: boolean };

const EMPTY: object = {};
const PRIVATE_KEYS = ['students', 'logo'];

/** Công cụ giữ tên học sinh trong tùy chọn thì không có nút lưu lên máy chủ (PRD mục 7). */
export const canSave = (tool: ToolMeta) =>
  tool.group !== 'quan-ly-lop' && !['bang-thi-dua', 'giay-khen'].includes(tool.slug);

/** Lưu bộ tùy chọn đang dùng vào tài khoản và mở lại. */
export function SavedItems({ tool }: { tool: ToolMeta }) {
  const [me] = useMe();
  const [, setStored] = useLocalState<object>(`tool:${tool.slug}`, EMPTY);
  const [name, setName] = useState('');
  const [items, setItems] = useState<SavedItem[]>();
  const [status, setStatus] = useState('');
  const [shared, setShared] = useState<SharedItem[]>([]);

  if (!me.user) return <p>Đăng nhập ở mục Tài khoản để lưu bộ câu hỏi, danh sách từ, mẫu phiếu.</p>;

  const act = async (work: () => Promise<string>) => {
    try {
      setStatus(await work());
    } catch (cause) {
      setStatus((cause as Error).message);
    }
  };
  const load = async () => {
    const all = await api<SavedItem[]>('saved');
    setItems(all.filter((item) => item.tool === tool.slug));
    if (!me.school) return;
    const school = await api<{ items: SharedItem[] }>('school/shared');
    setShared(school.items.filter((item) => item.tool === tool.slug));
  };
  const save = (path: 'saved' | 'school/shared') =>
    act(async () => {
      const data = Object.fromEntries(
        Object.entries(shownOptions.get(tool.slug) ?? {}).filter(([key]) => !PRIVATE_KEYS.includes(key)),
      );
      await api(path, { tool: tool.slug, name, data });
      setName('');
      await load();
      return path === 'saved' ? 'Đã lưu.' : 'Đã chia sẻ cho trường.';
    });

  return (
    <>
      <TextField label="Tên mẫu" value={name} maxLength={80} onChange={setName} hint="Không nhập tên học sinh vào nội dung lưu." />
      <button type="button" className="btn" disabled={!name.trim()} onClick={() => save('saved')}>
        Lưu mẫu hiện tại
      </button>
      {me.school && (
        <button type="button" className="btn" disabled={!name.trim()} onClick={() => save('school/shared')}>
          Chia sẻ cho trường
        </button>
      )}
      <button type="button" className="btn" onClick={() => act(async () => (await load(), ''))}>
        Xem mẫu đã lưu
      </button>
      {items?.length === 0 && <p>Chưa có mẫu nào cho công cụ này.</p>}
      <ul className="flex flex-col gap-2">
        {items?.map((item) => (
          <li key={item.id} className="flex gap-2">
            <button
              type="button"
              className="btn min-w-0 flex-1"
              onClick={() => {
                setStored((previous) => ({ ...previous, ...item.data }));
                setStatus(`Đã mở “${item.name}”.`);
              }}
            >
              Mở “{item.name}”
            </button>
            <button
              type="button"
              className="btn btn-icon"
              aria-label={`Xoá mẫu ${item.name}`}
              title="Xoá mẫu"
              onClick={() =>
                window.confirm(`Xoá mẫu “${item.name}” khỏi tài khoản?`) &&
                act(async () => {
                  await api('saved/delete', { id: item.id });
                  await load();
                  return 'Đã xoá.';
                })
              }
            >
              <Trash2 aria-hidden className="size-5" />
            </button>
          </li>
        ))}
      </ul>
      {shared.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label="Mẫu của trường">
          {shared.map((item) => (
            <li key={item.id} className="flex gap-2">
              <button
                type="button"
                className="btn min-w-0 flex-1"
                onClick={() => {
                  setStored((previous) => ({ ...previous, ...item.data }));
                  setStatus(`Đã mở “${item.name}”.`);
                }}
              >
                Mở mẫu trường “{item.name}”
              </button>
              {item.mine && (
                <button
                  type="button"
                  className="btn btn-icon"
                  aria-label={`Xoá mẫu trường ${item.name}`}
                  title="Xoá mẫu"
                  onClick={() =>
                    window.confirm(`Xoá mẫu “${item.name}” khỏi thư viện trường?`) &&
                    act(async () => {
                      await api('school/shared/delete', { id: item.id });
                      await load();
                      return 'Đã xoá.';
                    })
                  }
                >
                  <Trash2 aria-hidden className="size-5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <p role="status">{status}</p>
    </>
  );
}
