import { Route } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'me-cung',
  name: 'Mê cung',
  description: 'Mê cung vuông, tròn hoặc mê cung phép tính.',
  icon: Route,
  group: 'tro-choi',
  grades: [1, 2, 3, 4, 5],
  subjects: ['chung', 'toan'],
  mode: 'print',
  keywords: ['tìm đường', 'trò chơi', 'mê lộ'],
  phase: 3,
  access: 'free',
  guide: [
    'Chọn kiểu vuông, tròn hoặc phép tính.',
    'Chỉnh kích thước cho vừa sức học sinh.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Mê cung có bao nhiêu đường đi đúng?',
      answer: 'Chỉ một đường. Trang đáp án vẽ sẵn đường đó.',
    },
  ],
};

export default meta;
