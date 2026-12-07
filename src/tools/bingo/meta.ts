import { Grid3x3 } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'bingo',
  name: 'Bingo',
  description: 'Thẻ bingo mỗi em một khác, có chế độ gọi ngẫu nhiên.',
  icon: Grid3x3,
  group: 'tro-choi',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung', 'toan', 'tieng-anh'],
  mode: 'both',
  keywords: ['lô tô', 'trò chơi', 'gọi số'],
  phase: 2,
  access: 'free',
  guide: [
    'Chọn nội dung: dãy số, danh sách từ hoặc phép tính.',
    'Chọn lưới, số thẻ và số thẻ mỗi trang.',
    'In thẻ cho học sinh; bấm “Toàn màn hình” rồi “Gọi tiếp” để gọi ngẫu nhiên.',
  ],
  faq: [
    {
      question: 'Các thẻ có trùng nhau không?',
      answer: 'Mỗi thẻ có một cách xếp khác nhau.',
    },
    {
      question: 'Chế độ phép tính dùng thế nào?',
      answer: 'Thẻ ghi kết quả, giáo viên đọc phép tính trên màn hình hoặc trên thẻ gọi.',
    },
  ],
};

export default meta;
