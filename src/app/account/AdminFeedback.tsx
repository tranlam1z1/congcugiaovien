import { SelectField } from '@/components/fields';
import { useAdmin } from './adminShared';

type Note = { id: number; created_at: string; subject: string; message: string; email: string; status: string };

const NOTE_STATUS = [
  { value: 'moi', label: 'Mới' },
  { value: 'dang-xu-ly', label: 'Đang xử lý' },
  { value: 'xong', label: 'Đã xong' },
  { value: 'bo-qua', label: 'Bỏ qua' },
];

export function Feedback() {
  const { data, send, status } = useAdmin<Note[]>('admin/feedback');
  return (
    <>
      {status}
      {data?.length === 0 && <p>Chưa có góp ý.</p>}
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
          </li>
        ))}
      </ul>
    </>
  );
}
