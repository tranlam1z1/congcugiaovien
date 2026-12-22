# Kho Công Cụ Giáo Viên

Công cụ in A4 và trình chiếu cho giáo viên, chạy hoàn toàn trên trình duyệt. Đặc tả: [PRD.md](PRD.md).

## Lệnh

Cần Node.js 22 trở lên. Trên Windows PowerShell chặn script thì dùng `npm.cmd` thay `npm`.

| Lệnh | Việc làm |
| --- | --- |
| `npm install` | Cài thư viện |
| `npm run dev` | Chạy khi phát triển, http://localhost:5173 |
| `npm run build` | Kiểm kiểu, build, dựng sẵn HTML vào `dist/` |
| `npm run preview` | Xem bản build |
| `npm test` | Unit test |
| `npm run test:e2e` | Test trên Chrome đã cài (chạy `npm run build` trước) |

Đặt biến `SITE_URL=https://ten-mien` khi build để có `sitemap.xml` và thẻ canonical.

Trang thử khung in (chỉ có khi `npm run dev`): http://localhost:5173/_khung-thu

## Thêm một công cụ

Mỗi công cụ là một thư mục `src/tools/<slug>/`. Cả 62 công cụ đã có `meta.ts`; thêm `index.tsx`
là công cụ chạy được và nhãn "Sắp có" tự mất. Không phải sửa trang chủ, menu hay router.

```
src/tools/phieu-toan/
  meta.ts        # đã có: tên, nhóm, lớp, môn, từ khóa, giai đoạn, mức truy cập, hướng dẫn, FAQ
  index.tsx      # export default function Tool({ tool }) { return <ToolLayout tool={tool} ... /> }
  generator.ts   # logic sinh đề thuần, dùng createRng(seed), có unit test
```

[src/tools/phieu-toan/](src/tools/phieu-toan/) là công cụ mẫu chuẩn, công cụ in mới làm theo:

| File | Việc |
| --- | --- |
| `meta.ts` | Thông tin, hướng dẫn, FAQ |
| `generator.ts` + `generator.test.ts` | Logic sinh đề thuần theo seed, ép tùy chọn đã lưu về hợp lệ, test quy tắc trên hàng nghìn cấu hình |
| `layout.ts` + `layout.test.ts` | Chiều cao hàng cố định (mm), số cột tối đa, chia trang |
| `Pages.tsx`, `QuestionItem.tsx` | Trang bài tập và trang đáp án |
| `Options.tsx`, `index.tsx` | Nhóm tùy chọn và ghép vào `ToolLayout` |
| `e2e/phieu-toan.spec.ts` | Không tràn cột, tràn trang; PDF mọi font; in đúng số trang |

Phần dùng chung:

- `ToolLayout`: nhóm tùy chọn, "Đổi bộ khác" (`seed`), "Kèm đáp án", "Về mặc định", In, PDF, toàn màn hình.
- `useToolOptions(slug, DEFAULTS)`: nhớ tùy chọn. `COMMON_DEFAULTS`, `sheetNames()`, `HeaderFields`,
  `FontFields`, `SheetCountFields` cho tùy chọn chung (PRD 4.0).
- `A4Page`, `SheetHeader`, `AnswerKeyPage`, `paginate()`, `packByHeight()`: dựng trang. Nội dung tràn
  trang bị cắt, công cụ phải tự chia trang.

- `AnswerPages` cho trang đáp án dạng chữ, `AnswerGrids` cho đáp án dạng hình (4 phiếu/trang);
  `splitSyllable()` tách âm đầu và vần.
- `ToolLayout paper={...}` cho khổ khác A4, `editor={...}` cho phần sửa nội dung trên bản xem trước; `useClassStore()` và `ClassListPanel` cho danh sách
  lớp dùng chung (IndexedDB); `ImageField` cho logo; `usePresenting()` cho phím khi trình chiếu.

Công cụ tập viết dùng chung [src/core/handwriting/](src/core/handwriting/): dựng chữ nối nét từ font
(`cursive.ts`, `useHandwriting(enabled, fontId)`, danh sách font ở `handwritingFonts.ts`), ngắt dòng và giới hạn trang (`lines.ts`), màu và cỡ nét
(`style.ts`). Chữ in tiếng Anh trên giấy 4 dòng tự vẽ ở
[printFont.ts](src/tools/tap-viet-tieng-anh/printFont.ts).

