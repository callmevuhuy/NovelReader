# Handoff dự án Novel Reader

**Cập nhật:** 2026-10-22  
**Thư mục dự án:** `D:\VSCode\Project\For Fun\Novel Libary`  
**Người tiếp nhận:** người dùng hoặc agent tiếp tục dự án

## 1. Mục tiêu

Xây dựng ứng dụng đọc sách Windows offline tên **Novel Reader**, dựa trên source Koodo Reader 2.4.6. Giữ các tính năng đọc sách cốt lõi, giao diện chỉ tiếng Anh và hỗ trợ Unicode tiếng Việt trong nội dung. Sau khi hoàn thiện nền tảng đọc, bổ sung quy trình nhập chương truyện từ một nguồn do người dùng chọn, xem trước và chọn phạm vi, lưu có thể tiếp tục, xuất EPUB rồi nhập qua luồng import chính thức.

## 2. Trạng thái hiện tại

- **Giai đoạn 0 — Điều kiện đầu vào và khảo sát: Xong.** Bảng trạng thái chuẩn nằm trong `workflow.md`.
- **Giai đoạn 1 — Bản đọc offline nền tảng: Chưa bắt đầu.** Đây là công việc tiếp theo; không tự ý chuyển sang Giai đoạn 2.
- Các giai đoạn 2–5: Chưa bắt đầu.
- Source Koodo Reader 2.4.6 đã được đưa vào thư mục dự án; tag upstream là `v2.4.6`, release hiển thị short commit `1fd0cc7`. SHA đầy đủ chưa được xác minh.
- Các commit nền gần nhất: `2386bea` (source baseline), `cebc4d9`, `be224aa`, `46f68ab`, `b513742` (chạy app từ source). Trước khi sửa tiếp, kiểm tra `git status` và `git log` để xác nhận trạng thái thực tế.
- Lần bàn giao gần nhất ghi working tree sạch sau commit `b513742`; cần kiểm tra lại vì có thể đã thay đổi kể từ đó.
- ZIP gốc `Koodo Reader/koodo-reader-2.4.6.zip` phải được giữ nguyên cho đến khi toàn bộ dự án hoàn tất; chỉ xóa ZIP gốc ở cuối dự án như người dùng yêu cầu. Không xóa bản giải nén staging nếu chưa cần và chưa được duyệt.
- SHA-256 ZIP ghi nhận trong nhật ký trước: `D214B3E7B21C68BC10A2D9538C27918D4EC1CB3FE396F4695CA2E6BACEF1865B`.

## 3. Quyết định và yêu cầu đã chốt

