import { Grid2x2 } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'sudoku',
  name: 'Sudoku',
  description: 'Sudoku 4×4, 6×6, 9×9 dùng số hoặc hình.',
  icon: Grid2x2,
  group: 'tro-choi',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['toan'],
  mode: 'print',
  keywords: ['câu đố', 'logic'],
  phase: 3,
  access: 'free',
  guide: [
    'Chọn cỡ lưới, độ khó và số bài mỗi trang.',
    'Lớp nhỏ có thể dùng hình thay số ở lưới 4×4, 6×6.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Mỗi bài có mấy đáp án?',
      answer: 'Chỉ một đáp án, in ở trang đáp án.',
    },
  ],
};

export default meta;
