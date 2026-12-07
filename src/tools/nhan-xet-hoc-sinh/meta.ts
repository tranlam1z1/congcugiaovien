import { MessageCircle } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'nhan-xet-hoc-sinh',
  name: 'Nhận xét học sinh (TT27)',
  description: 'Gợi ý lời nhận xét cho cả lớp, sửa tay từng em.',
  icon: MessageCircle,
  group: 'quan-ly-lop',
  grades: [1, 2, 3, 4, 5],
  subjects: ['chung'],
  mode: 'print',
  keywords: ['lời nhận xét', 'thông tư 27', 'học bạ', 'đánh giá'],
  phase: 1,
  access: 'free',
  isNew: true,
  guide: [
    'Dán danh sách lớp hoặc nhập từ Excel (dùng chung với Chia nhóm và Công cụ trên lớp).',
    'Chọn xưng hô, trọng tâm môn và mức chung cho cả lớp.',
    'Em nào khác mức chung thì chọn riêng Học tập, Phẩm chất; sửa tay lời nhận xét nếu cần.',
    'Bấm “Viết lại” để đổi lời mà vẫn giữ mức đã chọn.',
    'Chép tất cả để dán vào Excel, tải CSV, hoặc in và tải PDF bảng nhận xét.',
  ],
  faq: [
    {
      question: 'Lời nhận xét có dùng được ngay vào học bạ không?',
      answer:
        'Đây là bản nháp gợi ý theo các mức của Thông tư 27. Thầy cô cần đọc lại và sửa cho đúng với từng em trước khi ghi vào học bạ.',
    },
    {
      question: 'Dữ liệu học sinh có được gửi đi đâu không?',
      answer:
        'Không. Danh sách lớp, mức đánh giá và lời nhận xét chỉ lưu trong trình duyệt trên máy này.',
    },
    {
      question: 'Mở file CSV bằng Excel bị lỗi font?',
      answer:
        'File đã lưu dạng UTF-8 có đánh dấu để Excel nhận đúng tiếng Việt. Nếu vẫn lỗi, mở Excel, chọn Dữ liệu > Từ văn bản/CSV và chọn mã 65001 (UTF-8).',
    },
  ],
};

export default meta;
