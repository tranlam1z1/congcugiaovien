import { ALargeSmall } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'bang-van-lop-1',
  name: 'Bảng vần lớp 1',
  description: 'Poster âm và vần theo nhóm, ghép A3.',
  icon: ALargeSmall,
  group: 'the-bang',
  grades: [1],
  subjects: ['tieng-viet'],
  mode: 'print',
  keywords: ['bảng âm vần', 'đánh vần', 'poster'],
  phase: 3,
  access: 'pro',
  guide: [
    'Chọn nhóm âm vần, cỡ chữ và khổ ghép.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Bảng dài hơn một trang thì sao?',
      answer: 'Công cụ tự chia thành nhiều bảng.',
    },
  ],
};

export default meta;
