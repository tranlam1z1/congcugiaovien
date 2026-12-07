import { Calendar } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'lich-nam-hoc',
  name: 'Lịch năm học',
  description: 'Lịch cả năm đánh số tuần học, ngày lễ và nghỉ Tết.',
  icon: Calendar,
  group: 'quan-ly-lop',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung'],
  mode: 'print',
  keywords: ['tuần học', 'ngày nghỉ', 'khai giảng', 'kế hoạch năm'],
  phase: 3,
  access: 'pro',
  guide: [
    'Chọn năm học, ngày khai giảng và số ngày nghỉ Tết.',
    'Thêm sự kiện riêng theo dạng ngày/tháng | tên.',
  ],
  faq: [
    {
      question: 'Lịch nghỉ có đúng với địa phương không?',
      answer: 'Lịch nghỉ Tết và khai giảng do từng nơi quyết định, thầy cô chỉnh lại cho khớp. Ngày nghỉ bù chưa được tính.',
    },
  ],
};

export default meta;
