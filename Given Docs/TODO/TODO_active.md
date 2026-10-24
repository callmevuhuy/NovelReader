# TODO ưu tiên trước mắt — Novel Reader

**Cập nhật:** 2026-10-24
**Phạm vi:** Việc còn mở có ảnh hưởng trực tiếp đến nghiệm thu/bàn giao sau QA trên Windows. AO3, Wattpad và Lightnovel/DocLN bị loại theo yêu cầu người dùng; xem các TODO riêng nếu được giao sau.
**Nguồn hợp nhất:** tracker QA và rà soát project đã lưu trong `Completed/`.

## P1 — Hoàn tất xác minh luồng cốt lõi

- [ ] **Tìm kiếm trong sách và bookmark qua UI:** chạy trên EPUB và PDF, xác nhận kết quả tìm kiếm, thêm/mở bookmark và kiểm tra trạng thái sau restart. Stage 1/DB test đã kiểm tra logic persistence, nhưng chưa thay cho kiểm thử renderer.
- [ ] **Mất mạng giữa job qua UI:** bắt đầu một job thử giới hạn, ngắt mạng trong request hoặc giữa các chapter, ghi nhận trạng thái/thông báo, xác nhận resume/retry không tải lại chapter đã hoàn tất. Không chạy tải hàng loạt; dừng nếu nguồn trả 403/429 hoặc cơ chế chặn.
- [ ] **Cài bản NSIS và chạy Portable như người dùng mới:** xác nhận cài/mở/gỡ cài đặt và đường dẫn dữ liệu; bản unpacked đã chạy. Bản phát hành hiện chưa ký số do máy không có certificate.

## P2 — Kiểm chứng độ bền và phát hành

- [ ] **PDF lớn và chất lượng tiếng Việt:** mở một PDF lớn hơn mẫu hiện có; kiểm tra render, chuyển trang, TOC và dấu tiếng Việt ở các trang đại diện. PDF 383 trang đã mở được nhưng chưa đánh giá toàn diện chất lượng trích xuất.
- [ ] **Lỗi dung lượng đĩa khi ghi:** mô phỏng hoặc kiểm thử lỗi ghi tương đương `ENOSPC`; xác nhận manifest/chapter hợp lệ cũ còn nguyên, temp được dọn và UI báo lỗi có thể hiểu được. Lỗi atomic rename đã có regression; disk-full chưa được mô phỏng.
- [ ] **OAuth callback hợp lệ:** chỉ kiểm tra nếu luồng OAuth còn được giữ/được yêu cầu; chức năng đăng nhập đã bị loại khỏi phạm vi ứng dụng offline. Regression false-positive URL `vscode` đã PASS.

## Việc vừa hoàn tất và lưu trữ (2026-10-24)

- [x] **Triển khai Adapter Archive of Our Own (AO3) hoàn chỉnh:**
  - Xây dựng `AO3Adapter` kế thừa `BaseAdapter` chuyên biệt cho `archiveofourown.org`.
  - Tự động vượt Adult Content Warning Gate với `?view_adult=true` và header cookie `view_adult=true`.
  - Khám phá toàn bộ 100% mục lục chương siêu tốc thông qua TOC endpoint `/works/{work_id}/navigate` trong 1 request duy nhất (giải quyết triệt để lỗi chỉ tìm thấy 1 chapter, phát hiện đủ toàn bộ 19 chapters của tác phẩm *Harry Potter and the Girl with the Diary* `https://archiveofourown.org/works/94243666/chapters/251533321`).
  - Trích xuất sạch sẽ 21.940 ký tự nội dung chương 1 qua `div.userstuff`, định dạng đoạn văn `<p>` và làm sạch qua `DOMPurify`.
  - Đăng ký `AO3Adapter` vào `NovelJobManager` và cập nhật UI Data Importer. Pass 100% test suite `tests/test-ao3-feature.js`.
