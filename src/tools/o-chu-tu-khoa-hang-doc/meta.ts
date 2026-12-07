import { KeyRound } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'o-chu-tu-khoa-hang-doc',
  name: 'Ô chữ từ khóa hàng dọc',
  description: 'Ô chữ có từ khóa dọc, in phiếu hoặc trình chiếu.',
  icon: KeyRound,
  group: 'tro-choi',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung', 'tieng-viet'],
  mode: 'both',
  keywords: ['ô chữ', 'từ khóa', 'khởi động'],
  phase: 2,
  access: 'pro',
  guide: [
    'Nhập từ khóa hàng dọc.',
    'Nhập mỗi hàng một dòng dạng “đáp án | câu hỏi”; hàng thứ n chứa chữ thứ n của từ khóa.',
    'In phiếu, hoặc bấm “Toàn màn hình” rồi bấm số hàng để mở đáp án.',
  ],
  faq: [
    {
      question: 'Vì sao báo hàng không có chữ?',
      answer: 'Chữ phải khớp cả dấu. Ví dụ chữ “A” khác chữ “À”.',
    },
    {
      question: 'Điều khiển khi trình chiếu?',
      answer: 'Phím Space, mũi tên phải hoặc bút trình chiếu: hiện câu hỏi kế tiếp rồi mở đáp án.',
    },
  ],
};

export default meta;
