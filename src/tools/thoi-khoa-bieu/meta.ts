import { CalendarClock } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'thoi-khoa-bieu',
  name: 'Thời khóa biểu',
  description: 'Soạn thời khóa biểu tô màu theo môn, in cho lớp và vở.',
  icon: CalendarClock,
  group: 'quan-ly-lop',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung'],
  mode: 'print',
  keywords: ['lịch học', 'tkb', 'tiết học'],
  phase: 2,
  access: 'free',
  guide: [
    'Chọn số tiết sáng, chiều và giờ vào tiết.',
    'Gõ tên môn vào từng ô; cùng môn được tô cùng màu.',
    'Chọn mẫu treo lớp hoặc mẫu cắt dán vở.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Có in đen trắng được không?',
      answer: 'Được. Bỏ chọn “Tô màu theo môn”.',
    },
    {
      question: 'Dữ liệu tôi nhập có gửi lên mạng không?',
      answer: 'Không. Mọi thứ được xử lý và lưu ngay trên máy của bạn.',
    },
  ],
};

export default meta;
