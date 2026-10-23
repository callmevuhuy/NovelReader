# TODO sau kiểm thử app như tester

> Hồ sơ QA đã được lưu trữ ngày 2026-10-24 sau khi chuyển toàn bộ việc còn mở sang [`../TODO_active.md`](../TODO_active.md). Các checkbox chưa đánh dấu bên dưới là trạng thái ghi nhận tại thời điểm kiểm thử; danh sách cần làm hiện hành chỉ nằm trong TODO ưu tiên.

**Cập nhật:** 2026-10-24
**Trạng thái:** Build/release unpacked và các luồng đọc định dạng chính đã chạy; còn thiếu xác minh search/bookmark trực tiếp, cài installer và một số lỗi mạng UI.
**Phạm vi:** Windows; build frontend, script kiểm thử hiện có, hai URL do người dùng chỉ định. Sách mẫu dưới `D:\Ebook` chỉ đọc; Stage 2 acceptance đã ghi một chapter thử vào storage mặc định `D:\Ebook\Novel Reader`.

## Đã xử lý

- [x] Sửa OAuth false-positive trong `src/pages/redirect/component.tsx`: chỉ đọc `code`, `access_token` và `error` từ query/hash; đường dẫn có `VSCode` không còn tự khớp chữ `code`.
- [x] Sửa `safe-http` cho lookup callback của Node hiện tại. Trước sửa, cả hai URL đều dừng với `ERR_INVALID_IP_ADDRESS: undefined`; sau sửa inspect và lấy một chapter cho mỗi URL thành công.
- [x] Sửa job importer: giữ manifest/checksum/contentFile sau khi lưu chapter, và báo `error` nếu phạm vi job có chapter thất bại thay vì báo completed giả.
- [x] Cô lập Stage 4 trong thư mục tạm duy nhất `test-data/stage4-*`, tạo checksum đúng cho 1.000 chapter, và dùng dữ liệu tổng hợp thay vì đọc/ghi `D:\Ebook\Novel Reader`.
- [x] Stage 1 dùng key ổn định cho bookmark/note test và đóng các SQLite handles; lần chạy xác nhận 7 PDF, 1 EPUB, 1 TXT, tìm kiếm Unicode, vị trí đọc, bookmark/note đều đạt.
- [x] Thêm script regression cho lỗi một chapter + resume bằng manager mới và cho sanitization/escape của HTML.

## Ưu tiên 1 — Xác minh tương tác UI và khởi động

- [x] Mở release `dist/win-unpacked/Novel Reader.exe` từ thư mục project; vào Library thay vì trang OAuth giả. Callback OAuth hợp lệ chưa được tạo/kiểm thử.
- [x] Qua UI import và mở EPUB/PDF/TXT; EPUB hiển thị tiếng Việt và TOC, PDF mở 383 trang, TXT mở lại sau restart đúng Unicode. Zoom EPUB (17→19 px) và PDF (100→110%) phản hồi.
- [x] Đóng/mở app bằng cùng profile cô lập `test-data/release-user-data`; Library còn 3 sách và tiến độ TXT/EPUB được giữ.
- [x] Tìm kiếm thư viện qua UI lọc đúng “12 Nữ Thần” còn 1 kết quả trong tổng số 3 sách.
- [x] Sau khi sửa handler lấy URL chapter từ kết quả Inspect, UI tải được một chapter cho mỗi URL; trạng thái, View, checksum và nội dung được xác nhận. Sau restart, tab Downloaded Novels giữ cả hai truyện và từng chapter.
- [x] Sửa hàng nút trên thẻ Downloaded Novels bị tràn ngang tại cửa sổ 1036×653 bằng cách cho phép wrap; đã kiểm tra lại trên release.
- [ ] Chưa xác nhận tìm kiếm trong nội dung sách và bookmark qua UI: `Ctrl+F` không mở search trong renderer; control Bookmark không có bounds truy cập được qua UI automation. Tìm kiếm Unicode, vị trí, bookmark và note đã kiểm tra ở Stage 1/DB regression.

**Tái hiện ban đầu:** URL/đường dẫn project có chuỗi `code` từng bị nhận nhầm là OAuth callback vì code kiểm tra substring. Đã sửa để chỉ đọc tham số callback query/hash; bản release mới mở đúng Library.

## Ưu tiên 1 — Kiểm chứng gói Windows

- [x] `npx electron-builder --win --x64 --publish never`: tạo lại unpacked, ZIP, NSIS installer, portable EXE và block map trong `dist/`; chạy được bản unpacked sau đóng gói.
- [ ] Chưa chạy cài đặt NSIS/portable trên Windows; chưa ký số (máy không cấu hình certificate). Artifact được tạo mới ngày 2026-10-24.

**Kết quả:** `npm run build` và đóng gói Windows đều đạt; publishing bị tắt rõ ràng bằng `--publish never`. Artifact có trong `dist/`.

## Ưu tiên 2 — Kiểm tra restart và gián đoạn mạng thật

