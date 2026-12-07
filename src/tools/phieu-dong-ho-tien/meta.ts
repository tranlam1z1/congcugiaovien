import { Clock } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'phieu-dong-ho-tien',
  name: 'Đồng hồ và tiền Việt Nam',
  description: 'Xem giờ, vẽ kim đồng hồ, tính tiền và tiền thừa.',
  icon: Clock,
  group: 'phieu-bai-tap',
  grades: [1, 2, 3],
  subjects: ['toan'],
  mode: 'print',
  keywords: ['xem đồng hồ', 'giờ phút', 'tiền thừa', 'mệnh giá'],
  phase: 2,
  access: 'free',
  guide: [
    'Chọn chủ đề Đồng hồ hoặc Tiền Việt Nam.',
    'Chọn mức độ, kiểu bài hoặc các mệnh giá.',
    'Bấm “Đổi bộ khác” để lấy bộ mới. Ghi lại mã đề nếu cần in lại đúng bộ đó.',
    'Bấm “In ngay” (khổ A4, tỉ lệ 100%) hoặc “Tải PDF”.',
  ],
  faq: [
    {
      question: 'Hình tiền có giống tiền thật không?',
      answer: 'Không. Công cụ chỉ vẽ khung ghi mệnh giá, cố ý không mô phỏng tiền thật.',
    },
    {
      question: 'Có bài cho học sinh tự vẽ kim không?',
      answer: 'Có. Chọn kiểu “Vẽ kim” hoặc “Trộn cả hai”.',
    },
  ],
};

export default meta;
