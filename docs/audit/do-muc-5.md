# Đo PRD mục 5 (2026-12-08)

Đo trên bản build, chạy `vite preview` trên máy phát triển. Mỗi trang đo một lần nên điểm có thể lệch vài đơn vị giữa các lần.

## Hiệu năng (Lighthouse, giả lập điện thoại)

Yêu cầu: Performance từ 90; trang chủ tải dưới 2 giây trên 4G.

- Lần đo đầu: 14 trang dưới 90, nhiều trang CLS khoảng 0,2.
- Sau khi sửa: **5/72 trang dưới 90**, không trang nào CLS quá 0,1.
- Trang chủ: LCP 0,9 giây (đạt 2 giây). Điểm bốn lần đo sau khi sửa: 87, 87, 93, 81.

Đã sửa:

- Khung xem trước cao cố định, giữ sẵn chỗ cho hàng lật trang và hàng nút trên điện thoại.
- HTML dựng sẵn tải sớm (preload) font giao diện và font phiếu mặc định.
- Trang watermark không còn tải pdf-lib và fontkit khi mở.
- Trang chủ hoãn dàn các khối dưới danh sách công cụ.

Còn dưới 90, đều do thời gian chặn (TBT):

| Trang | Điểm | TBT (ms) |
| --- | --- | --- |
| / | 81 | 829 |
| /tap-viet-chu | 84 | 631 |
| /tap-viet-tieng-anh | 87 | 533 |
| /phieu-dong-ho-tien | 89 | 452 |
| /thu-font-tap-viet | 89 | 441 |

TBT dao động mạnh giữa các lần đo. Hai trang tập viết dựng nét chữ bằng fontkit trên luồng chính; chuyển việc đó sang Web Worker là hướng giảm tiếp, chưa thử.

## Trợ năng (axe-core, WCAG 2.1 A và AA)

73 trang ở 1280 px và 375 px, trạng thái mặc định: không lỗi script, không tràn ngang.

axe báo `label-content-name-mismatch` ở `/so-do-cho-ngoi` và `/tro-choi-on-tap`. Tên nút vẫn chứa chữ hiển thị nên coi là báo nhầm, không sửa.

Chưa kiểm bằng tay: điều hướng bàn phím, viền focus, trình đọc màn hình, hộp thoại và trạng thái sau thao tác.

## Chưa đo

- In lệch dưới 0,5 mm: cần in thử bằng máy in thật (Chrome/Edge, tỉ lệ 100%).
- Safari thật trên máy Mac, iPhone (mới thử bằng WebKit của Playwright).

## Bổ sung 2026-12-22

- Mở 72 trang bằng Firefox và WebKit ở 1280 px, Chrome ở 1920 px: không lỗi script, không tràn ngang.
- Trang chủ mới từng tụt còn 56 điểm (LCP 6,2 giây) vì chữ banner bắt đầu từ trong suốt; đã sửa. Font viết tay của khung dùng thử chỉ tải sau khi trang tải xong.
