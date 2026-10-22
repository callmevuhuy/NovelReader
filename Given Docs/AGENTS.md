# AGENTS.md — Novel Reader

Dự án: ứng dụng đọc sách offline **Novel Reader**, fork từ Koodo Reader, kèm chức năng nhập truyện từ website về lưu offline.

## Đọc trước khi làm bất cứ việc gì

1. `prompt.md` — mục tiêu, phạm vi, quy tắc làm việc.
2. `workflow.md` — các giai đoạn, tiêu chí qua giai đoạn, trạng thái, quyết định đã chốt, quy tắc cho agent.

Nếu hai file mâu thuẫn hoặc mâu thuẫn với yêu cầu của người dùng, dừng lại và hỏi. `workflow.md` là nơi cập nhật trạng thái và nhật ký; khi quy tắc ở đây khác với hai file trên, hai file trên được ưu tiên.

## Tóm tắt quy tắc cốt lõi

- **Vùng ghi được:** `D:\VSCode\Project\For Fun\Novel Libary` và `D:\Ebook\Novel Reader\` (dữ liệu truyện do ứng dụng tạo).
- **Chỉ đọc:** mọi file có sẵn trong `D:\Ebook` (không sửa, đổi tên, xóa, di chuyển) và bản Koodo đã cài ở `C:\Users\Vux\AppData\Local\Programs\koodo-reader`. Cần thao tác thì copy vào `test-data/`.
- **Cài package:** chỉ dependency trong lockfile của Koodo Reader. Mọi thứ khác phải hỏi người dùng trước.
- **Giao diện app:** chỉ tiếng Anh. Nội dung sách hỗ trợ đầy đủ Unicode tiếng Việt. PDF, EPUB, TXT bắt buộc đọc được.
- **Cào truyện:** chỉ nội dung người dùng có quyền lưu; tuần tự, có độ trễ; không vượt paywall, đăng nhập, CAPTCHA hay chống bot; gặp chặn thì dừng và báo.
- **Dừng và báo cáo:** xong mỗi giai đoạn thì dừng, cập nhật trạng thái/nhật ký trong `workflow.md`, báo cáo theo tiêu chí rồi chờ xác nhận. Luôn chờ xác nhận trước mỗi lần tải hàng loạt.
- **Git:** commit nhỏ, commit trạng thái gốc của Koodo trước khi sửa lớn. Không commit nội dung truyện hay sách thử nghiệm.
- **Ngôn ngữ:** code, comment, commit message bằng tiếng Anh; tài liệu và báo cáo bằng tiếng Việt.
- **README.md:** từ Giai đoạn 1, ghi lệnh chạy dev, build, kiểm thử, đóng gói.

## Bắt đầu từ đâu

Giai đoạn 0 trong `workflow.md`: lấy mã Koodo Reader đúng tag khớp bản đã cài, ghi `UPSTREAM.md`, `git init`, khảo sát, và chạy spike kiểm tra nguồn.
