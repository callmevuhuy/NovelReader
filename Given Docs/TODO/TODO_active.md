# TODO Sắp xếp lại & Lộ trình thực hiện — Novel Reader

**Cập nhật:** 2026-10-24  
**Trạng thái hệ thống:** 6 công nghệ lõi hoạt động ổn định, TTS 4 giọng (Hoài Mỹ mặc định, Nam Minh, Jenny, Guy), Smart Importer (DoH + Readability + Pagination + AO3) đã pass 100% tests.

---

## 🔒 6 CÔNG NGHỆ LÕI BẢO TỒN (BẤT KHẢ XÂM PHẠM)
1. **Kookit Universal Render Core** (EPUB, PDF, MOBI, TXT offline).
2. **Rangy DOM Highlighter Engine** (Highlight, bookmark, notes theo tọa độ CFI).
3. **Better-SQLite3 Native Database** (Lưu trữ metadata sách, kệ sách, bookmark cục bộ siêu tốc).
4. **Direct Edge Neural TTS WebSocket** (Sec-MS-GEC v2, 4 giọng Hoài Mỹ/Nam Minh/Jenny/Guy offline cache).
5. **Smart Universal Novel Importer** (DoH 1.1.1.1 bypass DNS sinkhole, Readability, WP-PageNavi & AO3 adapter).
6. **TXT Parser & Text Rules Engine** (Regex tách chương tự động và bộ lọc từ ngữ thời gian thực).

---

## 📊 DANH MỤC CÁC TODO CHƯA HOÀN THÀNH (ĐÃ PHÂN HẠNG THEO ƯU TIÊN & TÁC ĐỘNG)

### 🥇 NHÓM P1 — ƯU TIÊN CAO NHẤT: TINH GIẢN ỨNG DỤNG & LOẠI BỎ TÍNH NĂNG THỪA
*Tài liệu chi tiết:* [`TODO_streamline_app.md`](TODO_streamline_app.md)  
*Mục tiêu:* Giải phóng tài nguyên, loại bỏ các màn hình thừa/bị khóa Pro (`interface_issue.png`), giảm dung lượng app, giúp ứng dụng chạy mượt mà và tập trung 100% vào trải nghiệm đọc offline.

- [x] **1.1 Gỡ bỏ Pro Paywall & Tài khoản (Account):**
  - Mở khóa toàn quyền Pro offline vĩnh viễn (`isAuthed = true` mặc định, `TokenService.getToken("is_authed")` trả về `"yes"`).
  - Vô hiệu hóa hộp thoại đòi mua Pro / gia hạn bản quyền (`SupportDialog`).
  - Gỡ bỏ Cửa hàng Plugin (`Plugins` tab) khỏi Cài đặt và loại bỏ các plugin AI thương mại trả phí.
  - Vô hiệu hóa polling đồng bộ đám mây ngầm tốn tài nguyên (`scheduledSyncTimer`), bảo tồn nguyên vẹn **Sao lưu & Khôi phục cục bộ** (JSON/ZIP/Snapshots).
- [x] **1.2 Loại bỏ các thành phần AI không sử dụng:**
  - Gỡ bỏ hoàn toàn mã nguồn `aiSetting/` trong Cài đặt và dọn dẹp các module dead code `accountSetting/`, `pluginSetting/`, `syncSetting/`.
- [x] **1.3 Tinh giản Ngôn ngữ (Chỉ giữ VN & EN):**
  - Giữ lại 2 ngôn ngữ: `vi` (Tiếng Việt) và `en` (Tiếng Anh). Đã loại bỏ 39 file JSON ngôn ngữ thừa (~5MB).
  - Loại bỏ các file TTS Trung Quốc thừa (`mimoTTSVoice`, `minimaxTTSVoice`, `qwenTTSVoice`, `volcengineTTSVoice`, `zhipuTTSVoice`).
  - Dọn dẹp công cụ tìm kiếm chỉ giữ Google, DuckDuckGo, Bing & Wikipedia.
