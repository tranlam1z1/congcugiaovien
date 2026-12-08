import { Table, useAdmin } from './adminShared';

type Order = { code: number; email: string | null; period: string; amount: number; status: string; created_at: string };

export function Orders() {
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
