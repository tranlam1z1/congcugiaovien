import { useState } from 'react';
import { SelectField } from '@/components/fields';
import { Table, useAdmin } from './adminShared';

export function Overview() {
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
