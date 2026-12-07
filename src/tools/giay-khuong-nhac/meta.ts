import { ListMusic } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'giay-khuong-nhac',
  name: 'Giấy khuông nhạc trống',
  description: 'Khuông nhạc 6–12 dòng, in sẵn khóa Sol, Fa.',
  icon: ListMusic,
  group: 'giay-tap-viet',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['am-nhac'],
  mode: 'print',
  keywords: ['giấy chép nhạc', 'khóa sol', 'âm nhạc'],
  phase: 3,
  access: 'pro',
  guide: [
    'Chọn số khuông, khoảng cách và khóa nhạc.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'In hai tay cho đàn phím được không?',
      answer: 'Được, chọn “Khuông kép”.',
    },
  ],
};

export default meta;
