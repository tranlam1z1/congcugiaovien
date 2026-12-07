import { NotebookPen } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'luyen-viet-chu-dep',
  name: 'Phiếu luyện viết chữ đẹp',
  description: 'Dòng mẫu, dòng tô nét chấm và dòng trống trên ô li chuẩn, font XTT KCM.',
  icon: NotebookPen,
  group: 'giay-tap-viet',
  grades: [1, 2, 3, 4, 5],
  subjects: ['tieng-viet'],
  mode: 'print',
  keywords: ['luyện viết chữ đẹp', 'vở ô li', 'chữ mẫu', 'tô chữ', 'nét chấm', 'thanh đậm', 'XTT'],
  isNew: true,
  phase: 4,
  access: 'guest',
  guide: [
    'Nhập chữ cần luyện, mỗi dòng là một dòng mẫu, hoặc bấm một mẫu có sẵn.',
    'Chọn cấp độ: cơ bản dùng chữ nét đều, nâng cao dùng chữ nét thanh đậm. Chọn kiểu C, G hoặc KH.',
    'Chọn số dòng tô (chữ nét chấm cùng kiểu) và số dòng trống sau mỗi dòng mẫu.',
    'Chọn cạnh ô li 2 mm (vở chuẩn) hoặc 2,5 mm, rồi đặt tiêu đề phiếu.',
    'Bấm “In ngay” hoặc “Tải PDF”. Khi in, chọn khổ A4, tỉ lệ 100% (Mặc định) và tắt “Vừa với trang”.',
  ],
  faq: [
    {
      question: 'Vì sao chân chữ luôn nằm đúng dòng kẻ đậm?',
      answer:
        'Mọi kích thước tính theo cạnh một ô li u: cỡ chữ 10,24u, mỗi dòng cao 12u (3 ô lớn). Chữ thường cao 2 ô li, b h k l và chữ hoa cao 5 ô li, đuôi g y xuống 3 ô li.',
    },
    {
      question: 'In ra ô li không đúng 2 mm thì làm sao?',
      answer:
        'Trong hộp thoại in, chọn khổ A4, tỉ lệ 100% (hoặc “Mặc định”, “Kích thước thực”) và tắt “Vừa với trang”. Đo bằng thước: 1 ô lớn phải đúng 8 mm.',
    },
    {
      question: 'Font chữ của ai?',
      answer:
        'Bộ font XTT KCM của tác giả Xa Trục Thảo (Thủy Nguyễn). Font chỉ dùng cho mục đích không thương mại.',
    },
  ],
};

export default meta;