- [x] **1.4 Tái cấu trúc hộp thoại Cài đặt (Settings Dialog):**
  - Thu gọn từ 13 mục rời rạc xuống **7 nhóm chức năng tinh tế & 1 mục Thông tin**:
    1. ⚙️ **Chung (General)**: Thiết lập chung, ngôn ngữ VN/EN, bảo mật & proxy.
    2. 📖 **Đọc sách (Reading)**: Kiểu lật trang, cuộn, lề, dãn dòng.
    3. 🎨 **Giao diện & Nền (Appearance)**: Chủ đề sáng/tối, màu sắc, hình nền đọc sách.
    4. ⌨️ **Phím tắt (Shortcuts)**: Phím tắt thao tác.
    5. 🔤 **Font chữ (Fonts)**: Quản lý font chữ đẹp cho VN & EN.
    6. 📝 **Xử lý truyện & Quy tắc (Text & Rules)**: Tách chương TXT regex, lọc từ ngữ, từ điển MDict.
    7. 💾 **Dữ liệu & Sao lưu (Backup & Data)**: Backup/Restore JSON/ZIP, quản lý thư viện.
    8. ℹ️ **Thông tin (About)**: Phiên bản & thông tin dự án.
  - Tích hợp thanh subtabs chuyển đổi mượt mà, hỗ trợ tương thích ngược 100% với các phím tắt và nút bấm từ Reader. Đã kiểm thử tự động toàn diện qua `tests/test-streamline-phase3.js`.

---

### 🥈 NHÓM P2 — KIỂM CHỨNG TRẢI NGHIỆM ĐỌC & ĐỘ BỀN HỆ THỐNG (QA & STABILITY) [ĐÃ HOÀN TẤT 100%]
*Tài liệu chi tiết:* Nằm trong mục này  
*Mục tiêu:* Đảm bảo các luồng đọc, tìm kiếm, lưu trữ không phát sinh lỗi runtime nào khi người dùng sử dụng thực tế.

- [x] **2.1 Kiểm tra Tìm kiếm trong sách & Bookmark qua giao diện (UI):**
  - Đã chạy thử nghiệm trên cả EPUB (`tieu-thuyet-mau.epub`) và PDF (`Harry Potter va Hoang tu lai - 383 trang`).
  - Xác nhận tìm kiếm từ khóa tiếng Việt có dấu hoạt động tốt, highlight chính xác thẻ `<span class="content-search-text">`.
  - Thêm bookmark vào cả EPUB & PDF, mô phỏng đóng app hoàn toàn và mở lại: trang đọc hiện tại và toàn bộ danh sách bookmark được khôi phục 100% nguyên vẹn từ Better-SQLite3 (`tests/test-qa-p2-search-bookmarks.js`).
- [x] **2.2 Kiểm chứng hiển thị PDF lớn và dấu Tiếng Việt:**
  - Kiểm tra mở các tài liệu PDF dung lượng lớn: Harry Potter tập 6 (383 trang, load trong 110ms) và Harry Potter tập 5 (627 trang, load trong 35ms).
  - Tốc độ chuyển trang và bóc tách chữ cực nhanh (~15 - 20 ms/trang), font tiếng Việt có dấu đầy đủ không hề bị vỡ font (`tests/test-qa-p2-large-pdf.js`).
- [x] **2.3 Kiểm tra mất mạng giữa chừng khi Import chương:**
  - Bắt đầu tải truyện, mô phỏng đứt mạng Internet (`ENOTFOUND`) ở chương 3; xác nhận ghi nhận lỗi rõ ràng vào manifest và dừng an toàn.
  - Sau khi kết nối mạng phục hồi, gọi resume: chương 1 & 2 đã tải trước đó được giữ nguyên (fetch count = 1), hệ thống chỉ tải tiếp từ chương 3 và hoàn thành trọn vẹn 5/5 chương (`tests/test-qa-p2-recovery.js`).
