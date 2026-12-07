import { Timer } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'cong-cu-tren-lop',
  name: 'Công cụ trên lớp',
  description: 'Vòng quay gọi tên, đếm ngược, đo tiếng ồn, bốc thăm.',
  icon: Timer,
  group: 'quan-ly-lop',
  grades: [1, 2, 3, 4, 5, 'thcs-thpt'],
  subjects: ['chung'],
  mode: 'present',
  keywords: ['vòng quay', 'gọi tên', 'đồng hồ đếm ngược', 'tiếng ồn', 'bốc thăm', 'ngẫu nhiên'],
  phase: 1,
  access: 'guest',
  isNew: true,
  guide: [
    'Gọi tên: dán danh sách lớp (dùng chung với công cụ Chia nhóm), bấm “Quay gọi tên”. Mỗi em được gọi một lần cho tới khi bấm “Gọi lại từ đầu”.',
    'Đếm ngược: chọn số phút, bấm “Bắt đầu”. Hết giờ có chuông, tắt được ở mục “Đếm ngược”.',
    'Tiếng ồn: bấm “Bắt đầu đo” và cho phép micro. Đèn xanh, vàng, đỏ theo độ ồn của lớp.',
    'Bốc thăm: nhập mỗi dòng một thăm hoặc điền nhanh dãy số, bấm “Bốc một thăm”.',
    'Bấm “Toàn màn hình” để chiếu lên tivi; phím Space hoặc bút trình chiếu để gọi tên, bốc thăm, bắt đầu và tạm dừng đồng hồ.',
  ],
  faq: [
    {
      question: 'Đo tiếng ồn có ghi âm lớp học không?',
      answer:
        'Không. Công cụ chỉ đo độ to ngay trên máy, không lưu và không gửi âm thanh đi đâu. Bấm “Dừng đo” là micro tắt.',
    },
    {
      question: 'Tải lại trang có mất danh sách đã gọi không?',
      answer: 'Không. Danh sách đã gọi và đã bốc được nhớ trên máy này cho tới khi bấm “Gọi lại từ đầu”.',
    },
    {
      question: 'Đồng hồ có chạy đúng khi chuyển sang cửa sổ khác?',
      answer: 'Có. Đồng hồ tính theo giờ của máy nên vẫn đúng khi bạn mở trình chiếu bài giảng ở cửa sổ khác.',
    },
  ],
};

export default meta;
