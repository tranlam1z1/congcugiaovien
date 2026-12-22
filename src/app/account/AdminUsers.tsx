import { useState } from 'react';
import { NumberField, TextField } from '@/components/fields';
import { Table, useAdmin } from './adminShared';

type User = { id: number; email: string; name: string; pro_until: string | null; locked: number; used_month: number };

export function Users() {
  const [q, setQ] = useState('');
  const [days, setDays] = useState(30);
  const [reason, setReason] = useState('');
  const { data, send, status, busy } = useAdmin<User[]>(`admin/users?q=${encodeURIComponent(q)}`);
  const act = (id: number, action: string) => send('admin/users', { id, action, days, reason });
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <TextField label="Tìm theo email hoặc tên" value={q} onChange={setQ} />
        <NumberField label="Số ngày cấp Pro" value={days} onChange={setDays} min={1} max={3660} />
        <TextField label="Lý do cấp" value={reason} onChange={setReason} />
      </div>
      {status}
      <Table head={['Email', 'Tên', 'Pro đến (UTC)', 'Lượt tháng này', 'Thao tác']}>
        {data?.map((u) => (
          <tr key={u.id}>
            <td>{u.email}</td>
            <td>{u.name}</td>
            <td>{u.pro_until ?? '—'}</td>
            <td>{u.used_month}</td>
            <td className="flex flex-wrap gap-2">
              <button type="button" className="btn" disabled={busy || !reason.trim()} onClick={() => act(u.id, 'grant')}>
                Cấp Pro
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() =>
                  u.locked ? act(u.id, 'unlock') : confirm(`Khoá tài khoản ${u.email}?`) && act(u.id, 'lock')
                }
              >
                {u.locked ? 'Mở khoá' : 'Khoá'}
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => confirm(`Xoá hẳn tài khoản ${u.email}?`) && act(u.id, 'delete')}
              >
                Xoá
              </button>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
