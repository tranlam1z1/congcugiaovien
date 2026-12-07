import { CalendarRange } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'phieu-bai-tap-cuoi-tuan-lop-3-4',
  name: 'Phiếu cuối tuần lớp 3–4',
  description: 'Toán, Tiếng Việt và viết đoạn ngắn theo tuần.',
  icon: CalendarRange,
  group: 'phieu-bai-tap',
  grades: [3, 4],
  subjects: ['chung', 'toan', 'tieng-viet'],
  mode: 'print',
  keywords: ['bài tập cuối tuần', 'ôn tập tuần', 'viết đoạn văn'],
  phase: 3,
  access: 'pro',
  guide: [
    'Chọn lớp và tuần học (1–35).',
    'Mỗi phiếu gồm một trang Toán và một trang Tiếng Việt.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Nội dung theo bộ sách nào?',
      answer: 'Không theo bộ sách nào. Mức độ theo tuần bám trình tự chung của chương trình 2018, thầy cô chọn tuần gần với tiến độ của lớp.',
    },
  ],
};

export default meta;
