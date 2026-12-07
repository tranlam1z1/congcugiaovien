import { Hash } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'phieu-so-lop-1-3',
  name: 'Phiếu số lớp 1–3',
  description: 'Đếm hình, số liền trước liền sau, tách số, tia số.',
  icon: Hash,
  group: 'phieu-bai-tap',
  grades: [1, 2, 3],
  subjects: ['toan'],
  mode: 'print',
  keywords: ['đếm số', 'tách số', 'tia số', 'sắp xếp số', 'đọc viết số'],
  phase: 2,
  access: 'free',
  guide: [
    'Chọn phạm vi số và các dạng bài.',
    'Chỉnh số câu mỗi dạng rồi xem trước trang A4.',
    'Bấm “Đổi bộ khác” để lấy bộ mới. Ghi lại mã đề nếu cần in lại đúng bộ đó.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Đếm hình tối đa bao nhiêu?',
      answer: 'Mỗi ô đếm có tối đa 20 hình để trẻ đếm được.',
    },
    {
      question: 'Có đáp án không?',
      answer: 'Có. Bật “Kèm đáp án” để in trang đáp án ở cuối.',
    },
  ],
};

export default meta;
