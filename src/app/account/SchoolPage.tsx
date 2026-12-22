/** Trang gói Trường: giáo viên nhập mã mời, người quản lý quản ghế, logo, thư viện. Quyền kiểm ở server. */
import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { TextField } from '@/components/fields';
import { ImageField } from '@/components/ImageField';
import { api, useMe, type Me } from '@/core/account';
import { MAX_IMAGE_CHARS } from '@/core/library';
import { Table, useAdmin } from './adminShared';

type School = {
  id: number;
  name: string;
  seats: number;
  used: number;
  expires: string;
  members: { email: string; prints: number }[];
  code: string;
  logo: string;
  items: { id: number; tool: string; name: string; author: string }[];
};

export default function SchoolPage() {
  const { data, send, status } = useAdmin<School[]>('school');
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <h1 className="heading-1">Gói Trường</h1>
      <JoinForm />
      {status}
      {data?.map((school) => (
        <SchoolCard key={school.id} school={school} send={send} />
      ))}
    </div>
  );
}

function JoinForm() {
  const [me, setMe] = useMe();
  // Link mời chỉ điền sẵn mã; giáo viên vẫn phải bấm mới vào trường.
  // Không dùng `location`: trang này được dựng HTML sẵn trên Node khi build.
  const [params] = useSearchParams();
  const [code, setCode] = useState(params.get('ma') ?? '');
  const [message, setMessage] = useState('');
  const join = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await api('school/join', { code });
      setMe(await api<Me>('me'));
      setMessage('Đã vào trường.');
    } catch (cause) {
      setMessage((cause as Error).message);
    }
  };
  return (
    <section className="flex flex-col gap-3">
      {me.school ? (
        <p>Bạn đang thuộc {me.school.name}.</p>
      ) : (
        <form className="flex flex-wrap items-end gap-3" onSubmit={join}>
          <TextField label="Mã mời của trường" value={code} maxLength={20} onChange={setCode} />
          <button type="submit" className="btn btn-primary" disabled={!code.trim()}>
            Vào trường
          </button>
        </form>
      )}
      <p role="status">{message}</p>
    </section>
  );
}

function SchoolCard({ school, send }: { school: School; send: (path: string, body: unknown) => Promise<boolean> }) {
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
      <div className="flex flex-wrap items-center gap-3">
        {school.code && (
          <p>
            Mã mời: <strong>{school.code}</strong> · link {location.origin}/truong?ma={school.code}
          </p>
        )}
        <button
          type="button"
          className="btn"
          onClick={() =>
            (!school.code || confirm('Đổi mã? Mã cũ sẽ hết dùng được.')) &&
            send('school', { id: school.id, action: 'code' })
          }
        >
          {school.code ? 'Đổi mã mời' : 'Tạo mã mời'}
        </button>
        {school.code && (
          <button type="button" className="btn" onClick={() => send('school', { id: school.id, action: 'code-off' })}>
            Tắt mã mời
          </button>
        )}
      </div>
      <ImageField
        label="Tải logo trường"
        value={school.logo}
        maxSize={300}
        maxChars={MAX_IMAGE_CHARS}
        onChange={(data) => send('school', { id: school.id, action: 'logo', data })}
      />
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
      <h3 className="font-bold">Thư viện chung</h3>
      <p>Giáo viên chia sẻ mẫu từ mục “Mẫu đã lưu” của công cụ. Không nhập tên học sinh vào nội dung lưu.</p>
      <Table head={['Tên mẫu', 'Công cụ', 'Người chia sẻ', 'Thao tác']}>
        {school.items.map((item) => (
          <tr key={item.id}>
            <td>{item.name}</td>
            <td>{item.tool}</td>
            <td>{item.author}</td>
            <td>
              <button
                type="button"
                className="btn"
                onClick={() => confirm(`Xoá mẫu ${item.name}?`) && send('school/shared/delete', { id: item.id })}
              >
                Xoá
              </button>
            </td>
          </tr>
        ))}
      </Table>
    </section>
  );
}