- [x] **2.4 Kiểm thử đóng gói cài đặt NSIS & Portable:**
  - Nâng cấp file script cài đặt `assets/windows/installer.nsh` hỗ trợ dọn dẹp tiến trình `Novel Reader.exe` và thư mục AppData chuẩn `%APPDATA%\novel-reader`.
  - Bổ sung cơ chế tự nhận diện biến môi trường `PORTABLE_EXECUTABLE_DIR` trong `main.js`: tự động chuyển `userData` sang thư mục `data/` cạnh file exe portable, đảm bảo tính độc lập tuyệt đối không gây ô nhiễm AppData máy host.
  - Kiểm chứng khởi tạo môi trường người dùng mới (`tests/test-qa-p2-packaging.js` pass 100%).

---

### 🥉 NHÓM P3 — MỞ RỘNG NGUỒN CÀO TRUYỆN (EXTENDED ADAPTERS - TÙY CHỌN)
*Tài liệu chi tiết:* [`TODO_wattpad.md`](TODO_wattpad.md), [`TODO_lightnovel.md`](TODO_lightnovel.md)  
*Mục tiêu:* Bổ sung các nền tảng truyện chuyên biệt khi người dùng có nhu cầu thực tế.

- [ ] **3.1 Wattpad Adapter (`TODO_wattpad.md`):**
  - Sử dụng REST API `api/v3/stories/{story_id}` để lấy TOC đầy đủ.
  - Sử dụng `apiv2/storytext?id={part_id}` để lấy văn bản sạch dạng HTML `<p>`.
  - Khả năng tích hợp: Rất cao (85-90%), dễ triển khai hơn web thông thường vì đã có sẵn API JSON.
- [ ] **3.2 Light Novel DocLN Adapter (`TODO_lightnovel.md`):**
  - Tác phẩm trên `docln.net` bị xáo trộn client-side (`xor_shuffle`) và chặn rate limit 60 req/phút.
  - Giải pháp đề xuất: Dùng Electron Off-screen Hidden Window để hứng DOM sạch đã giải mã, kèm delay an toàn 2s giữa các chương.

---

### 🎖️ NHÓM P4 — TÍNH NĂNG NÂNG CAO (NICE-TO-HAVE)
*Tài liệu chi tiết:* [`TODO_novel_images.md`](TODO_novel_images.md)  
*Mục tiêu:* Tải và nhúng ảnh minh họa chương vào file EPUB khi người dùng tick chọn.

- [ ] **4.1 Tùy chọn Tải ảnh trong chương:**
  - Mặc định: Chỉ tải văn bản (nhẹ, nhanh, an toàn).
  - Tùy chọn: Tải ảnh minh họa, kiểm tra kích thước/MIME, nén và nhúng trực tiếp vào file EPUB để đọc offline.

---

## 🗑️ DANH MỤC LOẠI BỎ (DROPPED / OUT OF SCOPE)
- **OAuth Callback / Đăng nhập trực tuyến:** Ứng dụng đã chuyển sang chế độ 100% offline, không có server backend chứng thực nên việc xử lý luồng OAuth là không còn cần thiết.

---

## 🏆 DANH MỤC ĐÃ HOÀN TẤT VÀ LƯU TRỮ (COMPLETED ARCHIVE)
- [x] **Adapter Archive of Our Own (AO3)**: [`Completed/TODO_ao3.md`](Completed/TODO_ao3.md) — Vượt cảnh báo độ tuổi, bóc tách 19 chương qua `/navigate`, trích xuất văn bản sạch 21.940 ký tự, pass 100% test.
- [x] **Smart Importer Pagination (WP-PageNavi)**: Giải quyết doctruyen14.net quét đủ 4 chương thay vì chỉ 1 chương, DoH bypass DNS sinkhole.
- [x] **TTS Reader UI & 4 Neural Voices**: Hoài Mỹ (mặc định), Nam Minh, Jenny, Guy; gỡ bỏ rào cản Pro Paywall, dọn nút AI.
- [x] **Lỗi Runtime Null Rendition**: Sửa lỗi crash progressPanel khi đọc PDF.
- [x] **UI Data Importer & Background Switcher**: [`Completed/TODO_ui_importer_background.md`](Completed/TODO_ui_importer_background.md).
