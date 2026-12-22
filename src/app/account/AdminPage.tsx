/** Quản trị (PRD mục 6). Quyền kiểm ở server; trang này chỉ hiển thị. */
import { useState } from 'react';
import { useMe } from '@/core/account';
import { Audit } from './AdminAudit';
import { Bank } from './AdminBank';
import { Settings } from './AdminConfig';
import { Feedback } from './AdminFeedback';
import { ContentEditor, Coupons, Revenue } from './AdminGrowth';
import { Orders } from './AdminOrders';
import { Overview } from './AdminOverview';
import { Publish } from './AdminPublish';
import { Library, Schools, Vocab } from './AdminSchool';
import { Tools } from './AdminTools';
import { Users } from './AdminUsers';
import { confirmLeave } from './useDraft';

const TABS = {
  overview: 'Tổng quan',
  tools: 'Công cụ',
  users: 'Người dùng',
  orders: 'Đơn hàng',
  feedback: 'Góp ý',
  config: 'Gói và quyền',
  coupons: 'Mã giảm giá',
  revenue: 'Doanh thu',
  content: 'Thông báo và trang',
  schools: 'Gói Trường',
  vocab: 'Từ vựng',
  bank: 'Ngân hàng nội dung',
  library: 'Thư viện hình',
  publish: 'Xuất bản',
  audit: 'Nhật ký và sao lưu',
};
type Tab = keyof typeof TABS;
// Khớp EDITOR_PATHS ở server/api.js.
const EDITOR_TABS: Tab[] = ['feedback', 'vocab', 'bank', 'library'];

export default function AdminPage() {
  const [me] = useMe();
  const editorOnly = !!me.user?.editor && !me.user.admin;
  const tabs = editorOnly ? EDITOR_TABS : (Object.keys(TABS) as Tab[]);
  const [chosen, setTab] = useState<Tab>('overview');
  const tab = tabs.includes(chosen) ? chosen : tabs[0]!;
  const View = { overview: Overview, tools: Tools, users: Users, orders: Orders, feedback: Feedback, config: Settings,
    coupons: Coupons, revenue: Revenue, content: ContentEditor,
    schools: Schools, vocab: Vocab, bank: Bank, publish: Publish, library: Library, audit: Audit }[tab];
  return (
    <div className="flex flex-col gap-4">
      <h1 className="heading-1">Quản trị</h1>
      <nav aria-label="Mục quản trị" className="flex flex-wrap gap-2">
        {tabs.map((id) => (
          <button
            key={id}
            type="button"
            className={tab === id ? 'btn btn-primary' : 'btn'}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => id !== tab && confirmLeave() && setTab(id)}
          >
            {TABS[id]}
          </button>
        ))}
      </nav>
      <View />
    </div>
  );
}