- [x] **Mở rộng TTS & Hoàn thiện giao diện Audio trong Trình đọc (Reader):**
  - Bổ sung 2 giọng tiếng Anh Neural chất lượng cao: **Jenny** (`en-US-JennyNeural` - Nữ) và **Guy** (`en-US-GuyNeural` - Nam) bên cạnh giọng tiếng Việt mặc định **Hoài Mỹ** (`vi-VN-HoaiMyNeural`) và **Nam Minh** (`vi-VN-NamMinhNeural`).
  - Đã kiểm thử thành công trích xuất và sinh mẫu audio từ file PDF *Harry Potter và hòn đá phù thuỷ* cho cả 3 giọng (Hoài Mỹ, Jenny, Guy) tại thư mục `D:\Ebook\Harry Potter\`.
  - **Gỡ bỏ hoàn toàn rào cản Pro Paywall:** Loại bỏ triệt để các bước chặn `isAuthed` / `Please upgrade to Pro to use this feature` trong `src/components/textToSpeech/component.tsx` và `TTSUtil`.
  - **Dọn dẹp tính năng thừa:** Gỡ bỏ nút bấm nổi `AI` trên thanh công cụ Reader (`src/pages/reader/component.tsx`) và toàn bộ phần cấu hình đa nhân vật AI không cần thiết.
  - **Tối ưu hóa UI tham chiếu (`audio_interface.png`):** Giữ nguyên giao diện hộp thoại âm thanh chuẩn của Reader với đầy đủ các nút bấm: Stop, Prev, Play/Pause, Next, Settings, Ngôn ngữ, Danh sách giọng đọc kèm nút nghe thử (preview), và Điều chỉnh tốc độ.
  - Đã pass 100% Type check TypeScript (`npx tsc --noEmit`) và Feature tests (`tests/test-tts-feature.js`).
- [x] **Mở rộng chức năng Audio TTS Offline (Tùy chọn cho người dùng):**
  - Động cơ Edge TTS WebSocket trực tiếp (`Sec-MS-GEC v2`), zero-bloat, không phụ thuộc Python.
  - Thiết lập giọng đọc: Mặc định là **Hoài Mỹ** (`vi-VN-HoaiMyNeural`), tùy chọn thứ hai là **Nam Minh** (`vi-VN-NamMinhNeural`).
  - Đã sinh và kiểm thử thành công cả 2 bản audio thực nghiệm cho Chương 1 bộ truyện "12 Nữ Thần" (`D:\Ebook\Novel Reader\12-nu-than\audio\`).
  - Thiết kế và tích hợp UI đầu tiên:
    - Nút `🎧 Audio Ch. 1` trên card truyện đã tải trong Data Importer.
    - Thanh điều khiển Audio Toolbar bên trong modal đọc chương: chọn giọng đọc (Hoài Mỹ / Nam Minh), phát trực tiếp bằng trình phát audio HTML5 mượt mà (nghe offline hoàn toàn qua dataUrl), nút tạo audio theo yêu cầu cho các chương chưa có sẵn.
  - Đã pass 100% test contract (`tests/test-tts-feature.js`) và regression tests.
- [x] **Yêu cầu UI Data Importer & Background:** Thay thế `Export EPUB` bằng `Update Chapters`, cơ chế kép chống rủi ro file lock (kiểm tra active reader window và ghi đè nguyên tử .tmp + EBUSY guard), sửa tương phản Dark Mode `Download Location`, nhãn `SRC` và Basic Backgrounds (White/Dark/Revert). Toàn bộ chi tiết hồ sơ đã chuyển vào [`Completed/TODO_ui_importer_background.md`](Completed/TODO_ui_importer_background.md).

## Điều kiện đóng TODO

- Ghi phiên bản/commit và các bước kiểm thử tái hiện được; cập nhật README, `Given Docs/workflow.md` và `Given Docs/handoff.md` khi trạng thái thay đổi.
- Không chạy tải hàng loạt; dùng profile và storage thử nghiệm cô lập. Không sửa sách có sẵn ngoài `D:\Ebook\Novel Reader\`.
- Không cài package mới nếu chưa được người dùng cho phép; không commit nội dung truyện.

## Backlog riêng, không thuộc việc cấp thiết này

- Kế hoạch tinh giản & loại bỏ tính năng thừa / Pro / ngoại ngữ: [`TODO_streamline_app.md`](TODO_streamline_app.md).
- Tải/đóng gói hình ảnh trong chương: [`TODO_novel_images.md`](TODO_novel_images.md).
- Các adapter bị loại khỏi phạm vi hiện tại: [`TODO_lightnovel.md`](TODO_lightnovel.md), [`TODO_wattpad.md`](TODO_wattpad.md).
