import { Images } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'the-tu-vung-hinh',
  name: 'Thẻ từ vựng có hình',
  description: 'Thẻ hình và chữ in hai mặt từ hình của bạn.',
  icon: Images,
  group: 'the-bang',
  grades: [1, 2, 3, 4, 5],
  subjects: ['chung', 'tieng-viet', 'tieng-anh'],
  mode: 'print',
  keywords: ['flashcard', 'thẻ hình', 'clipart'],
  phase: 3,
  access: 'pro',
  guide: [
    'Nhập từ; chọn từ trong danh sách có sẵn hình hoặc tải ảnh lên.',
    'In hai mặt, lật theo cạnh dài.',
  ],
  faq: [
    {
      question: 'Ảnh tải lên có được lưu không?',
      answer: 'Không. Ảnh chỉ dùng trong lúc trang đang mở.',
    },
  ],
};

export default meta;
