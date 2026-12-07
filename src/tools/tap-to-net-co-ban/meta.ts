import { Spline } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'tap-to-net-co-ban',
  name: 'Tập tô nét cơ bản',
  description: 'Nét thẳng, cong, sóng, xoắn cho bé chuẩn bị vào lớp 1.',
  icon: Spline,
  group: 'giay-tap-viet',
  grades: [1],
  subjects: ['tieng-viet'],
  mode: 'print',
  keywords: ['tô nét', 'tiền tiểu học', 'mẫu giáo', 'nét đứt'],
  phase: 2,
  access: 'pro',
  guide: [
    'Chọn các dạng nét và số dòng mỗi trang.',
    'Chỉnh độ dày nét, bật hoặc tắt hình con ong và bông hoa.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Nên dùng cho lứa tuổi nào?',
      answer: 'Trẻ mẫu giáo lớn và đầu lớp 1 đang luyện cầm bút.',
    },
    {
      question: 'Một dạng nét có in được cả trang không?',
      answer: 'Có. Chỉ chọn một dạng thì cả trang lặp lại dạng đó.',
    },
  ],
};

export default meta;
