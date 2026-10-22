# Kế hoạch phát triển: Adapter Archive of Our Own (AO3)

**Tài liệu theo dõi:** `Given Docs/TODO_ao3.md`  
**Ngày lập:** 2026-10-22  
**Nguồn mục tiêu:** `archiveofourown.org` (AO3)  
**Trạng thái:** TODO / Kế hoạch tính năng mở rộng trong tương lai

---

## 1. Bối cảnh & Đường dẫn mẫu khảo sát

Người dùng yêu cầu lập kế hoạch xử lý kéo dữ liệu từ nền tảng **Archive of Our Own (AO3)** với đường dẫn mẫu:
- `https://archiveofourown.org/works/93774621/chapters/250261051`

---

## 2. Các rào cản kỹ thuật đã xác định

Qua kiểm thử thực tế trên server và mạng, đã ghi nhận 3 đặc điểm kỹ thuật trọng yếu của AO3:

### A. Tường lửa Cloudflare Bot Challenge ("Shields are up!")
- **Hiện tượng:** Khi gọi HTTP thông thường bằng Node.js (`https.get` / `node-fetch`), máy chủ Cloudflare chặn ngay lập tức với mã lỗi:
  ```http
  HTTP/1.1 403 Forbidden
  cf-mitigated: challenge
  server: cloudflare
  title: Shields are up! | Archive of Our Own
  ```
- **Nguyên nhân:** AO3 kích hoạt chế độ bảo vệ chống cào dữ liệu hàng loạt của Cloudflare (TLS Client Hello fingerprinting / Turnstile JavaScript Challenge).
- **Quy tắc dự án:** Không thực hiện hành vi bẻ khóa hay bypass trái phép bot detection.

### B. Màn hình xác nhận độ tuổi (Adult Content Warning Gate)
- Rất nhiều tác phẩm trên AO3 được gắn cờ hạn chế độ tuổi (Explicit / Mature / Not Rated).
- Khi chưa có cookie phiên xác nhận, AO3 sẽ trả về trang trung gian cảnh báo (`Adult Content Warning`) thay vì nội dung tác phẩm.
- **Giải pháp:** Cần thiết lập cookie `view_adult=true; Domain=archiveofourown.org` hoặc truyền tham số URL `?view_adult=true`.

### C. Cấu trúc URL và Đặc thù của AO3
- URL chương dạng: `/works/{work_id}/chapters/{chapter_id}`.
- URL tác phẩm tổng quan dạng: `/works/{work_id}`.
- URL mục lục định hướng: `/works/{work_id}/navigate`.
- **Đặc quyền của AO3:** AO3 hỗ trợ sẵn hai tính năng rất mạnh mẽ:
  1. **Chế độ xem toàn bộ tác phẩm:** `https://archiveofourown.org/works/{work_id}?view_full_work=true` (cho phép tải toàn bộ tất cả các chương trong 1 lượt tải duy nhất mà không cần spam request).
  2. **Tải trực tiếp định dạng EPUB:** `https://archiveofourown.org/downloads/{work_id}/{filename}.epub` (AO3 tự build sẵn file EPUB chuẩn chất lượng cao).

---

## 3. Kiến trúc giải pháp đề xuất

```mermaid
flowchart TD
    A["User nhập URL AO3"] --> B["AO3Adapter.inspectNovel()"]
    B --> C["Nhận diện Work ID: 93774621"]
    C --> D{"Kiểm tra kết nối HTTP"}
    D -- "Bị Cloudflare 403 (Shields are up)" --> E["Mở Electron Browser View / In-App Session"]
    E --> F["Hiển thị Cloudflare Check / Adult Warning cho User xác nhận 1 lần"]
    F --> G["Lưu Cookie Session (cf_clearance, view_adult) vào Electron Session"]
    G --> H["Lựa chọn phương thức nạp"]
    H -- "Phương án A (Tối ưu nhất)" --> I["Tải file EPUB gốc từ /downloads/{work_id}/..."]
    H -- "Phương án B (Chi tiết từng chương)" --> J["Tải qua view_full_work=true hoặc tuần tự từng chương với delay >= 2.0s"]
    I --> K["Nạp trực tiếp vào Thư viện Novel Reader"]
    J --> L["Lưu vào D:\\Ebook\\Novel Reader\\ao3-93774621\\ & Xuất EPUB"]
```

---

## 4. Kế hoạch triển khai chi tiết khi bắt đầu làm

### Bước 1: Xây dựng `AO3Adapter` kế thừa `BaseAdapter`
- Nhận diện URL: `canHandle(url)` kiểm tra hostname chứa `archiveofourown.org`.
- Trích xuất `workId`:
  ```javascript
  const match = url.match(/\/works\/(\d+)/);
  const workId = match ? match[1] : null;
  ```
- Tự động chuẩn hóa URL về: `https://archiveofourown.org/works/${workId}?view_adult=true`.

### Bước 2: Tích hợp Electron Session Cookie Manager
- Tận dụng `session.defaultSession` của Electron để chia sẻ cookie giữa BrowserWindow và Main Process.
- Nếu server trả về 403 (Cloudflare Challenge): Mở một cửa sổ đăng nhập/xác nhận nhỏ (kích thước gọn gàng) để người dùng vượt qua Cloudflare Challenge tự nhiên. Cookie `cf_clearance` và `view_adult` sẽ được lưu tự động vào session của Electron.

### Bước 3: Cơ chế tải kép (Dual-Mode Ingestion)
- **Chế độ EPUB Nhanh (Fast EPUB):** Gọi trực tiếp URL tải EPUB của AO3 `/downloads/${workId}/${slug}.epub`. Nạp trực tiếp vào thư viện SQLite chỉ với 1 cú click.
- **Chế độ Tuần tự (Granular Parser):** Bóc tách các thẻ `.user-content`, `.chapter.preface`, `#chapters` từ HTML sạch, lưu trữ atomic JSON vào `D:\Ebook\Novel Reader\ao3-${workId}\`.

---

## 5. Danh mục kiểm thử nghiệm thu (Acceptance Checklist)

- [ ] Nhận diện chính xác Work ID và Chapter ID từ URL mẫu `https://archiveofourown.org/works/93774621/chapters/250261051`.
- [ ] Vượt qua kiểm tra xác nhận độ tuổi (Adult Warning) tự động với cookie `view_adult=true`.
- [ ] Xử lý thân thiện khi gặp Cloudflare Challenge, không gây crash ứng dụng.
- [ ] Tải thành công toàn bộ nội dung tác phẩm với đầy đủ tác giả, tóm tắt, tag, và các chương.
- [ ] Đóng gói và lưu trữ an toàn dưới thư mục `D:\Ebook\Novel Reader\ao3-93774621\`.
