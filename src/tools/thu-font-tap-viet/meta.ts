import { CaseSensitive } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'thu-font-tap-viet',
  name: 'Thử font tập viết XTT',
  description: 'Gõ chữ và so sánh 9 font XTT KCM trên dòng ô li chuẩn.',
  icon: CaseSensitive,
  group: 'giay-tap-viet',
  grades: [1, 2, 3, 4, 5],
  subjects: ['tieng-viet'],
  mode: 'screen',
  keywords: ['font tập viết', 'XTT KCM', 'chữ mẫu', 'ô li', 'nét chấm', 'thanh đậm', 'so sánh font'],
  isNew: true,
  phase: 4,
  access: 'guest',
  guide: [
    'Gõ chữ cần thử vào ô “Chữ để thử”.',
    'Chọn font và kéo thanh trượt để đổi cỡ ô li.',
    'Xem lưới so sánh 9 font bên dưới; bấm vào một ô để chọn font đó.',
    'Muốn in phiếu, mở công cụ “Phiếu luyện viết chữ đẹp”.',
  ],
  faq: [
    {
      question: 'C, G, KH là gì?',
      answer:
        'Là ba kiểu dáng chữ trong cùng một nhóm font: kiểu C đứng và gọn hơn, kiểu G và KH nghiêng hơn.',
    },
    {
      question: 'Lựa chọn có được lưu lại không?',
      answer: 'Có, lưu ngay trên máy của bạn, không gửi lên mạng.',
    },
  ],
};

export default meta;
