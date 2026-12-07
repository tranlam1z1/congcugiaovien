import { Type } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'the-chu-the-tu',
  name: 'Thẻ chữ, thẻ từ',
  description: 'Thẻ chữ cái, âm, vần, dấu thanh cỡ tùy chọn.',
  icon: Type,
  group: 'the-bang',
  grades: [1, 2],
  subjects: ['tieng-viet'],
  mode: 'print',
  keywords: ['thẻ chữ cái', 'thẻ âm vần', 'bộ chữ'],
  phase: 2,
  access: 'pro',
  guide: [
    'Chọn loại thẻ: chữ cái, âm ghép, vần, dấu thanh hoặc từ tự nhập.',
    'Chọn cỡ thẻ, màu và số thẻ mỗi chữ.',
    'In rồi cắt theo nét đứt.',
  ],
  faq: [
    {
      question: 'Màu chữ có ý nghĩa gì?',
      answer: 'Nguyên âm màu đỏ, phụ âm màu xanh.',
    },
    {
      question: 'Có font tập viết tiểu học không?',
      answer: 'Chọn font Playwrite VN nếu cần chữ viết tay.',
    },
  ],
};

export default meta;
