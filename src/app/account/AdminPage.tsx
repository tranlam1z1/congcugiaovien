/** Quản trị (PRD mục 6). Quyền kiểm ở server; trang này chỉ hiển thị. */
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { NumberField, SelectField, TextField } from '@/components/fields';
import { api, useMe, type Config, type Me } from '@/core/account';
import { TOOLS } from '@/core/registry';
import type { Access } from '@/core/types';

const TABS = {
  overview: 'Tổng quan',
  users: 'Người dùng',
  orders: 'Đơn hàng',
  feedback: 'Góp ý',
  config: 'Gói và quyền',
};
type Tab = keyof typeof TABS;

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>('overview');
  const View = { overview: Overview, users: Users, orders: Orders, feedback: Feedback, config: Settings }[tab];
  return (
    <div className="flex flex-col gap-4">
      <h1 className="heading-1">Quản trị</h1>
      <nav aria-label="Mục quản trị" className="flex flex-wrap gap-2">
        {(Object.keys(TABS) as Tab[]).map((id) => (
          <button
            key={id}
            type="button"
            className={tab === id ? 'btn btn-primary' : 'btn'}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setTab(id)}
          >
            {TABS[id]}
          </button>
        ))}
      </nav>
      <View />
    </div>
  );
}

function useAdmin<T>(path: string) {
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

const Table = ({ head, children }: { head: string[]; children: ReactNode }) => (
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

function Overview() {
  const [days, setDays] = useState<'7' | '30' | '90'>('30');
  const { data, status } = useAdmin<{
    tools: { tool: string; opens: number; prints: number; pdfs: number }[];
    totals: { users: number; pro: number; revenue: number };
  }>(`admin/overview?days=${days}`);
  return (
    <>
      {status}
      {data && (
        <p>
          {data.totals.users} tài khoản · {data.totals.pro} đang Pro · doanh thu{' '}
          {data.totals.revenue.toLocaleString('vi-VN')} đ
        </p>
      )}
      <SelectField
        label="Khoảng thời gian"
        value={days}
        onChange={setDays}
        options={(['7', '30', '90'] as const).map((value) => ({ value, label: `${value} ngày` }))}
      />
      {data && (
        <Table head={['Công cụ', 'Lượt mở', 'In', 'Tải PDF']}>
          {data.tools.map((t) => (
            <tr key={t.tool}>
              <td>{t.tool}</td>
              <td>{t.opens}</td>
              <td>{t.prints}</td>
              <td>{t.pdfs}</td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}

type User = { id: number; email: string; name: string; pro_until: string | null; locked: number };

function Users() {
  const [q, setQ] = useState('');
  const [days, setDays] = useState(30);
  const [reason, setReason] = useState('');
  const { data, send, status } = useAdmin<User[]>(`admin/users?q=${encodeURIComponent(q)}`);
  const act = (id: number, action: string) => send('admin/users', { id, action, days, reason });
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <TextField label="Tìm theo email hoặc tên" value={q} onChange={setQ} />
        <NumberField label="Số ngày cấp Pro" value={days} onChange={setDays} min={1} max={3660} />
        <TextField label="Lý do cấp" value={reason} onChange={setReason} />
      </div>
      {status}
      <Table head={['Email', 'Tên', 'Pro đến (UTC)', 'Thao tác']}>
        {data?.map((u) => (
          <tr key={u.id}>
            <td>{u.email}</td>
            <td>{u.name}</td>
            <td>{u.pro_until ?? '—'}</td>
            <td className="flex flex-wrap gap-2">
              <button type="button" className="btn" disabled={!reason.trim()} onClick={() => act(u.id, 'grant')}>
                Cấp Pro
              </button>
              <button type="button" className="btn" onClick={() => act(u.id, u.locked ? 'unlock' : 'lock')}>
                {u.locked ? 'Mở khoá' : 'Khoá'}
              </button>
              <button
                type="button"
                className="btn"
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

type Order = { code: number; email: string | null; period: string; amount: number; status: string; created_at: string };

function Orders() {
  const { data, send, status } = useAdmin<Order[]>('admin/orders');
  return (
    <>
      {status}
      <Table head={['Mã đơn', 'Email', 'Kỳ', 'Số tiền', 'Tạo lúc (UTC)', 'Trạng thái']}>
        {data?.map((o) => (
          <tr key={o.code}>
            <td>{o.code}</td>
            <td>{o.email ?? '(đã xoá)'}</td>
            <td>{o.period === 'year' ? 'Năm' : 'Tháng'}</td>
            <td>{o.amount.toLocaleString('vi-VN')}</td>
            <td>{o.created_at}</td>
            <td>
              {o.status === 'paid' ? (
                'Đã thanh toán'
              ) : (
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    confirm(`Kích hoạt tay đơn ${o.code}? Chỉ làm khi đã thấy tiền về.`) &&
                    send('admin/orders', { code: o.code })
                  }
                >
                  Kích hoạt tay
                </button>
              )}
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}

type Note = { id: number; created_at: string; subject: string; message: string; email: string; status: string };

const NOTE_STATUS = [
  { value: 'moi', label: 'Mới' },
  { value: 'dang-xu-ly', label: 'Đang xử lý' },
  { value: 'xong', label: 'Đã xong' },
  { value: 'bo-qua', label: 'Bỏ qua' },
];

function Feedback() {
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

const LIMITS = [
  ['priceMonth', 'Giá 1 tháng (đ)'],
  ['priceYear', 'Giá 1 năm (đ)'],
  ['limitGuest', 'Lượt in mỗi ngày của khách'],
  ['limitFree', 'Lượt in mỗi ngày của Free'],
] as const;

function Settings() {
  const [me, setMe] = useMe();
  const [config, setConfig] = useState<Config>();
  const [status, setStatus] = useState('');

  // Lấy bản đang chạy từ server, không dùng bản nhớ trên máy.
  useEffect(() => {
    api<Me>('me').then(
      (next) => setConfig(next.config),
      (cause: Error) => setStatus(cause.message),
    );
  }, []);

  if (!config) return <p role="status">{status || 'Đang tải…'}</p>;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await api('admin/config', config);
      setMe({ ...me, config });
      setStatus('Đã lưu, áp dụng ngay.');
    } catch (cause) {
      setStatus((cause as Error).message);
    }
  };

  const setAccess = (slug: string, level: Access) =>
    setConfig({ ...config, access: { ...config.access, [slug]: level } });

  return (
    <form className="flex flex-col gap-4" onSubmit={save}>
      <div className="flex flex-wrap gap-3">
        {LIMITS.map(([key, label]) => (
          <NumberField
            key={key}
            label={label}
            value={config[key]}
            min={0}
            max={100_000_000}
            onChange={(value) => setConfig({ ...config, [key]: value })}
          />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TOOLS.map((tool) => (
          <SelectField<Access>
            key={tool.slug}
            label={tool.name}
            value={config.access[tool.slug] ?? tool.access}
            onChange={(level) => setAccess(tool.slug, level)}
            options={[
              { value: 'guest', label: 'Khách' },
              { value: 'free', label: 'Free' },
              { value: 'pro', label: 'Pro' },
            ]}
          />
        ))}
      </div>
      {status && <p role="status">{status}</p>}
      <button type="submit" className="btn btn-primary self-start">
        Lưu cấu hình
      </button>
    </form>
  );
}
