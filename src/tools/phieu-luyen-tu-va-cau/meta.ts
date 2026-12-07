import { TextCursorInput } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'phieu-luyen-tu-va-cau',
  name: 'Luyện từ và câu',
  description: 'Từ loại, dấu câu, mẫu câu, từ đồng nghĩa và trái nghĩa.',
  icon: TextCursorInput,
  group: 'phieu-bai-tap',
  grades: [2, 3, 4, 5],
  subjects: ['tieng-viet'],
  mode: 'print',
  keywords: ['từ chỉ sự vật', 'dấu câu', 'đồng nghĩa', 'trái nghĩa', 'ai là gì'],
  phase: 3,
  access: 'pro',
  guide: [
    'Chọn các dạng bài và độ dài mỗi bài.',
    'Chọn chủ đề từ, hoặc chọn “Tự nhập” để dùng từ của lớp.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Ngữ liệu lấy từ đâu?',
      answer: 'Các từ và câu do công cụ tự soạn, không chép từ sách giáo khoa.',
    },
  ],
};

export default meta;
