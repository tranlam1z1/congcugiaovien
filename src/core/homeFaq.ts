import { ACCOUNTS } from './access';
/** Hỏi đáp trên trang chủ; seo.ts dùng lại cho dữ liệu có cấu trúc FAQPage. */
export const HOME_FAQ = [
  {
    question: 'Thầy cô có cần cài phần mềm vào máy không?',
    answer:
      'Không. Công cụ chạy ngay trên trình duyệt Chrome, Edge, Safari hoặc Firefox bản mới, trên máy tính, máy tính bảng và điện thoại.',
  },
  {
    question: 'Danh sách học sinh, điểm số và nhận xét được lưu ở đâu?',
    answer:
      'Chỉ lưu trên trình duyệt của máy thầy cô đang dùng, không gửi lên máy chủ. Trên máy dùng chung ở trường, thầy cô nhớ xoá dữ liệu sau khi in xong.',
  },
  {
    question: 'Làm sao in giấy ô ly và phiếu tập viết đúng kích thước?',
    answer:
      'Trong hộp thoại in, chọn khổ A4, tỉ lệ 100% (Actual size) và tắt “Vừa với trang” (Fit to page).',
  },
  {
    question: 'Khi nào có gói trả phí?',
    answer:
      ACCOUNTS
        ? 'Gói Pro mua được ở mục Tài khoản. Giá xem trong bảng giá.'
        : 'Tài khoản và thanh toán chưa mở. Giá trong bảng là giá dự kiến và có thể thay đổi trước khi bán.',
  },
];
