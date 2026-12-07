import { Award } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'giay-khen',
  name: 'Giấy khen',
  description: 'Mẫu giấy khen có viền, in hàng loạt theo danh sách tên.',
  icon: Award,
  group: 'the-bang',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung'],
  mode: 'print',
  keywords: ['khen thưởng', 'danh hiệu', 'chứng nhận'],
  phase: 2,
  access: 'pro',
  guide: [
    'Chọn mẫu viền, màu và khổ A4 hoặc A5.',
    'Dán danh sách dạng “Tên | thành tích | danh hiệu”.',
    'Nhập trường, ngày ký, người ký và logo.',
    'In ngang, tỉ lệ 100%.',
  ],
  faq: [
    {
      question: 'Có in lên phôi giấy cứng được không?',
      answer: 'Được, chọn đúng khổ giấy trong hộp thoại in.',
    },
    {
      question: 'Dữ liệu tôi nhập có gửi lên mạng không?',
      answer: 'Không. Mọi thứ được xử lý và lưu ngay trên máy của bạn.',
    },
  ],
};

export default meta;
