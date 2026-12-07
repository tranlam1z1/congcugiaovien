import { Table2 } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'ma-tran-de-kiem-tra',
  name: 'Ma trận đề kiểm tra',
  description: 'Phân bố câu theo mức độ, tự tính điểm và tỉ lệ.',
  icon: Table2,
  group: 'de-kiem-tra',
  grades: ['thcs-thpt'],
  subjects: ['chung'],
  mode: 'print',
  keywords: ['nhận biết', 'thông hiểu', 'vận dụng', 'đề kiểm tra'],
  phase: 2,
  access: 'pro',
  guide: [
    'Nhập môn, lớp, thời gian và điểm mỗi câu theo mức độ.',
    'Thêm các chủ đề, yêu cầu cần đạt và số câu Nhận biết, Thông hiểu, Vận dụng.',
    'Chỉnh đến khi tổng điểm bằng 10.',
    'In, tải PDF hoặc xuất Word (A4 ngang).',
  ],
  faq: [
    {
      question: 'Tỉ lệ phần trăm tính theo gì?',
      answer: 'Theo số điểm của từng mức trên tổng điểm.',
    },
    {
      question: 'Nhập điểm lẻ thế nào?',
      answer: 'Viết dạng 0,25 hoặc 0.25.',
    },
  ],
};

export default meta;
