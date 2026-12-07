import { Sun } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'bai-tap-on-tet-on-he',
  name: 'Ôn Tết, ôn hè',
  description: 'Mỗi ngày một trang ôn tập, có bìa và bảng theo dõi.',
  icon: Sun,
  group: 'phieu-bai-tap',
  grades: [1, 2, 3, 4, 5],
  subjects: ['chung', 'toan', 'tieng-viet'],
  mode: 'print',
  keywords: ['ôn hè', 'ôn tết', 'nghỉ hè', 'bài tập về nhà'],
  phase: 3,
  access: 'pro',
  guide: [
    'Chọn dịp nghỉ, lớp và số ngày ôn.',
    'Mỗi ngày một trang; có thể bỏ trang bìa và bảng theo dõi.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'In được tối đa bao nhiêu ngày?',
      answer: 'Tối đa 40 ngày mỗi quyển. In cho nhiều học sinh thì số trang tăng nhiều, nên xem số trang trước khi in.',
    },
  ],
};

export default meta;
