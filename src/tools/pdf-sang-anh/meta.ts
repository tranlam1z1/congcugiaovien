import { FileImage } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'pdf-sang-anh',
  name: 'PDF sang ảnh',
  description: 'Xuất trang PDF thành ảnh PNG hoặc JPG.',
  icon: FileImage,
  group: 'tien-ich',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung'],
  mode: 'screen',
  keywords: ['pdf to jpg', 'pdf to png', 'chuyển đổi'],
  phase: 2,
  access: 'pro',
  guide: [
    'Chọn file PDF.',
    'Chọn PNG hoặc JPG, độ phân giải và các trang cần xuất.',
    'Bấm nút tải; nhiều trang được gói trong một file zip.',
  ],
  faq: [
    {
      question: 'File có bị gửi lên mạng không?',
      answer: 'Không. File được xử lý ngay trên máy của bạn.',
    },
    {
      question: 'Nên chọn độ phân giải nào?',
      answer: '150 dpi đủ để chiếu và gửi qua điện thoại; 300 dpi khi cần in lại.',
    },
  ],
};

export default meta;
