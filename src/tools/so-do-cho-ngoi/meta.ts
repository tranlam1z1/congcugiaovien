import { Armchair } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'so-do-cho-ngoi',
  name: 'Sơ đồ chỗ ngồi',
  description: 'Kéo thả đổi chỗ, xếp ngẫu nhiên, in A4 ngang.',
  icon: Armchair,
  group: 'quan-ly-lop',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung'],
  mode: 'print',
  keywords: ['xếp chỗ', 'sơ đồ lớp', 'bàn học'],
  phase: 2,
  access: 'free',
  guide: [
    'Nhập danh sách ở mục “Danh sách lớp”.',
    'Chọn số dãy, số bàn, số chỗ và cách xếp.',
    'Kéo thả hoặc bấm hai chỗ để đổi.',
    'Chọn góc nhìn rồi in A4 ngang.',
  ],
  faq: [
    {
      question: 'Đổi chỗ xong rồi sửa danh sách thì sao?',
      answer: 'Danh sách hoặc bố cục đổi thì các lần đổi chỗ được bỏ để tránh nhầm.',
    },
    {
      question: 'Dữ liệu tôi nhập có gửi lên mạng không?',
      answer: 'Không. Mọi thứ được xử lý và lưu ngay trên máy của bạn.',
    },
  ],
};

export default meta;
