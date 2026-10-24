# Cải Tiến Trải Nghiệm Đọc, Giao Diện & Tinh Giản Ứng Dụng (Reader UI/UX & Streamlining)

**Cập nhật:** 2026-10-24  
**Vị trí:** `Given Docs/TODO/TODO_reader_ui_ux.md`  
**Mục tiêu:** Tài liệu tổng hợp toàn diện các giai đoạn tinh giản mã nguồn, tối ưu hóa giao diện người dùng, nâng cấp bộ điều hướng đọc sách và tinh chỉnh hệ thống Data Importer.

---

## 1. TINH GIẢN ỨNG DỤNG & LOẠI BỎ TÍNH NĂNG THỪA (STREAMLINE APP) — [HOÀN TẤT 100%]

### 1.1 Gỡ bỏ Pro Paywall, Tài khoản & Polling ngầm (Phase 1)
- **Mở khóa Pro vĩnh viễn:** Thiết lập `isAuthed = true` mặc định trong Redux store và `TokenService.getToken("is_authed")` luôn trả về `"yes"`.
- **Triệt tiêu Paywall Dialog:** Vô hiệu hóa hoàn toàn `SupportDialog` (render `null`), chặn triệt để mọi popup đòi mua bản quyền hoặc gia hạn Pro.
- **Dọn dẹp Plugin Store:** Loại bỏ tab `Plugins` khỏi Cài đặt, không inject 4 plugin AI thương mại trả phí.
- **Tắt Polling Cloud ngầm:** Tắt timer `scheduledSyncTimer` trong Header, giải phóng tài nguyên CPU/mạng. Bảo lưu nguyên vẹn tính năng Sao lưu & Khôi phục cục bộ (Local JSON/ZIP/Snapshots).

### 1.2 Dọn dẹp Ngôn ngữ & Dead Code (Phase 2)
- **Thu gọn Ngôn ngữ:** Giữ lại duy nhất 2 ngôn ngữ: `vi` (Tiếng Việt - mặc định) và `en` (Tiếng Anh). Xóa sạch 39 file JSON ngôn ngữ thừa (~5MB) trong `src/assets/locales/`.
- **Dọn dẹp TTS rác:** Xóa 5 file giọng đọc Trung Quốc thừa (`volcengineTTSVoice.js`, `minimaxTTSVoice.js`, `qwenTTSVoice.js`, `mimoTTSVoice.js`, `zhipuTTSVoice.js`).
- **Xóa Dead Code Directories:** Xóa 4 thư mục thừa không còn sử dụng: `accountSetting/`, `aiSetting/`, `pluginSetting/`, `syncSetting/`. Cắt giảm hơn 60.000 dòng mã nguồn rác.

