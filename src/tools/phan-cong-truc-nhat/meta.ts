import { BrushCleaning } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'phan-cong-truc-nhat',
  name: 'Phân công trực nhật',
  description: 'Lịch trực xoay vòng theo tổ, in dán tường.',
  icon: BrushCleaning,
  group: 'quan-ly-lop',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung'],
  mode: 'print',
  keywords: ['trực lớp', 'vệ sinh', 'phân công'],
  phase: 3,
  access: 'pro',
  guide: [
    'Nhập tổ và công việc.',
    'Chọn xoay vòng theo tuần hoặc ngày, nhập ngày bắt đầu.',
  ],
  faq: [
    {
      question: 'Ngày nghỉ lễ có được bỏ qua không?',
      answer: 'Chưa. Công cụ chỉ bỏ thứ Bảy, Chủ nhật khi xếp theo ngày.',
    },
  ],
};

export default meta;
