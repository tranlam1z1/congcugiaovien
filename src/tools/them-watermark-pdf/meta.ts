import { Stamp } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'them-watermark-pdf',
  name: 'Watermark và đánh số trang',
  description: 'Đóng dấu chữ, logo và đánh số trang cho PDF.',
  icon: Stamp,
  group: 'tien-ich',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung'],
  mode: 'screen',
  keywords: ['watermark', 'đóng dấu', 'số trang', 'logo'],
  phase: 2,
  access: 'pro',
  guide: [
    'Chọn file PDF.',
    'Cài đặt dấu chữ hoặc logo và cách đánh số trang.',
    'Chọn khoảng trang, bấm “Xem thử trang đầu”.',
    'Bấm “Tải PDF đã đóng dấu”.',
  ],
  faq: [
    {
      question: 'File có bị gửi lên mạng không?',
      answer: 'Không. File được xử lý ngay trên máy của bạn.',
    },
    {
      question: 'File gốc có bị đổi không?',
      answer: 'Không. Công cụ tạo một file mới.',
    },
  ],
};

export default meta;