Công cụ trình chiếu dùng chung [src/core/present/](src/core/present/): phím và bút trình chiếu,
đồng hồ đếm ngược, âm thanh, đọc to. Gói từ vựng và hình minh họa ở
[src/core/vocab/](src/core/vocab/); gói nhiều file thành zip bằng [zip.ts](src/core/zip.ts).

Công cụ không in (vd `tinh-diem-xep-loai`) đặt `mode: 'screen'` và tự dựng giao diện, không dùng
`ToolLayout`.

Phần dùng chung thêm từ giai đoạn 2:

- [BlockPages.tsx](src/core/print/BlockPages.tsx): ghép phiếu từ các khối cao cố định, tự sang trang.
- [wrap.ts](src/core/print/wrap.ts) và [FitLine.tsx](src/core/print/FitLine.tsx): ngắt dòng, co chữ cho
  vừa khung (PDF không cắt chữ tràn).
- [options.ts](src/core/options.ts): ép tùy chọn đã lưu về hợp lệ.
- [src/core/art/](src/core/art/): tranh tô màu tự vẽ, chia vùng.
- [docx.ts](src/core/export/docx.ts): xuất Word tối giản; [pdfRender.ts](src/core/pdfRender.ts): vẽ
  trang PDF.

Công cụ giai đoạn 2 chưa có unit test; [giai-doan-2.spec.ts](e2e/giai-doan-2.spec.ts) kiểm chung
tràn trang, tràn chữ, PDF và lỗi console.

[PrintDemo.tsx](src/app/dev/PrintDemo.tsx) thử thêm A4 ngang, SVG theo mm và toàn màn hình.

## In và PDF

Xem trước, bản in và PDF cùng đọc từ một DOM. "In ngay" dùng `window.print()`. "Tải PDF" vẽ lại
DOM bằng pdf-lib: chữ vector, nhúng font đang chọn.

Trong trang A4 chỉ dùng những thứ PDF vẽ được: chữ, màu nền, viền, `<img>`, SVG cơ bản.
Chưa hỗ trợ `::before`/`::after`, dấu đầu dòng, ô nhập, gradient, đổ bóng, CSS transform,
`<use>`, clip-path (xem đầu file [exportPdf.ts](src/core/export/exportPdf.ts)).

Font chọn được khai báo ở [fonts.ts](src/core/print/fonts.ts): thêm file TTF đầy đủ dấu và độ rộng
chữ số, xem trước và PDF tự dùng được. Ký tự font không có (ví dụ một số ký hiệu hình) sẽ mất
trong PDF: vẽ bằng viền hoặc SVG.

## Font XTT KCM và ô li

Chín font tập viết của tác giả Xa Trục Thảo (Thủy Nguyễn) nằm ở thư mục `font/` (chép đè đúng tên
file `XTTKCM-TDC.ttf` … `XTTKCM-TVTDKH.ttf` nếu có bản mới). Vite gắn mã băm vào tên file khi build và
bản offline tải sẵn. Font khai báo ở [fonts.ts](src/core/print/fonts.ts) (`size-adjust` 220%);
nhóm, kiểu và công thức ô li ở [xtt.ts](src/core/handwriting/xtt.ts).

- TD = nét chấm (dòng tô), TVND = nét đều (mẫu cơ bản), TVTD = nét thanh đậm (mẫu nâng cao); C, G, KH là
  ba kiểu dáng, hiện là “Kiểu C / G / KH”.
- 1 ô li = 200 đơn vị font (unitsPerEm 2048, ascent/descent 1400/−600). Gọi `u` là cạnh ô li: cỡ chữ
  `10,24u`, cao dòng `12u`, đệm trên `4u`, kẻ mảnh mỗi `u`, kẻ đậm và kẻ dọc mỗi `4u`. Chân chữ nằm
  ở `8u` trong dòng nên luôn trên dòng kẻ đậm. Cao dòng phải là bội của `4u`; đừng đổi các hệ số này.
