import { Palette } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'to-mau-theo-so',
  name: 'Tô màu theo số',
  description: 'Tranh chia vùng đánh số kèm bảng màu.',
  icon: Palette,
  group: 'to-mau-ve',
  grades: [1, 2, 3],
  subjects: ['chung'],
  mode: 'print',
  keywords: ['tranh tô màu', 'số màu'],
  phase: 2,
  access: 'pro',
  guide: [
    'Chọn tranh và số màu (4–8).',
    'In nhiều bản thì mỗi bản đánh số khác nhau, hoặc mỗi trang một tranh.',
    'Trang đáp án in tranh đã tô sẵn.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Cần in màu không?',
      answer: 'Bảng màu ở chân trang và đáp án cần in màu. Nếu in đen trắng, giáo viên đọc tên màu.',
    },
  ],
};

export default meta;
