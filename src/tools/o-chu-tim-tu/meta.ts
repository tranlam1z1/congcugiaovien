import { TextSearch } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'o-chu-tim-tu',
  name: 'Ô chữ và tìm từ',
  description: 'Tạo ô chữ có gợi ý hoặc bảng tìm từ ẩn.',
  icon: TextSearch,
  group: 'tro-choi',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung', 'tieng-viet', 'tieng-anh'],
  mode: 'print',
  keywords: ['ô chữ', 'tìm từ', 'crossword', 'word search'],
  phase: 1,
  access: 'guest',
  isNew: true,
  guide: [
    'Chọn loại: tìm từ ẩn hoặc ô chữ có gợi ý.',
    'Nhập mỗi dòng một từ; với ô chữ viết thêm gợi ý sau dấu “|”, ví dụ “con mèo | Con vật kêu meo meo”.',
    'Chọn kích thước lưới và độ khó, giữ hoặc bỏ dấu tiếng Việt trong ô.',
    'Bấm “Đổi bộ khác” để xếp lại lưới, rồi “In ngay” hoặc “Tải PDF”. Trang đáp án in ở cuối.',
  ],
  faq: [
    {
      question: 'Vì sao có từ bị bỏ qua?',
      answer:
        'Từ dài hơn cạnh lưới, trùng nhau hoặc không còn chỗ thì không xếp được. Công cụ ghi rõ từ nào bị bỏ để bạn tăng kích thước lưới hoặc bớt từ.',
    },
    {
      question: 'Cụm từ có dấu cách thì xếp thế nào?',
      answer: 'Cụm từ được viết liền trong lưới, mỗi ô một chữ cái. Dấu cách, gạch nối và số được bỏ đi.',
    },
    {
      question: 'Ô chữ không ghép được hết các từ?',
      answer:
        'Mỗi từ trong ô chữ phải có ít nhất một chữ cái chung với từ khác để giao nhau. Thêm từ hoặc bấm “Đổi bộ khác” để thử cách ghép khác.',
    },
  ],
};

export default meta;
