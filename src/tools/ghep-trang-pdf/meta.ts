import { LayoutGrid } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'ghep-trang-pdf',
  name: 'Ghép nhiều trang trên một tờ',
  description: 'In 2 đến 16 trang một tờ hoặc in sách gấp đôi.',
  icon: LayoutGrid,
  group: 'tien-ich',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung'],
  mode: 'screen',
  keywords: ['n-up', 'booklet', 'in tiết kiệm giấy', 'in sách'],
  phase: 3,
  access: 'pro',
  guide: [
    'Chọn file PDF và số trang trên một tờ, hoặc sách gấp đôi.',
    'Xem thử tờ đầu rồi tải file đã ghép.',
  ],
  faq: [
    {
      question: 'File có bị gửi lên mạng không?',
      answer: 'Không. File được xử lý ngay trên máy.',
    },
  ],
};

export default meta;
