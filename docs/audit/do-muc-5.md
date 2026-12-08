# Đo PRD mục 5 (2026-12-08)

Đo trên bản build, chạy `vite preview` trên máy phát triển. Mỗi trang đo một lần nên điểm có thể lệch vài đơn vị giữa các lần.

## Hiệu năng (Lighthouse, giả lập điện thoại)

Yêu cầu: Performance từ 90; trang chủ tải dưới 2 giây trên 4G.

- Đo 72 trang, **14 trang dưới 90**. Chưa sửa, chưa tìm nguyên nhân.
- Trang chủ: 84 điểm, LCP 0,9 giây (đạt 2 giây), TBT 651 ms.

| Trang | Điểm | LCP (ms) | TBT (ms) | CLS | KB |
| --- | --- | --- | --- | --- | --- |
| /luyen-viet-chu-dep | 65 | 6163 | 254 | 0,17 | 936 |
| /tap-viet-chu | 68 | 771 | 684 | 0,30 | 777 |
| /the-chu-the-tu | 68 | 6021 | 102 | 0,20 | 940 |
| /phieu-tieng-viet | 78 | 4072 | 139 | 0,18 | 555 |
| / | 84 | 911 | 651 | 0,03 | 324 |
| /tap-viet-tieng-anh | 84 | 767 | 624 | 0,03 | 663 |
| /them-watermark-pdf | 85 | 770 | 585 | 0 | 812 |
| /thu-font-tap-viet | 86 | 764 | 554 | 0 | 2618 |
| /gioi-thieu | 87 | 760 | 49 | 0,25 | 292 |
| /phieu-bai-tap-cuoi-tuan-lop-1-2 | 87 | 766 | 214 | 0,21 | 345 |
| /phieu-ghep-hinh-cau | 87 | 762 | 244 | 0,19 | 331 |
| /o-chu-tim-tu | 88 | 765 | 203 | 0,19 | 333 |
| /o-chu-tu-khoa-hang-doc | 89 | 774 | 150 | 0,20 | 319 |
| /phieu-bai-tap-cuoi-tuan-lop-3-4 | 89 | 768 | 109 | 0,22 | 345 |

Nhiều trang, kể cả trang đạt, có CLS khoảng 0,2 (ngưỡng tốt là 0,1).

## Trợ năng (axe-core, WCAG 2.1 A và AA)

73 trang ở 1280 px và 375 px, trạng thái mặc định: không lỗi script, không tràn ngang.

axe báo `label-content-name-mismatch` ở `/so-do-cho-ngoi` và `/tro-choi-on-tap`. Tên nút vẫn chứa chữ hiển thị nên coi là báo nhầm, không sửa.

Chưa kiểm bằng tay: điều hướng bàn phím, viền focus, trình đọc màn hình, hộp thoại và trạng thái sau thao tác.

## Chưa đo

- In lệch dưới 0,5 mm: cần in thử bằng máy in thật (Chrome/Edge, tỉ lệ 100%).
- Safari, Firefox, màn hình tivi 1920 px.
