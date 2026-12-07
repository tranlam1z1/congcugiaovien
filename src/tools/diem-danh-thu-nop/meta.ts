import { ClipboardCheck } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'diem-danh-thu-nop',
  name: 'Điểm danh và thu nộp',
  description: 'Bảng điểm danh tháng và bảng theo dõi khoản thu.',
  icon: ClipboardCheck,
  group: 'quan-ly-lop',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung'],
  mode: 'print',
  keywords: ['chuyên cần', 'thu tiền', 'bảng ký', 'sổ theo dõi'],
  phase: 2,
  access: 'free',
  guide: [
    'Chọn bảng điểm danh tháng hoặc bảng thu nộp.',
    'Nhập danh sách lớp, hoặc để trống để in bảng trắng.',
    'Nhập ngày nghỉ hoặc tên các khoản thu.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Lớp đông có bị tràn trang không?',
      answer: 'Không. Bảng tự sang trang và lặp lại dòng tiêu đề.',
    },
    {
      question: 'Dữ liệu tôi nhập có gửi lên mạng không?',
      answer: 'Không. Mọi thứ được xử lý và lưu ngay trên máy của bạn.',
    },
  ],
};

export default meta;
