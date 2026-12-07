import { Shapes } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'day-quy-luat',
  name: 'Dãy quy luật',
  description: 'Điền tiếp dãy số, hình, màu theo quy luật.',
  icon: Shapes,
  group: 'tro-choi',
  grades: [1, 2, 3],
  subjects: ['toan'],
  mode: 'print',
  keywords: ['quy luật', 'dãy số', 'mẫu lặp', 'logic'],
  phase: 3,
  access: 'pro',
  guide: [
    'Chọn dạng dãy, phạm vi số và kiểu lặp.',
    'Học sinh điền hoặc vẽ, tô vào ô trống.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Dãy màu in đen trắng được không?',
      answer: 'Không nên. Dãy màu cần in màu; máy in đen trắng thì chọn dãy hình hoặc dãy số.',
    },
  ],
};

export default meta;
