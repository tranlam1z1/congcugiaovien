/** Mã giảm giá, doanh thu, thông báo và trang tĩnh. */
import { useEffect, useState, type FormEvent } from 'react';
import { NumberField, SelectField, TextAreaField, TextField } from '@/components/fields';
import { api } from '@/core/account';
import type { Content, Notice } from '@/core/content';
import { Table, useAdmin } from './adminShared';

const money = (n: number) => `${n.toLocaleString('vi-VN')} đ`;
const DATE_HINT = 'Dạng 2027-01-31, để trống là không giới hạn.';

type Coupon = {
  code: string;
  percent: number;
  amount: number;
  expires: string;
  maxUses: number;
  period: '' | 'month' | 'year';
  used?: number;
};
const NEW_COUPON: Coupon = { code: '', percent: 10, amount: 0, expires: '', maxUses: 0, period: '' };
const PERIODS = [
  { value: '', label: 'Cả hai' },
  { value: 'month', label: 'Tháng' },
  { value: 'year', label: 'Năm' },
] as const;

export function Coupons() {
  const [draft, setDraft] = useState(NEW_COUPON);
  const { data, send, status } = useAdmin<Coupon[]>('admin/coupons');
  const set = (patch: Partial<Coupon>) => setDraft({ ...draft, ...patch });
  const save = (event: FormEvent) => {
    event.preventDefault();
    send('admin/coupons', draft);
  };
  return (
    <>
      <form className="flex flex-wrap items-end gap-3" onSubmit={save}>
        <TextField label="Mã" value={draft.code} onChange={(code) => set({ code })} maxLength={20} />
        <NumberField label="Giảm %" value={draft.percent} min={0} max={99} onChange={(percent) => set({ percent })} />
        <NumberField label="Hoặc giảm tiền (đ)" value={draft.amount} min={0} max={100_000_000} onChange={(amount) => set({ amount })} />
        <NumberField label="Số lượt (0 là không giới hạn)" value={draft.maxUses} min={0} max={1_000_000} onChange={(maxUses) => set({ maxUses })} />
        <TextField label="Hết hạn" value={draft.expires} onChange={(expires) => set({ expires })} hint={DATE_HINT} />
        <SelectField<Coupon['period']> label="Kỳ áp dụng" value={draft.period} options={PERIODS} onChange={(period) => set({ period })} />
        <button type="submit" className="btn btn-primary">
          Lưu mã
        </button>
      </form>
      {status}
      <Table head={['Mã', 'Giảm', 'Đã dùng', 'Hết hạn', 'Kỳ', 'Thao tác']}>
        {data?.map((c) => (
          <tr key={c.code}>
            <td>{c.code}</td>
            <td>{c.percent ? `${c.percent}%` : money(c.amount)}</td>
            <td>{c.maxUses ? `${c.used}/${c.maxUses}` : c.used}</td>
            <td>{c.expires || '—'}</td>
            <td>{PERIODS.find((p) => p.value === c.period)?.label}</td>
            <td>
              <button
                type="button"
                className="btn"
                onClick={() => confirm(`Xoá mã ${c.code}?`) && send('admin/coupons/delete', { code: c.code })}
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

type Row = { orders: number; amount: number };

export function Revenue() {
  const { data, status } = useAdmin<{
    days: (Row & { day: string })[];
    months: (Row & { month: string })[];
    totals: { users: number; newUsers: number; paying: number; expiring: number };
  }>('admin/revenue');
  if (!data) return <>{status}</>;
  const { users, newUsers, paying, expiring } = data.totals;
  const tables = [
    { title: 'Theo tháng', rows: data.months.map((r) => ({ ...r, label: r.month })) },
    { title: 'Theo ngày (90 ngày gần nhất)', rows: data.days.map((r) => ({ ...r, label: r.day })) },
  ];
  return (
    <>
      {status}
      <p>
        {newUsers} tài khoản mới trong 30 ngày · {users ? Math.round((paying / users) * 100) : 0}% đã từng
        trả tiền · {expiring} gói Pro hết hạn trong 7 ngày
      </p>
      {tables.map((table) => (
        <section key={table.title} className="flex flex-col gap-2">
          <h2 className="heading-2">{table.title}</h2>
          <Table head={['Thời gian', 'Số đơn', 'Doanh thu']}>
            {table.rows.map((r) => (
              <tr key={r.label}>
                <td>{r.label}</td>
                <td>{r.orders}</td>
                <td>{money(r.amount)}</td>
              </tr>
            ))}
          </Table>
        </section>
      ))}
    </>
  );
}

const PAGE_LABELS = {
  about: 'Giới thiệu',
  faq: 'Câu hỏi thường gặp (trang Giới thiệu)',
  privacy: 'Quyền riêng tư',
} as const;

export function ContentEditor() {
  const [content, setContent] = useState<Content>();
  const [status, setStatus] = useState('');

  // Lấy bản đang chạy từ server, không dùng bản nhớ trên máy.
  useEffect(() => {
    api<Content>('content').then(setContent, (cause: Error) => setStatus(cause.message));
  }, []);

  if (!content) return <p role="status">{status || 'Đang tải…'}</p>;

  const setNotice = (patch: Partial<Notice>) =>
    setContent({ ...content, notice: { ...content.notice, ...patch } });
  const save = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await api('admin/content', content);
      setStatus('Đã lưu, áp dụng ngay.');
    } catch (cause) {
      setStatus((cause as Error).message);
    }
  };

  return (
    <form className="flex max-w-3xl flex-col gap-4" onSubmit={save}>
      <TextField label="Thông báo trang chủ" value={content.notice.text} onChange={(text) => setNotice({ text })} maxLength={200} />
      <TextField label="Liên kết khi bấm" value={content.notice.link} onChange={(link) => setNotice({ link })} hint="Bắt đầu bằng / hoặc https://" />
      <TextField label="Hiện từ ngày" value={content.notice.from} onChange={(from) => setNotice({ from })} hint={DATE_HINT} />
      <TextField label="Đến hết ngày" value={content.notice.to} onChange={(to) => setNotice({ to })} hint={DATE_HINT} />
      {(Object.keys(PAGE_LABELS) as (keyof typeof PAGE_LABELS)[]).map((key) => (
        <TextAreaField
          key={key}
          label={PAGE_LABELS[key]}
          rows={10}
          value={content.pages[key]}
          onChange={(text) => setContent({ ...content, pages: { ...content.pages, [key]: text } })}
          hint="Markdown: ## tiêu đề, - danh sách, **đậm**, [chữ](liên kết). Để trống là dùng bản mặc định."
        />
      ))}
      {status && <p role="status">{status}</p>}
      <button type="submit" className="btn btn-primary self-start">
        Lưu nội dung
      </button>
    </form>
  );
}
