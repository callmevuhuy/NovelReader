# Kế hoạch phát triển: Adapter Archive of Our Own (AO3)

**Tài liệu theo dõi:** `Given Docs/TODO_ao3.md`  
**Ngày lập:** 2026-10-22  
**Nguồn mục tiêu:** `archiveofourown.org` (AO3)  
**Trạng thái:** HOÀN TẤT (2026-10-24) — Đã triển khai `AO3Adapter` và kiểm thử thành công 100%

---

## 1. Bối cảnh & Đường dẫn mẫu khảo sát

Người dùng yêu cầu triển khai bóc tách dữ liệu từ nền tảng **Archive of Our Own (AO3)** với đường dẫn thực tế:
- `https://archiveofourown.org/works/94243666/chapters/251533321` (Tác phẩm *Harry Potter and the Girl with the Diary* - 19 chapters)

---

## 2. Giải pháp kỹ thuật đã triển khai thành công

1. **Vượt rào cản Adult Content Warning:**
   - Tự động gắn query param `?view_adult=true` và header `Cookie: view_adult=true` trong mọi request.
2. **Khám phá mục lục siêu tốc qua `/navigate` (TOC Discovery):**
   - Thay vì tải từng trang hoặc bóc tách dropdown thiếu sót, `AO3Adapter` gửi request đến endpoint `https://archiveofourown.org/works/{work_id}/navigate?view_adult=true`.
   - Thu thập toàn bộ 100% danh sách chương trong đúng 1 request (quét thành công toàn bộ 19 chương của tác phẩm mẫu).
   - Hỗ trợ fallback cho truyện 1 chương (One-shot) nếu `/navigate` không có danh sách phân đoạn.
3. **Bóc tách văn bản chuẩn xác:**
   - Trích xuất từ container `div.userstuff[role="article"]` hoặc `#chapters .userstuff`.
   - Lọc bỏ triệt để các thành phần điều hướng, kudos, share, comments.
   - Định dạng văn bản ngắt đoạn `<p>` và làm sạch qua `DOMPurify.sanitizeHtml()`.
4. **Tích hợp vào Job Manager:**
   - Đăng ký `AO3Adapter` vào `NovelJobManager` ([`src/utils/main/importer/job-manager.js`](file:///D:/VSCode/Project/For%20Fun/Novel%20Libary/src/utils/main/importer/job-manager.js)) và hiển thị nguồn hỗ trợ trong UI Data Importer.

---

## 3. Danh mục kiểm thử nghiệm thu (Acceptance Checklist)

- [x] Nhận diện chính xác Work ID và Chapter ID từ URL chương hoặc URL tác phẩm tổng quan.
- [x] Vượt qua kiểm tra xác nhận độ tuổi (Adult Warning) tự động với cookie `view_adult=true`.
- [x] Phát hiện đầy đủ toàn bộ 19 chương của tác phẩm `https://archiveofourown.org/works/94243666/chapters/251533321`.
- [x] Tải thành công nội dung chương 1 với 21.940 ký tự văn bản sạch, lưu trữ atomic và đúng cấu trúc.
- [x] Toàn bộ test suite `tests/test-ao3-feature.js` và regression test đạt 100% PASS.