- In: `u` = 2 mm (vở chuẩn) hoặc 2,5 mm. Bề rộng ký tự lấy sẵn từ font ở
  [xttWidths.ts](src/core/handwriting/xttWidths.ts) để ngắt dòng, chia trang trước khi vẽ.
- [DongOLi.tsx](src/core/handwriting/DongOLi.tsx) kẻ bằng gradient, chỉ dùng trên màn hình;
  [KhungOLi.tsx](src/core/handwriting/KhungOLi.tsx) kẻ bằng SVG cho trang A4 và PDF. Dòng chữ XTT bật nét
  nối `calt` (`font-variant-ligatures: contextual`), PDF cũng bật theo.
- `tap-viet-chu` dựng chữ mẫu XTT thành đường nét (chữ thường 400 đơn vị = 2 ô li); dòng tô nét chấm
  dùng font TD cùng kiểu. Giấy ô li 4/5: chân chữ và đầu dòng nằm trên đường kẻ đậm.
- Công cụ: `luyen-viet-chu-dep` (phiếu mẫu + tô + trống) và `thu-font-tap-viet` (so sánh 9 font).

TODO(license): font ghi “Copyright 2026 Xa Trục Thảo (Thủy Nguyễn)”, cấm thương mại. Chưa được đưa
lên bản production hay vào gói trả phí khi chưa có giấy phép của tác giả.

TODO(pdf-server): bản trả phí có thể dựng PDF trên server bằng Playwright
`page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true })`. Chưa cài.

## Dùng offline

`npm run build` sinh `dist/sw.js` ([sw.mjs](scripts/sw.mjs)) tải sẵn toàn bộ bản build sau lần mở
đầu. Chỉ chạy ở bản build, trên `localhost` hoặc HTTPS. Bản mới có hiệu lực sau khi đóng hết thẻ.

## Góp ý (Cloudflare Pages + D1)

Form Góp ý gửi về [functions/api/gop-y.js](functions/api/gop-y.js). Cài một lần:

1. `npx wrangler d1 create gop-y`
2. `npx wrangler d1 execute gop-y --remote --file schema.sql`
3. Trong dự án Pages: thêm binding D1 tên `DB` và secret `ADMIN_PASSWORD`, rồi deploy lại.

Đọc góp ý tại `/api/gop-y`, tên đăng nhập `admin`. Chạy `npm run dev` thì form báo chưa gửi được.

## Tài khoản, gói, thanh toán, quản trị

Mặc định tắt. API ở [server/api.js](server/api.js), chạy qua Pages Functions. Cài một lần:

1. Chạy lại `npx wrangler d1 execute gop-y --remote --file schema.sql` để thêm bảng.
2. Google Cloud Console: tạo OAuth client (Web), redirect URI `https://<tên-miền>/api/auth/callback`.
3. Secret trong dự án Pages: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAILS` (cách nhau
   dấu phẩy), `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`.
4. PayOS: đặt webhook `https://<tên-miền>/api/payos/webhook`.
5. Build với `VITE_ACCOUNTS=1` để có trang `/tai-khoan`, `/admin` và đếm lượt.
6. Thêm `VITE_ENFORCE_ACCESS=1` để chặn theo gói, chỉ khi xong pháp lý (PRD mục 7).

Ngoài Google, giáo viên đăng ký được bằng tên đăng nhập, mật khẩu, email, số điện thoại. Chạy lại lệnh ở
bước 1 **trước khi** deploy (thiếu bảng `passwords` thì mọi phiên đăng nhập đều lỗi). Email và số điện thoại
chưa được xác thực nên tài khoản kiểu này không có quyền quản trị, gói Trường, dùng thử Pro hay email biên nhận;
đăng nhập Google hoặc mã email cùng địa chỉ sẽ bỏ mật khẩu và phiên cũ.

Email (mã đăng nhập, biên nhận, nhắc gia hạn) gửi qua Resend: đặt secret `RESEND_API_KEY`, `EMAIL_FROM` (tên
miền đã xác thực ở Resend). Thiếu thì form mã qua email tự ẩn. Nhắc gia hạn cần thêm secret `CRON_SECRET` và một
dịch vụ hẹn giờ gọi mỗi ngày:

```
curl -X POST https://<tên-miền>/api/cron/nhac-gia-han -H "authorization: Bearer <CRON_SECRET>" -H "content-type: application/json" -d "{}"
```