- [x] Kiểm thử trực tiếp một chapter cho mỗi URL được chỉ định; import/open EPUB đầu ra đã có trong thư viện release. Job manager regression mô phỏng lỗi chapter, giữ checksum và resume sau khi tạo manager mới.
- [ ] Chưa giả lập mất mạng trong một job qua UI để xác minh trạng thái/retry hiển thị. Các test ổn định hiện bao gồm chapter error, checksum mismatch, dữ liệu hỏng và resume logic.

**Kết quả URL trong lượt này:**

| Nguồn | Inspect | Chapter thử | Kết quả |
|---|---:|---|---|
| `truyensac.buzz/truyen/12-nu-than` | 50 chương | Chương 1: 154 đoạn, 20.525 ký tự | PASS; nội dung tiếng Việt nguyên vẹn |
| `truyencogiaothaox.net/truyen/me-toi-la-giao-vien-day-van/` | 90 chương | Phần 1: 31 đoạn, 5.291 ký tự | PASS; nội dung tiếng Việt nguyên vẹn |

Chỉ tải một chapter mỗi URL, không chạy tải hàng loạt. Stage 2 acceptance đã ghi một chapter TruyenSac vào `D:\Ebook\Novel Reader\12-nu-than`; các sách mẫu khác dưới `D:\Ebook` chỉ đọc. Không thấy CAPTCHA/paywall/403/429.

## Kiểm thử đã chạy

- `npm run build`: PASS; bundle JS 1,45 MB gzip, CSS 25,4 kB. Có cảnh báo caniuse-lite cũ và bundle lớn.
- `electron-builder --win --x64 --publish never`: PASS; artifacts mới trong `dist/`, unpacked app chạy và profile giữ dữ liệu sau restart.
- Qua UI, cả hai URL được chỉ định inspect thành công (443/90 chương tổng, 50/90 mục xem trước); một chapter mỗi URL tải, có checksum và xem lại được.
- Stage 1 (Electron Node ABI): PASS; 9 mẫu từ `D:\Ebook` được đọc, DB test cô lập có 16 bản ghi; tìm Unicode, vị trí đọc, bookmark/note đạt. Chạy nhầm bằng Node 24 trực tiếp báo ABI mismatch trước khi test; lệnh đúng trong README dùng Electron.
- UI: EPUB/PDF/TXT mở; PDF 383 trang, zoom EPUB/PDF hoạt động; TXT UTF-8 hiển thị đúng dấu sau khi sửa. PDF được xác nhận render trang/TOC nhưng chưa đánh giá chất lượng trích xuất dấu tiếng Việt.
- Zoom: 10/10 PASS; wheel navigation: 10 assertions PASS.
- Stage 5 robustness: PASS với manifest/chapter hỏng, checksum, atomic writes và partial EPUB. Script gốc chỉ kiểm tra điều kiện resume; regression job manager mới bổ sung đã chạy lỗi chapter, giữ checksum/contentFile và resume đúng chapter sau khi tạo manager mới: PASS.
- Regression bổ sung: total deadline HTTP bao gồm DNS và Generic inspect dùng chung deadline; re-inspect khi chèn/đổi thứ tự chapter; pause trong request và giữa request; rename failure giữ manifest cũ/dọn temp — tất cả PASS.
- Stage 4 (Electron Node ABI): PASS; export/nhập/re-export 4 chapter, benchmark 1.000 chapter: 0,71–0,75 giây export, 39–46 ms đọc TOC, 0–2 ms đọc chapter mẫu.
- Sanitization adapter: PASS; script, event handlers và markup độc hại bị loại/escape.
- TXT charset regression: PASS; UTF-8 tiếng Việt nhận diện đúng cả khi metadata cũ ghi `windows-1252`; charset dự phòng vẫn được giữ cho byte không hợp UTF-8.
- Jest: trước đó báo “No tests found”; regression scripts được chạy trực tiếp.

## Hạng mục chưa xác minh

- Cài đặt installer/portable như người dùng mới; ký số Windows.
- Tìm kiếm trong nội dung sách và đặt bookmark qua UI automation; callback OAuth hợp lệ.
- Thông báo UI khi mạng rớt/timeout giữa job; mở PDF lớn hơn dữ liệu mẫu; kiểm tra trực quan toàn bộ trang PDF tiếng Việt.
- Stage 2 acceptance đã chuyển sang thư mục tạm `test-data/stage2-*`, chạy PASS, rồi tự dọn dữ liệu test. Lượt chạy đầu trong cùng phiên đã ghi chapter 1 TruyenSac vào `D:\Ebook\Novel Reader\12-nu-than`; các sách mẫu khác không bị sửa.

## Không trùng TODO khác

Các vấn đề SSRF/manifest/pause-resume/ghi file/checksum thuộc [`TODO_project_review.md`](TODO_project_review.md); hỗ trợ hình ảnh thuộc [`TODO_novel_images.md`](../TODO_novel_images.md). TODO này lưu kết quả tester; việc còn mở được theo dõi tại [`../TODO_active.md`](../TODO_active.md). Cuộn trang đã hoàn tất trong [`TODO_reader_scroll.md`](TODO_reader_scroll.md). Không xử lý AO3, Lightnovel/DocLN hoặc Wattpad theo chỉ đạo người dùng.
