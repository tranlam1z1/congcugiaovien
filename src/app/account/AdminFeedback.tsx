import { useState } from 'react';
import { SelectField, TextAreaField } from '@/components/fields';
import { TOOLS } from '@/core/registry';
import { useAdmin, usePaged } from './adminShared';

type Note = {
  id: number;
  created_at: string;
  subject: string;
  message: string;
  email: string;
  status: string;
  note: string;
  tool: string;
};

const NOTE_STATUS = [
  { value: 'moi', label: 'Mới' },
  { value: 'dang-xu-ly', label: 'Đang xử lý' },
  { value: 'xong', label: 'Đã xong' },
  { value: 'bo-qua', label: 'Bỏ qua' },
];

const TOOL_OPTIONS = [{ value: '', label: '(không gắn)' }, ...TOOLS.map((t) => ({ value: t.slug, label: t.name }))];

function InternalNote({ saved, onSave }: { saved: string; onSave: (note: string) => void }) {
  const [text, setText] = useState(saved);
  return (
    <>
      <TextAreaField label="Ghi chú nội bộ" value={text} onChange={setText} />
      <button type="button" className="btn self-start" disabled={text === saved} onClick={() => onSave(text)}>
        Lưu ghi chú
      </button>
    </>
  );
}

export function Feedback() {
  const { query, search, more } = usePaged('Tìm theo email người gửi');
  const { data, send, status } = useAdmin<Note[]>(`admin/feedback?${query}`);
  return (
    <>
      {search}
      {status}
      {data?.length === 0 && <p>Không có góp ý nào.</p>}
      <ul className="flex max-w-3xl flex-col gap-3">
        {data?.map((note) => (
          <li key={note.id} className="card flex flex-col gap-2 p-4">
            <p className="font-semibold">{note.subject || '(không tiêu đề)'}</p>
            <p className="whitespace-pre-wrap">{note.message}</p>
            <p className="text-muted">
              {note.created_at} UTC {note.email && `· ${note.email}`}
            </p>
            <SelectField
              label="Trạng thái"
              value={note.status}
              options={NOTE_STATUS}
              onChange={(next) => send('admin/feedback', { id: note.id, status: next })}
            />
            <SelectField
              label="Công cụ liên quan"
              value={note.tool}
              options={TOOL_OPTIONS}
              onChange={(tool) => send('admin/feedback', { id: note.id, tool })}
            />
            <InternalNote saved={note.note} onSave={(text) => send('admin/feedback', { id: note.id, note: text })} />
          </li>
        ))}
      </ul>
      {more(data?.length)}
    </>
  );
}
