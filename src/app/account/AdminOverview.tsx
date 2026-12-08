import { useState } from 'react';
import { SelectField } from '@/components/fields';
import { TOOLS } from '@/core/registry';
import { Table, useAdmin } from './adminShared';

const toolName = (slug: string) => TOOLS.find((tool) => tool.slug === slug)?.name ?? slug;

export function Overview() {
  const [days, setDays] = useState<'7' | '30' | '90'>('30');
  const { data, status } = useAdmin<{
    tools: { tool: string; opens: number; prints: number; pdfs: number }[];
    totals: { users: number; pro: number; revenue: number };
    newFeedback: number;
    misses: { q: string; n: number }[];
    errors: { message: string; n: number; last: string }[];
  }>(`admin/overview?days=${days}`);
  return (
    <>
      {status}
      {data && (
        <p>
          {data.totals.users} tài khoản · {data.totals.pro} đang Pro · doanh thu{' '}
          {data.totals.revenue.toLocaleString('vi-VN')} đ · {data.newFeedback} góp ý mới
        </p>
      )}
      <SelectField
        label="Khoảng thời gian"
        value={days}
        onChange={setDays}
        options={(['7', '30', '90'] as const).map((value) => ({ value, label: `${value} ngày` }))}
      />
      {data && (
        <>
          <h2 className="heading-2">10 công cụ mở nhiều nhất</h2>
          <Table head={['Công cụ', 'Lượt mở', 'In', 'Tải PDF']}>
            {data.tools.map((t) => (
              <tr key={t.tool}>
                <td>{toolName(t.tool)}</td>
                <td>{t.opens}</td>
                <td>{t.prints}</td>
                <td>{t.pdfs}</td>
              </tr>
            ))}
          </Table>
        </>
      )}
      {data && (
        <>
          <h2 className="heading-2">Từ khoá tìm không ra</h2>
          {data.misses.length === 0 ? (
            <p>Chưa có.</p>
          ) : (
            <Table head={['Từ khoá', 'Số lần']}>
              {data.misses.map((m) => (
                <tr key={m.q}>
                  <td>{m.q}</td>
                  <td>{m.n}</td>
                </tr>
              ))}
            </Table>
          )}
          <h2 className="heading-2">Lỗi JS gần đây</h2>
          {data.errors.length === 0 ? (
            <p>Chưa có.</p>
          ) : (
            <Table head={['Lỗi', 'Số lần', 'Gần nhất']}>
              {data.errors.map((e) => (
                <tr key={e.message}>
                  <td className="break-all">{e.message}</td>
                  <td>{e.n}</td>
                  <td>{e.last}</td>
                </tr>
              ))}
            </Table>
          )}
        </>
      )}
    </>
  );
}
