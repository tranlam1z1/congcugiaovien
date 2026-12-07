import { MessageSquareText } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'toan-loi-van-lop-1-3',
  name: 'Toán lời văn lớp 1–3',
  description: 'Bài toán có lời văn kèm khung Bài giải và Đáp số.',
  icon: MessageSquareText,
  group: 'phieu-bai-tap',
  grades: [1, 2, 3],
  subjects: ['toan'],
  mode: 'print',
  keywords: ['giải toán', 'bài giải', 'nhiều hơn ít hơn', 'chia đều'],
  phase: 2,
  access: 'pro',
  guide: [
    'Chọn lớp, phạm vi số và các dạng toán.',
    'Chọn số bài mỗi phiếu; mỗi bài có khung Bài giải để học sinh viết.',
    'Bấm “Đổi bộ khác” để lấy bộ mới. Ghi lại mã đề nếu cần in lại đúng bộ đó.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Đề bài lấy từ đâu?',
      answer: 'Công cụ tự ghép từ mẫu đề với tên, đồ vật và số ngẫu nhiên, không chép từ sách giáo khoa.',
    },
    {
      question: 'Vì sao lớp 1 chỉ có hai dạng?',
      answer: 'Danh sách dạng bài đổi theo lớp cho đúng mức độ.',
    },
  ],
};

export default meta;
