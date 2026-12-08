/** Nhật ký và sao lưu. */
import { useState, type ChangeEvent } from 'react';
import { api } from '@/core/account';
import { saveFile } from '@/core/download';
import { Table, useAdmin } from './adminShared';

export function Audit() {
  const { data, status } = useAdmin<{ at: string; email: string; action: string; detail: string }[]>('admin/audit');
  const [message, setMessage] = useState('');

  const download = async () => {
    try {
      const backup = await api<object>('admin/backup');
      saveFile('sao-luu-noi-dung.json', new Blob([JSON.stringify(backup)]), 'application/json');
    } catch (cause) {
      setMessage((cause as Error).message);
    }
  };

  const restore = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !confirm('Nhập sẽ ghi đè cấu hình, thông báo, trang tĩnh và từ vựng đang chạy. Tiếp tục?')) return;
    try {
      await api('admin/backup', JSON.parse(await file.text()));
      setMessage('Đã nhập bản sao lưu.');
    } catch (cause) {
      setMessage(cause instanceof SyntaxError ? 'File không phải JSON.' : (cause as Error).message);
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn" onClick={download}>
          Tải bản sao lưu
        </button>
        <label className="btn cursor-pointer focus-within:outline-3 focus-within:outline-accent">
          Nhập từ file
          <input type="file" className="sr-only" accept="application/json" onChange={restore} />
        </label>
      </div>
      {message && <p role="status">{message}</p>}
      {status}
      <Table head={['Lúc (UTC)', 'Ai', 'Việc', 'Chi tiết']}>
        {data?.map((row, i) => (
          <tr key={i}>
            <td>{row.at}</td>
            <td>{row.email}</td>
            <td>{row.action}</td>
            <td className="break-all">{row.detail}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
