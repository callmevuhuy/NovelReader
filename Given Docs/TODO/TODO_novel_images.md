# Tùy chọn tải và lưu hình ảnh trong truyện

**Ngày ghi nhận:** 2026-10-23
**Trạng thái:** [ĐÃ HỦY BỎ / OUT OF SCOPE] — Người dùng đã quyết định loại bỏ toàn bộ nhóm P4 này vì không có nhu cầu tải ảnh minh họa; giữ ứng dụng gọn nhẹ, tải văn bản siêu tốc và tiết kiệm tài nguyên lưu trữ tối đa.

**Cập nhật 2026-10-24:** Chưa triển khai trong lượt QA này. Sanitizer importer hiện giữ an toàn nội dung văn bản và loại bỏ `<img>`; khi làm tính năng này, chỉ nhúng ảnh đã tải/kiểm tra cục bộ vào EPUB, không khôi phục ảnh từ xa trực tiếp. Việc xác minh UI import/restart còn chờ nên ảnh được giữ ở mức TODO riêng để tránh đổi hành vi tải khi luồng lõi chưa được kiểm tra trực tiếp.

## Mục tiêu

Một trang truyện có thể gồm văn bản và hình minh họa. Khi xem trước hoặc bắt đầu tải, người dùng cần chọn:

- Chỉ tải văn bản (mặc định nhẹ, nhanh).
- Tải văn bản cùng hình ảnh có trong nội dung chương.

Khi người dùng chọn cả hình ảnh, bản offline cần giữ thứ tự và vị trí hình trong chương, chú thích/văn bản thay thế nếu nguồn có cung cấp, và hiển thị gần với trang gốc trong giới hạn định dạng xuất.

## Yêu cầu xử lý ảnh

- Nhận diện URL tương đối, URL tuyệt đối, `srcset` và lazy-loaded image theo cấu trúc từng adapter; chuẩn hóa URL dựa trên URL chương.
- Tải ảnh tuần tự hoặc với giới hạn đồng thời thấp, có timeout, retry giới hạn và báo tiến độ/số ảnh thành công-thất bại.
- Kiểm tra kiểu MIME, kích thước byte và kích thước pixel. Đặt giới hạn cấu hình được để tránh ảnh quá lớn làm tăng RAM/dung lượng EPUB quá mức.
- Khử trùng lặp URL/nội dung; lưu file ảnh trong thư mục truyện và đóng gói ảnh cục bộ vào EPUB để đọc offline.
- Không tải hoặc thực thi ảnh/URL có dấu hiệu bị mã hóa hay bảo vệ; không vượt đăng nhập, paywall, anti-hotlink, CAPTCHA hoặc cơ chế chống tự động hóa.
- Nếu ảnh lỗi, quá lớn/quá nhỏ theo ngưỡng, định dạng không hỗ trợ, URL hết hạn hoặc không thể giải mã: giữ văn bản chương, ghi cảnh báo có URL và nguyên nhân, cho phép bỏ qua/thử lại; hiển thị placeholder offline thay vì làm hỏng cả job.
- Không tự nhúng nội dung từ URL từ xa vào EPUB cuối, để việc đọc offline không phụ thuộc mạng.



## Cần quyết định trong thiết kế

- Mặc định tải văn bản-only hay ghi nhớ lựa chọn gần nhất.
- Giới hạn kích thước mỗi ảnh/tổng ảnh mỗi truyện và có cho người dùng bỏ qua từng ảnh hay không.
- Chính sách xử lý ảnh quá nhỏ, ảnh động, ảnh nền CSS, `data:` URI và ảnh chia thành nhiều trang.
- Hiển thị cho người dùng tổng số ảnh phát hiện, số ảnh tải được/bỏ qua và nút mở danh sách lỗi.

## Tiêu chí nghiệm thu đề xuất

- Chế độ văn bản-only không gửi request tải ảnh.
- Chế độ văn bản + ảnh giữ đúng thứ tự, caption/alt và vị trí tương đối của ảnh trong chương; EPUB không cần mạng để hiển thị ảnh đã tải.
- Kiểm thử ảnh tương đối/lazy-load, trùng URL, MIME sai, file hỏng, timeout, 403/429, vượt giới hạn byte/pixel và ảnh không giải mã được.
- Lỗi một ảnh không làm mất văn bản hoặc các chương đã tải; manifest ghi được trạng thái và lý do để người dùng kiểm tra.
