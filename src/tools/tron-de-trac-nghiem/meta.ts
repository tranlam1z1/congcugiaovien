import { Shuffle } from 'lucide-react';
import type { ToolMeta } from '@/core/types';

const meta: ToolMeta = {
  slug: 'tron-de-trac-nghiem',
  name: 'Trộn đề trắc nghiệm',
  description: 'Đảo câu, đảo đáp án thành nhiều mã đề, kèm bảng đáp án.',
  icon: Shuffle,
  group: 'de-kiem-tra',
  grades: ['thcs-thpt'],
  subjects: ['chung'],
  mode: 'print',
  keywords: ['mã đề', 'đảo đề', 'đề thi', 'đáp án'],
  phase: 2,
  access: 'pro',
  guide: [
    'Dán đề: “Câu 1.”, mỗi phương án A. B. C. D. một dòng, đánh * trước đáp án đúng.',
    'Xem số câu đọc được và sửa các câu được cảnh báo.',
    'Chọn số mã đề, mã đầu tiên và cách đảo.',
    'In, tải PDF hoặc xuất Word; bảng đáp án mọi mã nằm ở cuối.',
  ],
  faq: [
    {
      question: 'Phương án “Cả A và B” có bị đảo không?',
      answer: 'Phương án bắt đầu bằng “Cả”, “Tất cả”, “Không có đáp án” luôn đứng cuối. Hãy kiểm tra lại nếu nội dung nhắc tới chữ cái của phương án khác.',
    },
    {
      question: 'Nhập được file .docx không?',
      answer: 'Được, bấm “Nhập file Word”. Nội dung trong ô được thay bằng nội dung file; đáp án đúng cần có dấu * phía trước. Công thức và hình ảnh không đọc được.',
    },
    {
      question: 'Dữ liệu tôi nhập có gửi lên mạng không?',
      answer: 'Không. Mọi thứ được xử lý và lưu ngay trên máy của bạn.',
    },
  ],
};

export default meta;
