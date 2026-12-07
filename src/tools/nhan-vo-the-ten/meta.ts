import { Tag } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'nhan-vo-the-ten',
  name: 'Nhãn vở và thẻ tên',
  description: 'Nhãn vở, thẻ tên để bàn in theo danh sách lớp.',
  icon: Tag,
  group: 'the-bang',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung'],
  mode: 'print',
  keywords: ['nhãn tên', 'bảng tên'],
  phase: 2,
  access: 'pro',
  guide: [
    'Chọn nhãn vở hoặc thẻ tên để bàn.',
    'Nhập trường, lớp, môn và dán danh sách tên.',
    'Chọn khung và màu.',
    'In rồi cắt; thẻ để bàn gấp theo nét đứt.',
  ],
  faq: [
    {
      question: 'Không có danh sách thì sao?',
      answer: 'Nhãn để trống dòng họ tên cho học sinh tự viết.',
    },
    {
      question: 'Dữ liệu tôi nhập có gửi lên mạng không?',
      answer: 'Không. Mọi thứ được xử lý và lưu ngay trên máy của bạn.',
    },
  ],
};

export default meta;
