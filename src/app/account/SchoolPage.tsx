/** Trang của người quản lý trường. Quyền kiểm ở server. */
import { useState, type FormEvent } from 'react';
import { TextField } from '@/components/fields';
import { Table, useAdmin } from './adminShared';

type School = {
  id: number;
  name: string;
  seats: number;
  used: number;
  expires: string;
  members: { email: string; prints: number }[];
};

export default function SchoolPage() {
  const { data, send, status } = useAdmin<School[]>('school');
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <h1 className="heading-1">Quản lý trường</h1>
      {status}
      {data?.length === 0 && <p>Tài khoản này không quản lý trường nào.</p>}
      {data?.map((school) => (
        <SchoolCard key={school.id} school={school} send={send} />
      ))}
    </div>
  );
}

function SchoolCard({ school, send }: { school: School; send: (path: string, body: unknown) => Promise<void> }) {
  const [email, setEmail] = useState('');
  const invite = (event: FormEvent) => {
    event.preventDefault();
    send('school', { id: school.id, email, action: 'add' });
  };
  return (
    <section className="flex flex-col gap-3">
      <h2 className="heading-2">{school.name}</h2>
      <p>
        Đã dùng {school.used}/{school.seats} ghế · hết hạn {school.expires}
      </p>
      <form className="flex flex-wrap items-end gap-3" onSubmit={invite}>
        <TextField
          label="Email Google của giáo viên"
          value={email}
          onChange={setEmail}
          hint="Giáo viên đăng nhập bằng email này là có Pro."
        />
        <button type="submit" className="btn btn-primary">
          Cấp ghế
        </button>
      </form>
      <Table head={['Email', 'Lượt in 30 ngày', 'Thao tác']}>
        {school.members.map((member) => (
          <tr key={member.email}>
            <td>{member.email}</td>
            <td>{member.prints}</td>
            <td>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  confirm(`Thu hồi ghế của ${member.email}?`) &&
                  send('school', { id: school.id, email: member.email, action: 'remove' })
                }
              >
                Thu hồi
              </button>
            </td>
          </tr>
        ))}
      </Table>
    </section>
  );
}