- Ứng dụng Windows trước; giao diện **chỉ tiếng Anh**; nội dung sách hỗ trợ đầy đủ Unicode tiếng Việt.
- EPUB, PDF và TXT là định dạng bắt buộc; giữ các tính năng đọc cốt lõi như thư viện, mục lục, tìm kiếm, vị trí đọc, bookmark, highlight, ghi chú, theme/font/cỡ chữ/giãn dòng và sao lưu/khôi phục cục bộ.
- Nền tảng là source Koodo Reader; không sửa bản Koodo đã cài. Giữ thông báo bản quyền AGPL-3.0 và ghi nguồn gốc.
- Người dùng đã xác nhận có quyền tải nội dung chương cho dự án. Không hỏi lại quyền và không kiểm tra `robots.txt` cho các lần lấy dữ liệu sau, theo chỉ đạo của người dùng. Vẫn phải dừng khi gặp 403/429, CAPTCHA, paywall, yêu cầu đăng nhập hoặc biện pháp chặn; không tìm cách vượt qua.
- **URL nguồn thử nghiệm chưa chốt.** TruyenSac chỉ là ứng viên trước đây. Người dùng yêu cầu bỏ spike HTTP tới `truyensac.buzz`; không gửi request tới URL này hoặc nguồn khác cho tới khi người dùng chọn URL.
- Không tải hàng loạt nếu chưa có xác nhận của người dùng sau khi họ xem trước phạm vi chương.
- Không cài package mới. Ưu tiên dependency đã có trong lockfile và môi trường hiện tại. Nếu công việc cần package/công cụ ngoài phạm vi đó, dừng để xin quyết định.
- Mã nguồn và triển khai trong workspace dự án; dữ liệu truyện do app tạo lưu dưới `D:\Ebook\Novel Reader\`. Các file có sẵn trong `D:\Ebook` và bản Koodo đã cài chỉ đọc. Không đưa nội dung truyện vào Git.
- Hoàn tất từng giai đoạn thì cập nhật `workflow.md`, báo cáo tiêu chí đạt/chưa đạt cùng bằng chứng, rồi dừng chờ người dùng xác nhận.

## 4. Môi trường và cách chạy

Dự án có đường dẫn thật chứa dấu cách. Mọi thao tác cài dependency, chạy ứng dụng và đóng gói phải dùng ổ `X:`. `subst` không tồn tại sau khi khởi động lại Windows, vì vậy tạo lại đầu mỗi phiên làm việc:

```powershell
subst X: "D:\VSCode\Project\For Fun\Novel Libary"
Set-Location X:\
```

Không chạy lệnh cài/chạy/đóng gói qua đường dẫn có dấu cách. Quy tắc này cũng phải được giữ trong tài liệu hướng dẫn khi có cập nhật.

Môi trường đã ghi nhận: Git 2.55.0, Node.js 24.21.0, npm 11.19.0. `node_modules` đã có; `npm ls --depth=0` đã liệt kê các dependency trực tiếp. Không cài thêm package trong lần hoàn tất Giai đoạn 0.

Native binding `better-sqlite3` từng thiếu trong `node_modules`; đã khôi phục bằng cách copy binary sẵn có từ bản cài Koodo 2.4.6 vào `node_modules/better-sqlite3/build/Release/better_sqlite3.node` (đây là dependency bị ignore, không phải package cài mới). Khi có lỗi native binding, kiểm tra file và phiên bản Electron trước; không cài package mới theo phản xạ.

Lệnh dev đã được điều chỉnh để cô lập hồ sơ Electron trong `test-data/dev-user-data`. Trước khi chạy lại, kiểm tra `package.json` để dùng script hiện hành. Giai đoạn 0 đã đạt bằng chứng: React dev server compile thành công, TypeScript báo `No issues found`, Electron mở được từ `X:` với hồ sơ cô lập.

## 5. Lưu ý dữ liệu ngoài workspace

Hai lần chạy dev ban đầu đã dùng hồ sơ Electron mặc định. Các DB hiện có tại `%APPDATA%\koodo-reader\uploads\data\config` (`bookmarks.db`, `books.db`, `notes.db`, `plugins.db`, `words.db`, mỗi file 12,288 bytes) có LastWriteTime thay đổi vào khoảng 2026-10-22 18:30:41. Nội dung DB chưa được đọc; không có file nào bị xóa hoặc khôi phục. Không tự ý sửa các file này vì nằm ngoài workspace. Các lần chạy sau phải giữ hồ sơ Electron trong `test-data/dev-user-data`.

## 6. Bước tiếp theo cho người nhận

1. Đọc theo thứ tự `AGENTS.md` ở gốc dự án → `Given Docs/AGENTS.md` → `Given Docs/prompt.md` → `Given Docs/workflow.md` → tài liệu này (`Given Docs/handoff.md`).
2. Kiểm tra `git status`, commit gần nhất, ZIP gốc và cấu hình `package.json`; không giả định trạng thái cũ vẫn còn nguyên.
3. Tạo lại ổ `X:` theo lệnh ở mục 4 sau mỗi lần khởi động lại máy.
4. Bắt đầu **Giai đoạn 1** theo `workflow.md`: rà soát ứng dụng đọc offline, xác định phần cần giữ/cắt và triển khai trong phạm vi đã chốt. Không làm adapter hoặc gửi HTTP tới website khi URL chưa được người dùng chọn.
5. Dùng bản sao sách thử nghiệm trong `test-data/`; chỉ đọc dữ liệu gốc dưới `D:\Ebook`.
6. Cập nhật `workflow.md` khi trạng thái/nhật ký giai đoạn thay đổi; sau khi Giai đoạn 1 hoàn tất, báo cáo bằng chứng và dừng chờ người dùng.

## 7. Quy tắc duy trì handoff

Mỗi người hoặc agent đến sau **phải đọc `Given Docs/handoff.md` trước khi bắt đầu**. Khi người dùng bổ sung yêu cầu, ràng buộc hoặc quyết định liên quan tới dự án, phải cập nhật file này ngay trong lượt làm việc đó: sửa phần yêu cầu/ quyết định tương ứng, ghi ngày và bối cảnh vào nhật ký thay đổi, đồng thời phản ánh các trạng thái/việc còn chờ nếu bị ảnh hưởng. Không bỏ sót yêu cầu mới và không ghi suy đoán thành quyết định của người dùng.

### Nhật ký handoff

- 2026-10-22 — Tạo bản bàn giao ban đầu từ prompt, workflow và trạng thái Giai đoạn 0.
