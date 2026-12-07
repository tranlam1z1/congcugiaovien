import { Trophy } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'bang-thi-dua',
  name: 'Bảng thi đua',
  description: 'Cộng trừ sao theo tổ hoặc cá nhân, in dán tường.',
  icon: Trophy,
  group: 'the-bang',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung'],
  mode: 'both',
  keywords: ['sao', 'xếp hạng', 'thi đua', 'khen thưởng'],
  phase: 2,
  access: 'pro',
  guide: [
    'Nhập tên tổ, nhóm hoặc lấy từ danh sách lớp.',
    'Đặt tên các cột tuần hoặc tiêu chí rồi in dán tường.',
    'Bấm “Toàn màn hình” để cộng trừ sao và xem xếp hạng.',
  ],
  faq: [
    {
      question: 'Số sao có mất khi tắt máy không?',
      answer: 'Không. Số sao lưu trong trình duyệt của máy này cho tới khi bạn xoá.',
    },
    {
      question: 'Dữ liệu tôi nhập có gửi lên mạng không?',
      answer: 'Không. Mọi thứ được xử lý và lưu ngay trên máy của bạn.',
    },
  ],
};

export default meta;
