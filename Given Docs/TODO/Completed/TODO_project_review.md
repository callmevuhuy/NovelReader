# Gợi ý cải tiến sau lượt rà soát project

> Rà soát kỹ thuật ưu tiên đã được đóng và lưu trữ ngày 2026-10-24. Mục disk-full chưa kiểm thử đã được chuyển sang [`../TODO_active.md`](../TODO_active.md); dùng file đó làm nguồn công việc hiện hành.

**Ngày rà soát:** 2026-10-23
**Phạm vi:** Đánh giá tĩnh mã nguồn, cấu hình, tài liệu và trạng thái Git. Không chạy app/test để tránh làm thay đổi trạng thái file hiện có. Không đánh giá hoặc triển khai các TODO tính năng khác.
**Trạng thái:** Các sửa đổi importer ưu tiên cao đã được kiểm chứng ngày 2026-10-24; còn một số ca biên test và xác minh UI/package, không coi các đề xuất cũ đã xong chỉ vì code có vẻ đúng.

## Cập nhật tiếp quản — 2026-10-24

- [x] `npm run build`, Stage 5 robustness, kiểm tra zoom/cuộn và benchmark Stage 4 1.000 chương đã chạy đạt.
- [x] Resume được mô phỏng qua một instance manager mới: chapter hoàn tất không tải lại; chapter lỗi được retry và job báo trạng thái lỗi/hoàn tất chính xác.
- [x] Khắc phục Node DNS lookup signature làm importer dừng trên hai nguồn thử nghiệm; cả hai URL do người dùng nêu đã inspect và lấy được một chapter.
- [x] Đồng bộ manifest từ đĩa sau mỗi chapter; regression kiểm tra checksum và `contentFile` không bị mất khi chapter kế tiếp lỗi.
- [x] Chặn nội dung HTML hoạt động trong importer: DOMPurify allowlist cho TruyenSac và escape văn bản Generic trước khi tạo paragraph HTML.
- [x] Release `dist/` được đóng gói và chạy; UI restart với profile cô lập giữ Library/progress và job tải. Search thư viện, Inspect/fetch một chapter hai nguồn chạy; cài installer/portable, signing, in-book search/bookmark UI còn theo dõi ở `TODO_app_qa.md`.

## Kết quả P0 ngày 2026-10-23

- [x] Dùng chung HTTP client có chặn địa chỉ private/reserved sau DNS resolution, ghim IP đã kiểm tra cho kết nối, giới hạn redirect, response 10 MB và timeout; adapter TruyenSac chỉ nhận đúng hostname `truyensac.buzz` và subdomain của nó.
- [x] Ghép manifest theo URL/ID/index an toàn; chỉ giữ trạng thái completed khi chapter file đọc được và checksum hợp lệ.
- [x] Chặn tạo job thứ hai khi job cùng truyện đang tải hoặc đang pause; sau restart, job dở hiển thị `interrupted` và tiếp tục thủ công qua Resume.
- [x] Ghi manifest/chapter qua file tạm duy nhất cùng thư mục và rename thay thế; xác minh checksum SHA-256 khi đọc chapter.
- [x] Đồng bộ repository/publish metadata về repo NovelReader, sửa đường dẫn TODO và test Stage 5 trong README, bỏ tuyên bố tự phục hồi tự động.
- [x] Chạy build và kiểm tra resume sau khi tạo manager mới; installer/UI restart thủ công còn theo dõi riêng trong `TODO_app_qa.md`.

## Ưu tiên 1 — An toàn URL và mạng của importer

- [x] Generic chỉ dùng HTTP/HTTPS; safe-http chặn địa chỉ nội bộ/reserved sau DNS và mọi redirect, ghim IP, giới hạn redirect và 10 MB.
- [x] Thêm total deadline cho mỗi HTTP request bao gồm DNS, retry và redirect; Generic inspect chia sẻ deadline 60 giây qua trang truyện và AJAX. Regression stalled DNS/deadline-budget PASS.
- [x] TruyenSac chỉ nhận `truyensac.buzz` hoặc subdomain hợp lệ; lỗi 403/429 dừng job, không có cơ chế vượt chặn.
- [x] Sau sửa callback lookup Node, đã kiểm thử request thật tới cả hai domain được chỉ định.

## Ưu tiên 2 — Tính nhất quán khi inspect và tải lại chương

- [x] Merge manifest dùng URL/ID/index và chỉ giữ completed khi index/file/checksum còn khớp; không chuyển completed sang chương khác.
- [x] Thêm regression re-inspect khi chapter đổi thứ tự/chèn/xóa; chỉ bảo toàn completed nếu URL và index vẫn khớp.
- [x] Job reload manifest sau khi ghi chapter để checksum, contentFile và totalDownloaded không bị stale overwrite.

## Ưu tiên 3 — Điều phối pause/resume và phục hồi job

- [x] Từ chối job thứ hai khi cùng book đang `downloading`/`pausing`.
- [x] Thêm regression pause khi request đang chạy và trong delay giữa chapter; chapter hiện tại hoàn tất tối đa rồi job pause trước request kế tiếp.
- [x] Sau restart, job hiển thị interrupted và người dùng resume thủ công; kiểm thử mới mô phỏng manager restart, không tải lại chapter completed.

## Ưu tiên 4 — Ghi file và kiểm tra toàn vẹn

- [x] Ghi file tạm duy nhất cùng thư mục rồi rename thay thế; không xóa file đích trước.
- [x] Xác minh SHA-256 khi đọc chapter; regression mới xác nhận nội dung bị sửa bị từ chối.
- [x] Thêm regression rename failure; manifest cũ còn nguyên và file tạm bị dọn. Disk-full chưa mô phỏng.

## Ưu tiên 5 — Metadata phát hành và tài liệu dự án

- [x] Metadata `repository`/publish/release branding đã đồng bộ về Novel Reader, giữ ghi công Koodo/AGPL.
- [x] README trỏ TODO dưới `Given Docs/TODO/`; Stage 4 acceptance được đưa vào `tests/` và cô lập storage.
- [x] README dùng đúng Electron ABI cho Stage 5 SQLite; test Stage 2 dùng temp storage và tự dọn. Stage 5 vẫn nằm trong `test-data/` nhưng không phụ thuộc vào fixture ignored.
- [x] Handoff/README ghi rõ resume thủ công sau restart; phần persistence/checksum/QA cập nhật theo test. Release chạy qua restart UI; cài installer/portable và search/bookmark UI còn mở ở `TODO_app_qa.md`.

## Kiểm tra nghiệm thu đề xuất

- Test URL an toàn: localhost/IP riêng, redirect sang địa chỉ nội bộ, redirect loop, response quá lớn và hostname giả mạo TruyenSac đều bị xử lý đúng.
- Test manifest: chương đổi thứ tự/thêm/xóa không làm chuyển nhầm trạng thái completed; resume sau pause không tạo hai worker hoặc tải trùng.
- Test lưu trữ: crash/failure giữa lúc ghi không mất bản hợp lệ cũ; checksum sai được phát hiện khi đọc.
- Kiểm tra cấu hình release và mọi liên kết tài liệu; chạy lại build và các test phù hợp sau khi được phép triển khai.
