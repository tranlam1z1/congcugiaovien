import { Brush } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'tranh-to-mau-cho-be',
  name: 'Tranh tô màu cho bé',
  description: 'Tranh con vật, xe cộ, Tết, Trung thu kèm chữ tập đọc.',
  icon: Brush,
  group: 'to-mau-ve',
  grades: [1, 2],
  subjects: ['chung'],
  mode: 'print',
  keywords: ['tranh tô màu', 'con vật', 'xe cộ', 'tết', 'trung thu'],
  phase: 2,
  access: 'free',
  guide: [
    'Bấm chọn các tranh theo chủ đề.',
    'Chọn 1 hoặc 2 tranh mỗi trang, bật chữ tên tranh.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Tranh có bản quyền không?',
      answer: 'Tranh do dự án tự vẽ, không dùng nhân vật có bản quyền.',
    },
  ],
};

export default meta;
