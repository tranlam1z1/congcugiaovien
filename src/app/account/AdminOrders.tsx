import { useState } from 'react';
import { api } from '@/core/account';
import { Table, useAdmin, usePaged } from './adminShared';

type Order = {
  code: number;
  email: string | null;
  period: string;
  amount: number;
  status: string;
  created_at: string;
  paid_at: string | null;
};
type Data = { orders: Order[]; log: { id: number; at: string; code: number | null; result: string }[] };

const STATUS: Record<string, string> = {
  pending: 'Chờ thanh toán',
  paid: 'Đã thanh toán',
  refunded: 'Hoàn tiền',
};
const HEAD = ['Mã đơn', 'Email', 'Kỳ', 'Số tiền', 'Tạo lúc (UTC)'];
const periodName = (period: string) => (period === 'year' ? 'Năm' : 'Tháng');

async function downloadOrders() {
  const { orders } = await api<Data>('admin/orders?all=1');
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const text = (value: string) => ({ value, type: String });
  const rows = [
    [...HEAD, 'Trả lúc (UTC)', 'Trạng thái'].map((value) => ({ ...text(value), fontWeight: 'bold' as const })),
    ...orders.map((o) => [
      // Mã đơn dài hơn 15 chữ số: để dạng chữ cho Excel khỏi làm tròn.
      text(String(o.code)),
      text(o.email ?? '(đã xoá)'),
      text(periodName(o.period)),
      { value: o.amount, type: Number },
      text(o.created_at),
      text(o.paid_at ?? ''),
      text(STATUS[o.status] ?? o.status),
    ]),
  ];
  await writeXlsxFile(rows, {
    columns: [20, 30, 8, 12, 20, 20, 18].map((width) => ({ width })),
  }).toFile('don-hang.xlsx');
}

export function Orders() {
  const { query, search, more } = usePaged('Tìm theo mã đơn hoặc email');
  const { data, send, status } = useAdmin<Data>(`admin/orders?${query}`);
  const [failed, setFailed] = useState(false);
  return (
    <>
      {search}
      {status}
      <button
        type="button"
        className="btn self-start"
        onClick={() => {
          setFailed(false);
          downloadOrders().catch(() => setFailed(true));
        }}
      >
        Xuất Excel
      </button>
      {failed && <p role="alert">Chưa xuất được file, bạn thử lại.</p>}
      <Table head={[...HEAD, 'Trạng thái', 'Thao tác']}>
        {data?.orders.map((o) => (
          <tr key={o.code}>
            <td>{o.code}</td>
            <td>{o.email ?? '(đã xoá)'}</td>
            <td>{periodName(o.period)}</td>
            <td>{o.amount.toLocaleString('vi-VN')}</td>
            <td>{o.created_at}</td>
            <td>{STATUS[o.status] ?? o.status}</td>
            <td>
              {o.status === 'paid' ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    confirm(
                      `Ghi đơn ${o.code} là đã hoàn tiền và trừ một ${periodName(o.period).toLowerCase()} Pro? Việc này không chuyển tiền: bạn tự hoàn qua ngân hàng.`,
                    ) && send('admin/orders', { code: o.code, action: 'refund' })
                  }
                >
                  Đã hoàn tiền
                </button>
              ) : (
                o.status !== 'refunded' && (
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
                )
              )}
            </td>
          </tr>
        ))}
      </Table>
      {more(data?.orders.length)}
      <h2 className="heading-2">Log webhook</h2>
      <Table head={['Lúc (UTC)', 'Mã đơn', 'Kết quả']}>
        {data?.log.map((row) => (
          <tr key={row.id}>
            <td>{row.at}</td>
            <td>{row.code ?? '—'}</td>
            <td>{row.result}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
