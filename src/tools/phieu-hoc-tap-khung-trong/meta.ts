import { LayoutTemplate } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'phieu-hoc-tap-khung-trong',
  name: 'Phiếu học tập khung trống',
  description: 'Sơ đồ tư duy, Venn, KWL, 5W1H, phiếu đọc sách.',
  icon: LayoutTemplate,
  group: 'phieu-bai-tap',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung'],
  mode: 'print',
  keywords: ['sơ đồ tư duy', 'mindmap', 'venn', 'kwl', 'đọc sách', 'bảng so sánh'],
  phase: 2,
  access: 'pro',
  guide: [
    'Chọn một trong bảy mẫu khung.',
    'Sửa tiêu đề từng ô, mỗi dòng một ô.',
    'Nhập tiêu đề phiếu và số bản cần in.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Tiêu đề dài thì sao?',
      answer: 'Chữ tự xuống dòng và thu nhỏ cho nằm gọn trong ô.',
    },
    {
      question: 'Bảng so sánh thêm cột thế nào?',
      answer: 'Ở dòng đầu, viết tên các cột cách nhau dấu gạch đứng |, tối đa 5 cột.',
    },
  ],
};

export default meta;
