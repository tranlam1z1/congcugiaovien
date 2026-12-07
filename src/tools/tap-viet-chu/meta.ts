import { PenLine } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'tap-viet-chu',
  name: 'Tạo bài tập viết chữ',
  description: 'Chữ mẫu tô mờ trên giấy ô ly theo nội dung bạn nhập.',
  icon: PenLine,
  group: 'giay-tap-viet',
  grades: [1, 2, 3],
  subjects: ['tieng-viet'],
  mode: 'print',
  keywords: ['tập viết', 'chữ hoa', 'chữ thường', 'ô ly', 'luyện chữ', 'chữ số'],
  phase: 1,
  access: 'guest',
  guide: [
    'Gõ nội dung, mỗi dòng một mẫu, hoặc bấm một mẫu có sẵn.',
    'Chọn kiểu chữ, kiểu nét, cách lặp và số dòng trống cho học sinh.',
    'Chọn ô ly hoặc dòng kẻ, cỡ ô, khổ giấy; đặt tên rồi “Lưu phiếu” nếu muốn dùng lại.',
    'Bấm “In ngay” hoặc “Tải PDF”. Khi in chọn tỉ lệ 100% và tắt “Vừa với trang”.',
  ],
  faq: [
    {
      question: 'Chữ mẫu có đúng mẫu chữ của Bộ Giáo dục không?',
      answer:
        'Công cụ dùng font Playwrite VN, chưa được đối chiếu với mẫu chữ trong Quyết định 31/2002/QĐ-BGD&ĐT. Thầy cô nên xem thử trước khi in cho cả lớp.',
    },
    {
      question: 'Phiếu đã lưu nằm ở đâu?',
      answer: 'Trong trình duyệt trên máy này. Xoá dữ liệu trình duyệt thì phiếu đã lưu cũng mất.',
    },
  ],
};

export default meta;
