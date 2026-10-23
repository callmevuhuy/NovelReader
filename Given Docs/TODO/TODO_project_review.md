# Gợi ý cải tiến sau lượt rà soát project

**Ngày rà soát:** 2026-10-23  
**Phạm vi:** Đánh giá tĩnh mã nguồn, cấu hình, tài liệu và trạng thái Git. Không chạy app/test để tránh làm thay đổi trạng thái file hiện có. Không đánh giá hoặc triển khai các TODO tính năng khác.  
**Trạng thái:** Đã triển khai các thay đổi P0 trong source và tài liệu ngày 2026-10-23; chưa chạy test/build trong lượt này, cần kiểm chứng trước phát hành.

## Kết quả P0 ngày 2026-10-23

- [x] Dùng chung HTTP client có chặn địa chỉ private/reserved sau DNS resolution, ghim IP đã kiểm tra cho kết nối, giới hạn redirect, response 10 MB và timeout; adapter TruyenSac chỉ nhận đúng hostname `truyensac.buzz` và subdomain của nó.
- [x] Ghép manifest theo URL/ID/index an toàn; chỉ giữ trạng thái completed khi chapter file đọc được và checksum hợp lệ.
- [x] Chặn tạo job thứ hai khi job cùng truyện đang tải hoặc đang pause; sau restart, job dở hiển thị `interrupted` và tiếp tục thủ công qua Resume.
- [x] Ghi manifest/chapter qua file tạm duy nhất cùng thư mục và rename thay thế; xác minh checksum SHA-256 khi đọc chapter.
- [x] Đồng bộ repository/publish metadata về repo NovelReader, sửa đường dẫn TODO và test Stage 5 trong README, bỏ tuyên bố tự phục hồi tự động.
- [ ] Chạy bộ kiểm thử/build và kiểm tra thực tế resume sau restart; chưa kiểm tra vì lượt này chỉ làm thay đổi source/docs và yêu cầu không rebuild `dist/`.

## Ưu tiên 1 — An toàn URL và mạng của importer

- Giới hạn URL mà adapter generic có thể truy cập. Từ chối loopback, địa chỉ IP riêng, link-local và endpoint metadata; kiểm tra lại địa chỉ sau DNS resolution và mọi redirect để giảm nguy cơ SSRF.
- Giới hạn số redirect, kích thước response và thời gian tổng cho một lượt inspect/fetch. Đọc response theo stream thay vì tích lũy không giới hạn trong bộ nhớ.
- Thay kiểm tra `hostname.includes(...)` của TruyenSac bằng so khớp hostname chính xác hoặc danh sách hậu tố tên miền được kiểm soát.
- Giữ nguyên hành vi dừng khi gặp 403/429/CAPTCHA/paywall; không tự đổi IP, cookie hay cơ chế để vượt chặn.

## Ưu tiên 2 — Tính nhất quán khi inspect và tải lại chương

- Ghép chương cũ/mới bằng `index` ổn định và URL/ID chương, không ghép theo vị trí trong mảng. Xử lý rõ chương bị thêm, xóa, đổi URL hoặc thay thứ tự; không chuyển trạng thái `completed` sang chương khác.
- Bổ sung kiểm thử fixture cho trường hợp danh sách chương thay đổi giữa hai lần inspect, bao gồm chương thiếu ở giữa và chương mới được thêm ở đầu/cuối.
- Đồng bộ và bảo toàn metadata manifest khi cập nhật danh sách chương; kiểm tra `totalChapters` và trạng thái hoàn tất khớp với dữ liệu thực.

## Ưu tiên 3 — Điều phối pause/resume và phục hồi job

- Chặn khởi chạy job mới cho cùng truyện khi job hiện ở bất kỳ trạng thái hoạt động nào, gồm `downloading` và `pausing`; chỉ cho phép resume sau khi lượt request hiện tại đã dừng.
- Xác định rõ ngữ nghĩa pause khi request đang chạy và khi đang chờ delay; bảo đảm không tải trùng chương khi resume.
- Quyết định và triển khai nhất quán hành vi sau khi app khởi động lại: tự phục hồi có kiểm soát hoặc yêu cầu người dùng bấm resume. Cập nhật README/handoff cho khớp hành vi thực tế.

## Ưu tiên 4 — Ghi file và kiểm tra toàn vẹn

- Thay cơ chế xóa file đích rồi rename bằng cách thay thế an toàn phù hợp Windows, để sự cố giữa các bước không làm mất bản hợp lệ trước đó.
- Xác minh checksum khi đọc chapter; báo lỗi và hướng dẫn tải lại nếu dữ liệu không khớp.
- Bổ sung tình huống kiểm tra lỗi ghi, file tạm còn sót, manifest hỏng và checksum sai vào bộ kiểm thử hiện có.

## Ưu tiên 5 — Metadata phát hành và tài liệu dự án

- Đồng bộ `repository`, `publish.owner/repo`, protocol, định danh installer và metadata nền tảng trong `package.json` với fork Novel Reader; giữ thông tin ghi công Koodo và nghĩa vụ AGPL phù hợp.
- Sửa các đường dẫn TODO trong README theo vị trí thực tế dưới `Given Docs/TODO/`.
- Đưa test Stage 5 đang trỏ tới đường dẫn scratch cá nhân vào trong `test-data/` hoặc ghi hướng dẫn chạy portable trong project.
- Rà soát README, workflow và handoff để các khẳng định về auto-recovery, atomic writes, vị trí lưu trữ và trạng thái release có bằng chứng tương ứng.

## Kiểm tra nghiệm thu đề xuất

- Test URL an toàn: localhost/IP riêng, redirect sang địa chỉ nội bộ, redirect loop, response quá lớn và hostname giả mạo TruyenSac đều bị xử lý đúng.
- Test manifest: chương đổi thứ tự/thêm/xóa không làm chuyển nhầm trạng thái completed; resume sau pause không tạo hai worker hoặc tải trùng.
- Test lưu trữ: crash/failure giữa lúc ghi không mất bản hợp lệ cũ; checksum sai được phát hiện khi đọc.
- Kiểm tra cấu hình release và mọi liên kết tài liệu; chạy lại build và các test phù hợp sau khi được phép triển khai.