Giai đoạn 3 đã có dùng thử Pro 7 ngày, mã giảm giá, trang doanh thu, thông báo trang chủ và trang tĩnh
(chạy lại lệnh ở bước 1 để thêm bảng).

Cấu hình, công cụ, thông báo, trang tĩnh, từ vựng và ngân hàng nội dung lưu thành **nháp**; web chỉ đổi khi quản trị
viên bấm Xuất bản ở `/admin` (xem chỗ khác nhau, 30 phiên bản gần nhất mỗi mục, khôi phục được). Thư viện hình vẫn áp dụng ngay.

Ngân hàng nội dung ([bank.ts](src/core/bank.ts)) thêm vào kho có sẵn: câu nhận xét, mẫu toán lời văn, câu hỏi trò chơi,
từ và câu tiếng Việt, thư mời, danh hiệu, dạng toán lời văn theo tuần, tranh tô màu SVG (chỉ `<path>`, mỗi vùng có id).
Nhập, xuất bằng Excel. Thêm câu nhận xét làm lời nhận xét chưa sửa tay trên máy giáo viên đổi sang câu khác.

Gói Trường: admin tạo ở `/admin`, người quản lý cấp ghế ở `/truong`. Từ vựng thêm ở `/admin` hiện trong thẻ từ vựng
tiếng Anh; thư viện hình (PNG, lưu trong D1) hiện ở ô chọn ảnh của công cụ.

Biên tập viên: thêm secret `EDITOR_EMAILS`; soạn nháp từ vựng và ngân hàng nội dung, sửa thư viện hình, góp ý;
không tự xuất bản. Nhật ký và sao lưu nội dung ở `/admin`.

Khi bật `VITE_ENFORCE_ACCESS`, In/PDF còn chặn số phiếu khác nhau (Khách 1, Free 3; thẻ bingo không giới hạn), tên học sinh in sẵn và
logo trường; xuất Word/Excel/CSV cần gói Pro. Chỉ chặn ở trình duyệt.

Lưu mẫu: người đăng nhập lưu tùy chọn công cụ (Free 10 mục, Pro 200); chạy lại lệnh ở bước 1 để thêm bảng
`saved`. Công cụ quản lý lớp, giấy khen, bảng thi đua không có nút lưu.

`/admin` kiểm quyền ở server theo `ADMIN_EMAILS`; nên bọc thêm Cloudflare Access (PRD mục 7).

Thêm sau đợt song song (chạy lại lệnh ở bước 1 để thêm bảng):

- `/dang-nhap`, `/bang-gia`, `/thanh-toan`; hồ sơ giáo viên (trường, cấp, môn).
- `/admin`: tab Công cụ (ẩn/hiện, thứ tự, nhãn, từ khóa); tên gói, số đề, số mục lưu, tên site, email,
  năm học, ngày lễ; lượt dùng, hoàn tiền, log webhook, xuất Excel, ghi chú góp ý, từ khóa tìm không ra, lỗi JS.
- "Đã hoàn tiền" chỉ ghi sổ và trừ một kỳ Pro; tiền hoàn tay qua ngân hàng.
- Turnstile: đặt cùng lúc secret `TURNSTILE_SECRET` và biến build `VITE_TURNSTILE_SITE_KEY`.
- Gói Trường: quản lý tạo mã mời, tải logo ở `/truong`; giáo viên vào bằng `/truong?ma=...`; mẫu chia sẻ ở
  mục "Mẫu đã lưu" của công cụ.

## Chưa làm

Đã có đủ 60 công cụ của cả 4 giai đoạn, thêm 2 công cụ font XTT KCM (PRD mục 8); tùy chọn còn thiếu so với PRD ghi ở `docs/audit/`. Mục 6–7 còn: tải font lên
(cần R2) và tách bundle theo quyền (trái với việc cho xem trước công cụ Pro và dùng offline, cần chốt lại). Cũng còn font tập viết HP001 (`tap-viet-chu` mặc định dùng font XTT KCM, vẫn chọn được
Playwrite VN). Email liên hệ ở
[src/core/site.ts](src/core/site.ts) còn trống nên chân trang chưa hiện liên kết.
