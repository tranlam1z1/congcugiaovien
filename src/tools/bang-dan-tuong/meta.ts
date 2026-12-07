import { Presentation } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'bang-dan-tuong',
  name: 'Bảng dán tường',
  description: 'Poster nội quy, bảng chữ cái, cửu chương ghép nhiều tờ.',
  icon: Presentation,
  group: 'the-bang',
  grades: [1, 2, 3, 4, 5],
  subjects: ['chung'],
  mode: 'print',
  keywords: ['poster', 'nội quy lớp', 'khẩu hiệu', 'cửu chương', 'bảng chữ cái'],
  phase: 3,
  access: 'pro',
  guide: [
    'Chọn loại bảng và khổ ghép.',
    'Khi ghép A3, A2: in không thu nhỏ, cắt mép trắng rồi dán các tờ lại.',
  ],
  faq: [
    {
      question: 'Vì sao chữ ở chỗ nối bị chia đôi?',
      answer: 'Poster được cắt thành nhiều tờ. Máy in chừa mép trắng nên có thể mất một ít nét ở chỗ nối; dùng in tràn lề nếu máy hỗ trợ.',
    },
  ],
};

export default meta;
