# Hồ sơ hoàn thành — Giao diện Data Importer, Background & Chống rủi ro File Lock

**Ngày hoàn thành:** 2026-10-24  
**Commit:** `ca50de7`  
**Trạng thái:** Đã triển khai mã nguồn, kiểm thử tự động đạt 100%, đóng gói các bản phát hành trong `dist/` và smoke test thành công.

---

## 1. Nội dung đã thực hiện

### 1.1 Thay luồng `Export EPUB` bằng `Update Chapters` trên thẻ Downloaded Novels
- **Giao diện:** Loại bỏ nút `Export EPUB`, thay thế bằng nút `🔄 Update Chapters` kèm hộp thoại xác nhận trước khi thực hiện.
- **Backend IPC (`novel-update-library-book`):**
  - Tự động tìm kiếm sách đã có trong thư viện (`books.db`) qua `libraryBookKey` hoặc tiêu đề truyện.
  - **Bảo toàn dữ liệu đọc:** Giữ nguyên khóa chính `key` và tiến độ đọc (`page`) trong `books.db`, đảm bảo không mất vị trí đọc, bookmark hay ghi chú của người dùng.
  - **Dọn dẹp cache:** Tự động xóa file nén `cache-<key>.zip` để Reader nạp lại toàn bộ mục lục và chương mới nhất khi mở lại.
  - **Chống trùng lặp:** Kiểm tra nếu số chương đã nạp bằng số chương hiện có thì báo đã cập nhật đầy đủ; sửa `novel-import-to-library` để không tạo bản ghi sách trùng lặp nếu import lại.

### 1.2 Cơ chế chống rủi ro kép khi Update Chapters
- **Ý tưởng 2 — Chủ động phát hiện sách đang mở (`isBookOpenInAnyWindow`):**
  - Quét toàn bộ `BrowserWindow` trong ứng dụng. Nếu sách đích đang mở đọc ở bất kỳ cửa sổ nào, hệ thống từ chối cập nhật và hướng dẫn người dùng đóng cửa sổ đọc sách trước để tránh xung đột file handle.
- **Ý tưởng 1 — Ghi đè nguyên tử + EBUSY Guard:**
  - Ghi EPUB mới ra file tạm `${targetPath}.${Date.now()}.tmp`, sau đó hoán đổi nguyên tử (`renameSync` / fallback `copyFileSync`).
  - Bọc khối bắt lỗi `EBUSY` / `EPERM`: Nếu bị khóa file, tự động dọn file `.tmp` và bảo toàn 100% nguyên vẹn file sách cũ.

### 1.3 Tăng tương phản `Download Location` ở Dark Mode
- Thay thế toàn bộ màu hardcoded `#444`, nền trắng cố định bằng các biến CSS theme chuẩn (`var(--text-color)`, `var(--input-bg)`, `var(--panel-bg)`, `var(--divider)`).
- Hiển thị tương phản cao, rõ ràng trên cả hai chế độ sáng và tối (Dark/Light Mode).

### 1.4 Hiển thị nguồn truyện (`SRC`) trên thẻ Downloaded Novels
- Thêm nhãn và liên kết `SRC` trên header thẻ truyện lấy từ `manifest.url`.
- Mở an toàn bằng trình duyệt mặc định bên ngoài qua handler `open-external`.
- Hỗ trợ text rút gọn có tooltip xem đầy đủ URL dài, hiển thị `Source unavailable` nếu thiếu dữ liệu URL.

### 1.5 Bổ sung nền cơ bản trong `Settings > Background`
- Thêm nhóm **Basic Backgrounds** gồm **White (Default)** và **Dark** bên cạnh các nền ảnh hiện có.
- Thêm nút **`↺ Revert to Default`** để khôi phục nhanh về nền trắng mặc định.
- Trạng thái lựa chọn active và lưu config hoạt động chuẩn xác.

---

## 2. Kết quả kiểm thử & Nghiệm thu
- **Kiểm thử tự động chuyên biệt (`test-data/test-update-chapters-and-ui.js`):** PASS 100% (bảo toàn book key, tiến độ đọc, EBUSY guard, CSS contract).
- **Regression tests:** Toàn bộ Stage 1 (SQLite/Unicode), Stage 2 (Adapter/Inspect), Stage 4 (1.000-chapter benchmark), Stage 5 (Robustness/Resilience), Zoom và Wheel navigation đều đạt 100% PASS.
- **Đóng gói Windows (`dist/`):** Đã tạo lại toàn bộ bản NSIS Installer, Portable, ZIP và win-unpacked.
- **Smoke test:** Bản unpacked chạy thành công không phát sinh exception.
