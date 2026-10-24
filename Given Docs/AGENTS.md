# AGENTS.md — Novel Reader

Dự án: ứng dụng đọc sách offline **Novel Reader**, fork từ Koodo Reader, kèm chức năng nhập truyện từ website về lưu offline.

## Đọc trước khi làm bất cứ việc gì

1. `prompt.md` — mục tiêu, phạm vi, quy tắc làm việc.
2. `workflow.md` — các giai đoạn, tiêu chí qua giai đoạn, trạng thái, quyết định đã chốt, quy tắc cho agent.
3. handoff.md — trạng thái bàn giao, yêu cầu/ quyết định hiện hành và các việc còn chờ.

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
- **RÀO BUỘC BẮT BUỘC — 6 CÔNG NGHỆ LÕI BẢO TỒN (KHÔNG ĐƯỢC PHÉP ĐỘNG VÀO NẾU KHÔNG CÓ SỰ ĐỒNG Ý CỦA USER):**
  Mọi developer / AI agent khi tiếp quản dự án này trong tương lai tuyệt đối **KHÔNG ĐƯỢC** gỡ bỏ, sửa đổi kiến trúc, thay thế hoặc làm hỏng 6 công nghệ nền tảng sau trong quá trình tinh giản app:
  1. *Kookit Reader Core* (`src/assets/lib/kookit.min.js`, `kookit-extra.min.mjs`): Lõi render EPUB, PDF (PDF.js), MOBI, AZW3, TXT (Chardet), DOCX, MD, CBZ/CBR.
  2. *Rangy DOM Highlighter* (`src/utils/reader/`): Hệ thống highlight và ghi chú neo tọa độ CFI trên DOM.
  3. *Better-SQLite3 Native Engine* (`better-sqlite3`): Cơ sở dữ liệu SQLite cục bộ siêu tốc lưu trữ sách, kệ sách, bookmark.
  4. *Direct Edge Neural TTS Engine* (`edge-tts-service.js`): Giao thức WebSocket `Sec-MS-GEC v2`, 4 giọng đọc tự nhiên (Hoài Mỹ mặc định, Nam Minh, Jenny, Guy), cache audio offline.
  5. *Smart Universal Importer Engine* (`importer/`): Mozilla Readability, DoH Cloudflare/Google DNS bypass sinkhole, tự động nhận diện TOC/phân trang/one-shot.
  6. *TXT Parser & Text Rules Engine* (`chapterSetting`, `textSetting`): Tách chương regex, bộ lọc thay thế từ ngữ cho tiểu thuyết.

## Bắt đầu từ đâu

Bắt đầu từ giai đoạn đang hoạt động trong `workflow.md`; hiện Giai đoạn 0 đã xong và Giai đoạn 1 là bước tiếp theo. Đọc `handoff.md` để nắm trạng thái bàn giao.

## Duy trì handoff

Người/agent tiếp nhận phải đọc handoff.md trước khi bắt đầu. Mỗi khi người dùng bổ sung yêu cầu hoặc quyết định cho dự án, cập nhật handoff.md ngay trong lượt làm việc đó: ghi ngày/ngữ cảnh, cập nhật yêu cầu liên quan và các việc còn chờ; không biến suy đoán thành quyết định của người dùng.

## TODO hiện hành

Đọc `Given Docs/TODO/README.md` để xem danh mục; chỉ `Given Docs/TODO/TODO_active.md` là danh sách việc đang mở cấp thiết. Tài liệu trong `TODO/Completed/` là hồ sơ lịch sử; các TODO ảnh/AO3/Lightnovel/Wattpad là backlog riêng và chỉ làm khi được giao.




