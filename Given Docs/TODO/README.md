# Danh Mục TODO & Bản Đồ Tài Liệu Dự Án — Novel Reader

**Cập nhật:** 2026-10-24  
Hệ thống tài liệu TODO đã được rà soát và tinh gọn thành 3 chuyên đề cốt lõi cùng hồ sơ lưu trữ hoàn thành:

---

## 📌 CÁC TÀI LIỆU CHÍNH (CORE DOCUMENTS)

1. **[Lộ trình Thực hiện & Tiến độ Tổng thể](TODO_active.md) (`TODO_active.md`)**
   - *Nguồn sự thật duy nhất (Single Source of Truth)* cho toàn bộ trạng thái hệ thống.
   - Theo dõi tiến độ các nhóm P1 (Tinh giản ứng dụng), P2 (Kiểm chứng độ bền & QA), P3 (Mở rộng adapter), và danh mục các tính năng loại bỏ.

2. **[Bộ Chuyển Đổi Nguồn Cào Truyện](TODO_adapters.md) (`TODO_adapters.md`)**
   - Hợp nhất toàn bộ các tài liệu nghiên cứu và triển khai Adapter:
     - **AO3 Adapter** *(Hoàn tất 100%)*: Vượt Adult Warning, bóc tách `/navigate` TOC, lấy văn bản sạch.
     - **Wattpad Adapter** *(Hoàn tất 100%)*: REST API TOC, bóc tách `storytext`, bảo toàn tiếng Việt, chặn paywall.
     - **Smart Omni-Search** *(Hoàn tất V1 / Đang kiểm thử)*: Tìm kiếm theo keyword đa nguồn (Wattpad, AO3, Domain History, Web), ngắt sớm $\ge 0.85$, Top 5 kèm badge điểm.
     - **DocLN & Hako Light Novel Adapter** *(Hoàn tất 100%)*: Giải mã trực tiếp `xor_shuffle` Node.js, bóc tách Volume Tree, hỗ trợ cả `docln.net` và `ln.hako.vn` (3 bộ mẫu 45, 262 và 42 chương).

3. **[Cải Tiến Trải Nghiệm Đọc, Giao Diện & Tinh Giản Ứng Dụng](TODO_reader_ui_ux.md) (`TODO_reader_ui_ux.md`)**
   - Hợp nhất toàn bộ các tài liệu về giao diện và tối ưu đọc sách:
     - **Tinh giản ứng dụng (P1)**: Mở khóa Pro Offline vĩnh viễn, gỡ bỏ plugin rác/AI thương mại, thu gọn 2 ngôn ngữ VN/EN, tái cấu trúc Cài đặt 7 tab.
     - **Điều hướng đọc sách**: Xử lý cuộn chuột/trackpad (`wheelNavigation.ts`), Quick Zoom, phím tắt.
     - **Data Importer UI**: Thay thế luồng Export bằng Update Chapters, EBUSY lock guard, tương phản Dark Mode, bộ chọn nền.
     - **Ghi chú tính năng hủy bỏ**: Tải ảnh minh họa trong chương (P4).

---

## 📂 KHO LƯU TRỮ HOÀN THÀNH (COMPLETED ARCHIVE)

- **[Hồ sơ Kiểm định Chất lượng, QA & Lịch sử Đánh giá](Completed/TODO_qa_audit_history.md) (`Completed/TODO_qa_audit_history.md`)**
  - Lưu trữ báo cáo kiểm định chất lượng thực tế (P2): Tìm kiếm & Bookmark SQLite, hiển thị PDF Harry Potter 383–627 trang, cơ chế Resume Recovery khi ngắt mạng, kiểm thử đóng gói NSIS & Portable.
  - Tổng hợp lịch sử rà soát kiến trúc an toàn (P0–P4): Ngăn chặn SSRF, ghi file nguyên tử, băm SHA-256.