### 1.3 Tái cấu trúc Hộp thoại Cài đặt (Settings Dialog - Phase 3)
Thu gọn từ 13 tab rời rạc thành **7 nhóm tính năng trực quan & 1 mục Thông tin**:
1. ⚙️ **Chung (General):** Thiết lập chung, ngôn ngữ VN/EN, bảo mật & proxy.
2. 📖 **Đọc sách (Reading):** Kiểu lật trang, cuộn, lề trang, dãn dòng.
3. 🎨 **Giao diện & Nền (Appearance):** Chủ đề sáng/tối, màu sắc, hình nền đọc sách.
4. ⌨️ **Phím tắt (Shortcuts):** Bảng phím tắt thao tác nhanh.
5. 🔤 **Font chữ (Fonts):** Quản lý font chữ hiển thị chuẩn cho VN & EN.
6. 📝 **Xử lý truyện & Quy tắc (Text & Rules):** Tách chương TXT regex, lọc từ ngữ, từ điển MDict.
7. 💾 **Dữ liệu & Sao lưu (Backup & Data):** Quản lý sao lưu/khôi phục cục bộ, thư mục lưu trữ.
8. ℹ️ **Thông tin (About):** Thông tin phiên bản & giấy phép AGPL-3.0.
- Tích hợp thanh Subtabs chuyển đổi mượt mà, tương thích ngược 100% với các phím tắt và nút bấm từ Reader. Đã pass kiểm thử tự động [`tests/test-streamline-phase3.js`](file:///X:/tests/test-streamline-phase3.js).

---

## 2. CẢI TIẾN TRẢI NGHIỆM ĐỌC & ĐIỀU HƯỚNG CUỘN (READING NAVIGATION) — [HOÀN TẤT 100%]

### 2.1 Xử lý độ nhạy cuộn chuột & Trackpad (`wheelNavigation.ts`)
- **Vấn đề ban đầu:** Lăn chuột nhẹ hoặc vuốt trackpad bị nhảy nguyên trang ngoài ý muốn do renderer gọi `rendition.prev()/next()` trực tiếp trên mỗi wheel event.
- **Giải pháp kỹ thuật:** 
  - Xây dựng bộ tích lũy delta theo hướng (`src/utils/reader/wheelNavigation.ts`): Một tick thông thường 100px không lật trang; input phải đạt ngưỡng 180px trong cùng đợt cuộn (khoảng cách event tối đa 260ms).
  - Một đợt cuộn chỉ phát tối đa một lần lật trang; đổi hướng hoặc dừng cuộn sẽ tự động reset tích lũy. Chuẩn hóa cả wheel delta theo line và page.
  - Bảo tồn nguyên vẹn cử chỉ `Ctrl + Wheel` (Quick Zoom), cuộn ngang và chế độ đọc cuộn liên tục (Continuous scroll).
- **Kiểm chứng:** `node test-data/verify-wheel-navigation.js` đạt 10/10 assertions.

### 2.2 Thanh Quick Zoom & Phím tắt phóng to thu nhỏ
- Tích hợp thanh zoom nhanh trên thanh điều khiển đọc sách: EPUB/TXT chỉnh font `A- / A+` (12–72px), PDF chỉnh tỷ lệ zoom `- / +` (50%–300%).
- Phím tắt tiện lợi: `Ctrl + Wheel`, `Ctrl + "+"` / `Ctrl + "="`, `Ctrl + "-"`, và `Ctrl + "0"` để reset về mặc định.

---

## 3. GIAO DIỆN DATA IMPORTER & BỘ CHỌN NỀN (IMPORTER UI & THEMES) — [HOÀN TẤT 100%]

### 3.1 Nút "Update Chapters" & Cơ chế Chống Khóa File Kép
- **Thay luồng Export EPUB bằng Update Chapters:** Cho phép người dùng cập nhật các chương mới nhất vào thẳng cuốn sách trong thư viện mà không tạo trùng lặp bản ghi.
- **Bảo toàn tiến độ đọc:** Giữ nguyên `key`, bookmark, ghi chú và trang đọc hiện tại (`page`) trong `books.db`.
- **Cơ chế chống rủi ro kép:**
  - *Ý tưởng 1 (Atomic Swap + EBUSY Guard):* Ghi ra file tạm `${targetPath}.${Date.now()}.tmp`, sau đó hoán đổi nguyên tử. Nếu bị khóa file, tự động bắt lỗi `EBUSY` và dọn file tạm, giữ nguyên file cũ.
  - *Ý tưởng 2 (Chủ động phát hiện sách đang mở):* Kiểm tra toàn bộ `BrowserWindow`, từ chối cập nhật nếu sách đang được đọc ở cửa sổ khác để tránh xung đột file handle.

### 3.2 Tối ưu tương phản Dark Mode & Hiển thị Nguồn Truyện
- Thay thế các mã màu hardcoded bằng biến CSS theme chuẩn (`var(--text-color)`, `var(--input-bg)`), giúp thẻ truyện hiển thị rõ ràng trên cả nền sáng và tối.
- Hiển thị nhãn `SRC` gắn link nguồn truyện gốc (`manifest.url`), mở an toàn qua trình duyệt mặc định bên ngoài.

### 3.3 Bộ chọn nền cơ bản (`Settings > Background`)
- Bổ sung nhóm **Basic Backgrounds** (White mặc định & Dark).
- Thêm nút **`↺ Revert to Default`** để khôi phục nhanh về nền trắng chuẩn.

---

## 4. DANH MỤC TÍNH NĂNG ĐÃ HỦY BỎ (DROPPED FEATURES)

- **Tùy chọn tải ảnh minh họa trong chương (Nhóm P4 cũ):**
  - *Lý do hủy bỏ:* Người dùng xác nhận không có nhu cầu tải ảnh minh họa; ưu tiên tối đa việc đọc văn bản nhẹ, tải siêu tốc, an toàn và tiết kiệm tài nguyên bộ nhớ đĩa.
