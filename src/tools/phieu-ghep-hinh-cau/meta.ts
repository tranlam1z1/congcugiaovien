import { Puzzle } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'phieu-ghep-hinh-cau',
  name: 'Ghép hình thành câu',
  description: 'Cắt câu thành thẻ từ để học sinh ghép lại.',
  icon: Puzzle,
  group: 'phieu-bai-tap',
  grades: [1, 2, 3],
  subjects: ['tieng-viet'],
  mode: 'print',
  keywords: ['ghép câu', 'cắt dán', 'thẻ từ'],
  phase: 3,
  access: 'pro',
  guide: [
    'Nhập mỗi dòng một câu; ngăn bằng dấu / nếu muốn cắt theo cụm từ.',
    'Chọn cỡ thẻ, in ra rồi cắt theo đường nét đứt.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Câu có nhiều cách ghép đúng thì sao?',
      answer: 'Trang đáp án ghi câu thầy cô đã nhập; cách ghép khác đúng nghĩa vẫn có thể chấp nhận.',
    },
  ],
};

export default meta;
