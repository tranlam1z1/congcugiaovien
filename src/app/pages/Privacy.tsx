import { ACCOUNTS } from '@/core/access';
import { useContent } from '@/core/content';
import { Markdown } from '@/core/Markdown';

export function Privacy() {
  const { privacy } = useContent().pages;
  if (privacy) {
    return (
      <div className="flex max-w-3xl flex-col gap-4">
        <h1 className="heading-1">Quyền riêng tư</h1>
        <Markdown text={privacy} />
      </div>
    );
  }
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <h1 className="heading-1">Quyền riêng tư</h1>
      <ul className="list-disc pl-6">
        <li>Công cụ chạy ngay trên trình duyệt của bạn.</li>
        <li>Tên học sinh, nội dung bạn nhập vào công cụ và file bạn chọn không được gửi lên máy chủ.</li>
        <li>
          Khi bạn bấm “Gửi góp ý”, tiêu đề, nội dung và email (nếu bạn điền) được lưu trên máy chủ.
        </li>
        <li>
          Tùy chọn, công cụ đã ghim và dùng gần đây lưu trong bộ nhớ của trình duyệt trên máy này.
        </li>
        {ACCOUNTS ? (
          <>
            <li>
              Nếu bạn đăng nhập, máy chủ lưu email, tên, gói, đơn hàng và số lượt in mỗi ngày. Cookie
              chỉ dùng để giữ đăng nhập.
            </li>
            <li>Nếu bạn tạo tài khoản bằng mật khẩu, máy chủ lưu thêm tên đăng nhập, số điện thoại và mã băm của mật khẩu.</li>
            <li>Mã đăng nhập, biên nhận và nhắc gia hạn được gửi qua dịch vụ email Resend.</li>
            <li>Khi bạn bấm “Lưu mẫu”, nội dung và tùy chọn của công cụ đó được lưu vào tài khoản. Không nhập tên học sinh vào nội dung lưu.</li>
            <li>Nếu bạn dùng thử Pro, mã băm email được giữ lại cả khi xoá tài khoản để mỗi email chỉ thử một lần.</li>
            <li>Nếu bạn dùng gói Trường, người quản lý trường xem được email và số lượt in của bạn.</li>
            <li>Trang đếm ẩn danh lượt mở, in và tải PDF theo công cụ và ngày.</li>
            <li>Trang đếm ẩn danh từ khóa tìm không ra kết quả và lỗi chạy trang theo ngày.</li>
            <li>Form góp ý có thể dùng Cloudflare Turnstile để chặn gửi tự động.</li>
          </>
        ) : (
          <li>Trang không dùng cookie quảng cáo và hiện chưa gắn công cụ phân tích truy cập.</li>
        )}
      </ul>
      <p>
        Nếu dùng máy chung, bạn xoá dữ liệu trang web trong phần cài đặt của trình duyệt sau khi
        làm xong.
      </p>
    </div>
  );
}
