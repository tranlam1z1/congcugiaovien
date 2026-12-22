/** Xem thay đổi, xuất bản, khôi phục phiên bản. */
import { Table, useAdmin } from './adminShared';
import { changes } from './diff';

const PARTS: Record<string, string> = {
  config: 'Công cụ, gói và quyền',
  content: 'Thông báo và trang',
  vocab: 'Từ vựng tiếng Anh',
  bank: 'Ngân hàng nội dung',
};
const MAX_SHOWN = 100;
const short = (text?: string) => (text === undefined ? '—' : text.length > 300 ? `${text.slice(0, 300)}…` : text || '(trống)');

type Draft = { id: number; key: string; by_email: string; at: string; value: unknown; live: unknown };
type Data = { drafts: Draft[]; versions: Omit<Draft, 'value' | 'live'>[] };

export function Publish() {
  const { data, send, status } = useAdmin<Data>('admin/publish');
  if (!data) return <>{status}</>;
  // Bản mới nhất của mỗi mục là bản đang chạy.
  const running = new Set(Object.keys(PARTS).map((key) => data.versions.find((v) => v.key === key)?.id));

  return (
    <>
      {status}
      <h2 className="heading-2">Chờ xuất bản</h2>
      {!data.drafts.length && <p>Không có bản nháp nào.</p>}
      {data.drafts.map((draft) => {
        const list = changes(draft.live, draft.value);
        return (
          <section key={draft.id} className="card flex flex-col gap-3 p-4">
            <h3 className="font-semibold">{PARTS[draft.key]}</h3>
            <p className="text-muted">
              {draft.by_email} lưu lúc {draft.at} (UTC) · {list.length} chỗ khác bản đang chạy
            </p>
            {list.length > 0 && (
              <Table head={['Mục', 'Đang chạy', 'Bản nháp']}>
                {list.slice(0, MAX_SHOWN).map((change, i) => (
                  <tr key={i}>
                    <td>{change.path}</td>
                    <td className="break-words whitespace-pre-wrap">{short(change.before)}</td>
                    <td className="break-words whitespace-pre-wrap">{short(change.after)}</td>
                  </tr>
                ))}
              </Table>
            )}
            {list.length > MAX_SHOWN && <p>Còn {list.length - MAX_SHOWN} thay đổi chưa hiện.</p>}
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn btn-primary" onClick={() => send('admin/publish', { id: draft.id })}>
                Xuất bản {PARTS[draft.key]}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => confirm(`Bỏ bản nháp ${PARTS[draft.key]}?`) && send('admin/publish/discard', { id: draft.id })}
              >
                Bỏ bản nháp
              </button>
            </div>
          </section>
        );
      })}
      <h2 className="heading-2">Lịch sử</h2>
      <Table head={['Lúc (UTC)', 'Mục', 'Người xuất bản', 'Thao tác']}>
        {data.versions.map((version) => (
          <tr key={version.id}>
            <td>{version.at}</td>
            <td>{PARTS[version.key]}</td>
            <td>{version.by_email || 'Bản có từ trước'}</td>
            <td>
              {running.has(version.id) ? (
                'Đang chạy'
              ) : (
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    confirm(`Đưa ${PARTS[version.key]} về bản lúc ${version.at}?`) && send('admin/publish/restore', { id: version.id })
                  }
                >
                  Khôi phục
                </button>
              )}
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
