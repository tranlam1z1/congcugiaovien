# Phiếu luyện viết: tiến độ

Công cụ nằm ở `/tap-viet-chu` (`src/tools/tap-viet-chu/`), không phải module riêng `/tools/handwriting`.

## Quyết định so với kế hoạch
- Web chạy hoàn toàn trên trình duyệt: không có database, API, đăng nhập hay admin. Phiếu lưu trong `localStorage`.
- Dùng lại `ToolLayout`, xuất PDF, in và bút kẻ của `giay-o-ly`. Không thêm thư viện.
- Chữ được đổi thành đường SVG bằng fontkit, nên xem trước, bản in và PDF vẽ cùng một đường.

## Font
| Font | Giấy phép | Dùng |
| --- | --- | --- |
| Playwrite VN | SIL OFL 1.1 | Chữ viết |
| Andika | SIL OFL 1.1 | Chữ in |

- HP001: chưa dùng, chờ văn bản cho phép nhúng web.
- Chưa đối chiếu Quyết định 31/2002/QĐ-BGD&ĐT.
- Các nguồn tham khảo trong mục 3 của kế hoạch (Rèn Chữ, Dòng Tập...) chưa được truy cập.

## Đã có
Mẫu có sẵn và nội dung tự nhập; tô mờ, nét đứt, viền rỗng, chữ đậm; đầy dòng, đầu dòng, mờ dần;
dòng trống; chữ nghiêng; ô ly 4/5, dòng kẻ, giấy trắng, lề đỏ, cỡ ô, màu kẻ; A4/A5 dọc ngang;
đầu phiếu, số trang; PDF, in; lưu, mở, ghi đè, xoá phiếu.

## Chưa làm
DOCX, PNG, JPG, SVG; tải font riêng; thứ tự nét; chấm bi; nét thanh đậm; nhiều khối;
đổi tên, tìm kiếm, phân loại, thumbnail; undo/redo; zoom riêng; khổ A3, Letter, tùy chỉnh;
admin; kiểm thử Firefox.

## Giới hạn đã biết
- Mỗi dòng chữ chiếm 12 ô (cỡ 2 ô) để chữ hoa có dấu không chạm nét khuyết dòng trên, thưa hơn vở thật.
- Tối đa 30 trang, 100 mẫu.
- Chưa đo thước trên bản in giấy.
