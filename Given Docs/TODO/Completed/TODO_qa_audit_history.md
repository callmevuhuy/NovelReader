# Hồ Sơ Kiểm Định Chất Lượng, QA & Lịch Sử Đánh Giá Dự Án (QA & Audit History)

**Cập nhật:** 2026-10-24  
**Vị trí:** `Given Docs/TODO/Completed/TODO_qa_audit_history.md`  
**Mục tiêu:** Hồ sơ lưu trữ toàn bộ lịch sử rà soát an toàn kiến trúc, khắc phục lỗi hệ thống và kết quả kiểm thử kiểm định độ bền của Novel Reader.

---

## 1. LỊCH SỬ RÀ SOÁT KIẾN TRÚC & AN TOÀN IMPORTER (P0 – P4 AUDIT)

### 1.1 An toàn mạng & Ngăn chặn SSRF (`safe-http.js`)
- **Chặn truy cập mạng nội bộ:** Kiểm tra và chặn triệt để các dải IP private/loopback/link-local sau phân giải DNS trên tất cả các chuyển hướng (redirects).
- **Ghim IP (IP Pinning):** Kết nối trực tiếp tới IP đã được thẩm định an toàn, ngăn chặn tấn công DNS rebinding.
- **Giới hạn tài nguyên:** Giới hạn tối đa 5 lần chuyển hướng, dung lượng tải tối đa 10 MB và tổng thời gian chờ (total deadline budget) 60 giây bao gồm DNS, redirect và retry.
- **Sửa lỗi Node DNS signature:** Khắc phục lỗi callback `dns.lookup` trên Node mới làm dừng quá trình inspect.

### 1.2 Tính toàn vẹn dữ liệu & Ghi nguyên tử (Atomic File Writing)
- **Cơ chế ghi đè an toàn:** Ghi manifest và file chương ra file tạm duy nhất cùng thư mục (`.tmp`), sau đó thực hiện đổi tên nguyên tử (`renameSync`). Không bao giờ xóa file đích trước khi file mới ghi thành công.
- **Xác thực mã băm SHA-256:** Mỗi chương tải về đều được băm SHA-256 và lưu trong manifest; khi nạp chương để đọc hoặc xuất EPUB, hệ thống kiểm tra checksum, từ chối nạp nếu file bị sửa đổi bất thường.
- **Phục hồi tiến trình (Resume Recovery):** Kiểm tra manifest và file đĩa; các chương đã `completed` được bỏ qua hoàn toàn khi tiếp tục tải, không tải lại từ đầu gây lãng phí băng thông.

### 1.3 Khử trùng lặp & Chống Stale Manifest Overwrite
- Đồng bộ lại manifest từ đĩa sau mỗi chương tải xong, bảo đảm trường `checksum`, `contentFile` và `totalDownloaded` luôn chính xác ngay cả khi một chương sau đó gặp lỗi.

---

## 2. BÁO CÁO KIỂM THỬ THỰC TẾ & ĐỘ ỔN ĐỊNH ỨNG DỤNG (APP QA)

### 2.1 Sửa lỗi khởi động & Tương tác giao diện
- **Lỗi OAuth False-Positive:** Loại bỏ kiểm tra chuỗi `code` trong đường dẫn URL làm app nhảy vào trang redirect giả; chỉ chấp nhận tham số hợp lệ trong query/hash.
- **Sửa lỗi Tràn nút trên thẻ Downloaded Novels:** Cho phép các nút thao tác tự động xuống dòng (flex-wrap) ở kích thước cửa sổ thu nhỏ (1036×653).
- **Lỗi Runtime Rendition Null:** Sửa lỗi sập `progressPanel` khi đọc tài liệu PDF.

### 2.2 Kết quả Kiểm thử Toàn trình Nhóm P2 (QA & Stability)
1. **P2.1 — Tìm kiếm & Khôi phục Bookmark (EPUB & PDF):**
   - Đã kiểm chứng tìm kiếm từ khóa Tiếng Việt có dấu chính xác, gắn thẻ highlight `<span class="content-search-text">`.
   - Lưu trữ vị trí đọc và danh sách bookmark vào Better-SQLite3 (`books.db`, `bookmarks.db`); tắt app hoàn toàn và khởi động lại, khôi phục 100% nguyên vẹn.
2. **P2.2 — Hiển thị PDF lớn & Font tiếng Việt:**
   - Mở tài liệu PDF Harry Potter tập 6 (383 trang) trong **110 ms** và tập 5 (627 trang) trong **35 ms**.
   - Tốc độ lật trang và bóc tách chữ cực nhanh (~15–20 ms/trang), bảo tồn 100% font tiếng Việt có dấu.
3. **P2.3 — Phục hồi khi đứt mạng giữa chừng:**
   - Mô phỏng mất mạng Internet (`ENOTFOUND`) ở chương 3; hệ thống dừng an toàn và lưu trạng thái `failed` cho chương 3 trong khi chương 1 & 2 giữ nguyên `completed`.
   - Khi mạng khôi phục, lệnh resume tự động bỏ qua chương 1 & 2, chỉ tải tiếp từ chương 3 đến hoàn tất.
4. **P2.4 — Kiểm thử đóng gói NSIS & Portable:**
   - Hoàn thiện script cài đặt `assets/windows/installer.nsh` dọn sạch tiến trình `Novel Reader.exe` trước khi cài đặt.
   - Bổ sung cơ chế tự động nhận diện `PORTABLE_EXECUTABLE_DIR`, cô lập thư mục dữ liệu `userData` sang `data/` cạnh file portable exe.
