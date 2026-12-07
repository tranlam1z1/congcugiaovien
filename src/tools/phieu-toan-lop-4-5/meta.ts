import { Sigma } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'phieu-toan-lop-4-5',
  name: 'Phiếu toán lớp 4–5',
  description: 'Phân số, số thập phân, tìm x, đổi đơn vị đo.',
  icon: Sigma,
  group: 'phieu-bai-tap',
  grades: [4, 5],
  subjects: ['toan'],
  mode: 'print',
  keywords: ['phân số', 'số thập phân', 'tìm x', 'tính nhanh', 'đơn vị đo'],
  phase: 2,
  access: 'pro',
  guide: [
    'Chọn lớp, đánh dấu các dạng bài và số câu mỗi dạng.',
    'Chọn font, cỡ chữ, tiêu đề; dán danh sách tên nếu muốn mỗi em một phiếu.',
    'Bấm “Đổi bộ khác” để lấy bộ mới. Ghi lại mã đề nếu cần in lại đúng bộ đó.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Đáp án phân số và số thập phân viết thế nào?',
      answer: 'Phân số được rút gọn tối giản; số thập phân dùng dấu phẩy theo cách viết ở Việt Nam.',
    },
    {
      question: 'Phép chia có dư không?',
      answer: 'Không. Phép chia số tự nhiên và số thập phân trong phiếu đều chia hết.',
    },
  ],
};

export default meta;
