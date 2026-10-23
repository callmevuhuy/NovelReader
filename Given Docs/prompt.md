# Prompt giao việc: Novel Reader

Đọc file này cùng với `workflow.md` (kế hoạch chi tiết, tiêu chí qua từng giai đoạn) trước khi bắt đầu. Nếu hai file mâu thuẫn, dừng lại và hỏi người dùng.

## Mục tiêu

Tạo ứng dụng đọc sách offline tên **Novel Reader** dựa trên mã nguồn mở [Koodo Reader](https://github.com/koodo-reader/koodo-reader), có đầy đủ chức năng đọc sách cơ bản tương đương Koodo Reader, sau đó bổ sung chức năng mới: **tự động lấy nội dung từng chương của một tiểu thuyết online (có thể ~1000 chương) từ đầu đến cuối, lưu offline, rồi nạp vào thư viện của ứng dụng để đọc.**

Dữ liệu và chức năng mới được mô tả chi tiết trong `workflow.md`.

## Phạm vi chỉnh sửa Koodo Reader

Sau khi lấy mã nguồn Koodo Reader, chỉnh sửa như sau:

**Cắt bỏ**

- Mọi chức năng premium / trả phí, đăng nhập, đồng bộ đám mây.
- Các chức năng phụ không thuộc đọc sách cơ bản (ví dụ OCR, AI, dịch, từ điển online, TTS online). Nếu một chức năng khó xếp vào "cơ bản" hay "thừa", hỏi người dùng trước khi cắt.
- Mọi ngôn ngữ giao diện khác ngoài **tiếng Anh**, kể cả bộ chọn ngôn ngữ.

**Giữ lại (đối chiếu với bản cài sẵn và source ở Giai đoạn 0)**

- Thư viện sách, kệ sách/phân loại, nhập và xóa sách.
- Mở và đọc các định dạng sách phổ biến mà Koodo đang hỗ trợ. **Bắt buộc giữ EPUB, PDF và TXT** (bộ sách thử nghiệm trong `D:\Ebook` là PDF tiếng Việt, truyện tải về xuất ra EPUB); giữ thêm định dạng khác nếu không làm tăng độ phức tạp.
- Mục lục, tìm kiếm trong sách, lưu vị trí đọc, bookmark, highlight và ghi chú.
- Tùy chỉnh trình bày thiết yếu: theme sáng/tối, font, cỡ chữ, giãn dòng.
- Sao lưu và khôi phục dữ liệu cục bộ.

**Ngôn ngữ**

- Giao diện ứng dụng: **chỉ tiếng Anh**.
- Nội dung sách: không giới hạn. Phải hiển thị đúng Unicode tiếng Việt (dấu, xuống đoạn, tìm kiếm).

## Chức năng mới

Ứng dụng có thêm chức năng **nhập truyện từ website**: người dùng dán URL một tiểu thuyết (nhiều chương, có thể ~1000), ứng dụng lấy thông tin và danh sách chương để người dùng xem trước và chọn phạm vi, sau đó tải nội dung từng chương tuần tự từ đầu đến cuối và lưu về máy (manifest và nội dung từng chương). Sau khi tải xong, ứng dụng xuất thành EPUB và nhập vào thư viện qua đường import chính thức để đọc offline.

- Việc tải phải giữ đúng thứ tự chương và dấu tiếng Việt, có thể tạm dừng/tiếp tục, và không tải lại chương đã hoàn tất.
- Chức năng chỉ dùng cho nội dung người dùng có quyền lưu. Không được vượt paywall, đăng nhập, CAPTCHA hay cơ chế chống tự động hóa.
- Bản đầu chỉ cần **một adapter** cho website thử nghiệm; các website khác thêm sau bằng adapter riêng.

Quy trình: nhập URL → xem trước thông tin và danh sách chương → chọn phạm vi → tải tuần tự (tạm dừng/tiếp tục/thử lại) → kiểm tra → xuất EPUB → nhập vào thư viện. Chi tiết, ràng buộc và tiêu chí nghiệm thu nằm trong `workflow.md`.

Nguồn thử nghiệm: truyện "12 Nữ Thần" trên TruyenSac. Người dùng xác nhận có quyền lưu offline tác phẩm này (xem mục quyền trong `workflow.md`). Số chương lấy theo kết quả xem trước tại thời điểm chạy, không cố định.

## Quy tắc làm việc

**Vùng làm việc**

- Mã nguồn và việc triển khai chỉ nằm trong `D:\VSCode\Project\For Fun\Novel Libary`.
- Được phép đọc các file khác trên máy để tham khảo, nhưng **không ghi, không sửa, không xóa** ngoài hai vùng ghi được: thư mục dự án và `D:\Ebook\Novel Reader\` (nơi lưu dữ liệu truyện, xem mục "Nơi lưu dữ liệu truyện").
- Bản Koodo đã cài (`C:\Users\Vux\AppData\Local\Programs\koodo-reader`) chỉ dùng để tham chiếu giao diện/hành vi; không ghi đè hay sửa.
- Các file có sẵn trong `D:\Ebook` (ví dụ thư mục `D:\Ebook\Harry Potter` gồm 7 file PDF tiếng Việt) là sách thử nghiệm, **chỉ đọc**: không sửa, không đổi tên, không xóa, không di chuyển. Copy sang `test-data/` trong dự án nếu cần thao tác.

**Cài đặt package**

- Được cài đúng các dependency Koodo Reader đã khai báo (theo lockfile) để build và chạy từ source.
- Mọi package **ngoài** lockfile, hoặc công cụ mới trên máy, phải hỏi người dùng trước. Ưu tiên dùng thứ đã có sẵn (thư viện zip/HTML sẵn trong dependency, API của Node/Electron).

**Git**

- `git init` tại thư mục dự án ngay từ đầu.
- Mã nguồn ứng dụng nằm trực tiếp trong thư mục dự án, không lồng repo: sau khi lấy mã Koodo thì không giữ `.git` của upstream. Ghi URL repo, tag/commit và ngày lấy vào `UPSTREAM.md`.
- Commit nhỏ, theo từng bước. Trước khi sửa lớn, commit trạng thái gốc của Koodo để dễ so sánh.
- `.gitignore` tối thiểu: `node_modules`, thư mục build/đóng gói, `test-data/` (bản copy sách thử nghiệm). Nội dung truyện đã tải nằm ngoài repo (trong `D:\Ebook\Novel Reader\`) và không bao giờ được commit.

**Thứ tự thực hiện**

1. Giai đoạn 0–1: lấy mã, chạy được từ source, cắt bỏ phần thừa, hoàn thiện bản đọc offline.
2. Kiểm thử bản đọc offline bằng các sách trong `D:\Ebook` (xem tiêu chí trong `workflow.md`).
3. Sau đó mới làm chức năng nhập truyện (Giai đoạn 2 trở đi).

## Nơi lưu dữ liệu truyện

- Dữ liệu truyện tải về (manifest, nội dung từng chương, EPUB xuất ra) lưu trong thư mục con mẫu đầu tiên **`D:\Ebook\Novel Reader\`**, mỗi truyện một thư mục con (cấu trúc ở `workflow.md`). Không trộn lẫn với các sách có sẵn trong `D:\Ebook`.



- Đường dẫn này là mặc định, đặt cấu hình được trong ứng dụng, và dùng giống nhau cho bản phát triển lẫn bản đóng gói.
- EPUB sau khi nhập vào thư viện của ứng dụng được copy vào kho lưu trữ nội bộ của app; thư mục trong `D:\Ebook\Novel Reader\` vẫn giữ làm bản gốc để xuất lại hoặc kiểm tra lỗi.
- Bổ sung: Thêm option cho phép user có thể tự chọn nơi lưu truyện / nội dung đã tải về ( Ref TODO)

## Quy tắc dừng và báo cáo

- Hoàn thành một giai đoạn thì **dừng**, cập nhật bảng trạng thái và nhật ký trong `workflow.md`, báo cáo kết quả theo từng tiêu chí qua giai đoạn (đạt/không đạt, kèm bằng chứng), rồi chờ người dùng xác nhận trước khi sang giai đoạn tiếp theo.
- Dừng và hỏi ngay khi: hai file mâu thuẫn, spike nguồn cho thấy trang bị chặn hoặc điều khoản không cho phép, cần cài thứ ngoài lockfile, hoặc việc cần làm nằm ngoài vùng ghi được.
- Luôn dừng chờ xác nhận trước mỗi lần tải hàng loạt.

## Ngôn ngữ và tài liệu

- Code, comment, tên biến và commit message: tiếng Anh. Tài liệu dự án và báo cáo cho người dùng: tiếng Việt.
- Từ Giai đoạn 1, duy trì `README.md` ghi các lệnh chạy bản phát triển, build, kiểm thử và đóng gói, để người dùng tự kiểm tra kết quả mỗi giai đoạn.

## Giấy phép và thương hiệu

Koodo Reader theo AGPL-3.0. Giữ nguyên thông báo bản quyền, đổi tên và logo/nhận diện sang "Novel Reader", và ghi rõ nguồn gốc mã nền tảng. Nếu sau này chia sẻ bản sửa đổi, phải rà soát nghĩa vụ giấy phép trước.
