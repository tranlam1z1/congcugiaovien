import { CircleDot } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'phieu-tra-loi-trac-nghiem',
  name: 'Phiếu trả lời trắc nghiệm',
  description: 'Phiếu tô ô tròn có mã đề, số báo danh.',
  icon: CircleDot,
  group: 'de-kiem-tra',
  grades: ['thcs-thpt'],
  subjects: ['chung'],
  mode: 'print',
  keywords: ['phiếu tô', 'đáp án', 'số báo danh', 'đúng sai', 'thi'],
  phase: 2,
  access: 'free',
  guide: [
    'Chọn số câu và số phương án; thêm phần đúng sai, trả lời ngắn nếu cần.',
    'Chọn 1, 2 hoặc 4 phiếu mỗi tờ.',
    'Dán danh sách tên nếu muốn in sẵn họ tên.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Phiếu có chấm tự động được không?',
      answer: 'Công cụ chỉ tạo phiếu để in, không chấm bài và không khớp với máy chấm của hãng nào.',
    },
    {
      question: 'Vì sao ô tô bị nhỏ?',
      answer: 'Càng nhiều câu và nhiều phiếu mỗi tờ thì phiếu càng được thu nhỏ cho vừa giấy.',
    },
  ],
};

export default meta;
