# Kế hoạch khảo sát và triển khai: Bộ trích xuất dữ liệu Wattpad (Wattpad Novel Adapter)

**Ngày tạo:** 2026-10-23  
**Cập nhật:** 2026-10-24  
**Vị trí lưu:** `Given Docs/TODO/TODO_wattpad.md`  
**Mục tiêu:** Mở rộng hệ thống Data Importer của Novel Reader để hỗ trợ trích xuất và lưu trữ offline truyện từ nền tảng **Wattpad** (`https://www.wattpad.com/`).  
**Trạng thái:** [ĐÃ HOÀN TẤT 100%] Đã triển khai `WattpadAdapter`, tích hợp `JobManager`, hỗ trợ xuất EPUB, pass toàn diện 7 bài kiểm thử (`tests/test-wattpad-feature.js`).

---

## 1. Tổng quan nền tảng Wattpad

Wattpad là một trong những mạng xã hội xuất bản và đọc truyện sáng tác, fanfiction lớn nhất thế giới, với số lượng tác phẩm tiếng Việt và quốc tế phong phú.
Khác với các trang web đọc truyện tự chế truyền thống (WordPress, Madara), Wattpad là một Single-Page Application (SPA) hiện đại chạy trên hạ tầng CDN CloudFront / Cloudflare, có hệ thống API nội bộ có cấu trúc rất rõ ràng.

### Định dạng URL hỗ trợ:
1. **URL Trang tổng quan tác phẩm (Story Landing URL):**  
   `https://www.wattpad.com/story/{story_id}-{story-slug}`  
   *Ví dụ:* `https://www.wattpad.com/story/357667843-ten-truyen-sample`
2. **URL Chương cụ thể (Chapter / Part URL):**  
   `https://www.wattpad.com/{part_id}-{chapter-slug}`  
   *Ví dụ:* `https://www.wattpad.com/1403411277-chuong-1-khoi-dau`

---

## 2. Đánh giá độ khả thi kỹ thuật (Feasibility Assessment)

### Mức độ khả thi: **RẤT CAO (85% – 90%)** đối với các tác phẩm công khai (Public Stories).

| Yếu tố | Mức độ phức tạp | Đánh giá & Giải pháp |
|---|---|---|
| **Cấu trúc dữ liệu mục lục (TOC)** | Dễ | Wattpad cung cấp endpoint REST JSON `api/v3/stories/{story_id}` mở hoàn toàn, trả về toàn bộ metadata (tiêu đề, tác giả, mô tả, ảnh bìa) và danh sách mảng `parts` (tất cả các chương) đầy đủ theo đúng thứ tự. |
| **Nội dung chương (Story Text)** | Dễ | Endpoint nội bộ `apiv2/storytext?id={part_id}` trả về trực tiếp HTML các đoạn văn `<p data-p-id="...">` sạch sẽ, không dính quảng cáo, không bị chia nhỏ thành nhiều trang web (`/page/2`). |
| **Bảo toàn tiếng Việt Unicode** | Rất tốt | Wattpad mã hóa UTF-8 chuẩn mực, hỗ trợ hoàn hảo tiếng Việt có dấu. |
| **Rào cản DNS tại Việt Nam** | Trung bình | Các nhà mạng VN (Viettel, VNPT, FPT) chặn tên miền `wattpad.com` ở tầng DNS/IP. Cần dùng DNS 1.1.1.1 / Google DNS / WARP hoặc cơ chế DNS-over-HTTPS (DoH). |
| **Tác phẩm trả phí (Paid Stories)** | Giới hạn | Một số truyện thương mại yêu cầu Wattpad Coins/Premium. Theo quy tắc cốt lõi của dự án: hệ thống phát hiện cờ `paidModel` hoặc HTTP 403/402 và **dừng lịch sự, báo rõ lý do**, không tìm cách bẻ khóa. |
| **Nội dung 18+ (Mature) / Yêu cầu đăng nhập** | Trung bình | Cần hỗ trợ nạp cookie phiên (`auth_token` hoặc `token`) nếu người dùng muốn tải truyện gắn nhãn Mature hoặc bản nháp riêng tư của họ. |

---

## 3. Kiến trúc API nội bộ của Wattpad (Đã kiểm chứng thực nghiệm)

Qua khảo sát thực nghiệm trực tiếp trên hạ tầng Wattpad, hai endpoint sau hoạt động ổn định và không yêu cầu API Key đối với truyện công khai:

### 3.1. Endpoint lấy thông tin truyện & Danh sách chương:
- **URL:** `GET https://www.wattpad.com/api/v3/stories/{story_id}`
- **Header:** `User-Agent: Mozilla/5.0 ... Chrome/124.0.0.0 Safari/537.36`
- **Dữ liệu trả về (JSON):**
  ```json
  {
    "id": 357667843,
    "title": "Tên Tác Phẩm",
    "description": "Tóm tắt truyện...",
    "cover": "https://img.wattpad.com/cover/357667843-256-k987250.jpg",
    "user": {
      "name": "TênTácGiả",
      "avatar": "..."
    },
    "completed": true,
    "numParts": 13,
    "parts": [
      {
        "id": 1403411277,
        "title": "Chương 1: Khởi đầu",
        "url": "https://www.wattpad.com/1403411277-...",
        "length": 6245,
        "draft": false
      }
    ]
  }
  ```

### 3.2. Endpoint lấy nội dung văn bản của từng chương:
- **URL:** `GET https://www.wattpad.com/apiv2/storytext?id={part_id}`
- **Header:** `User-Agent: Mozilla/5.0 ...`
- **Dữ liệu trả về (HTML text stream):**
  ```html
  <p data-p-id="259d2628507b114bb5e49e3b367ad454">Nội dung đoạn văn thứ nhất...</p>
  <p data-p-id="b1a8f...">Nội dung đoạn văn thứ hai...</p>
  ```
- **Fallback Web Scraper:** Nếu endpoint `apiv2` bị chặn hoặc thay đổi, có thể parse trực tiếp từ trang web HTML thông qua container `.story-text` hoặc các thẻ `p[data-p-id]`.

---

## 4. Kế hoạch triển khai chi tiết (Implementation Roadmap)

### Giai đoạn 1: Xây dựng module `WattpadAdapter`
1. Tạo file `src/utils/main/importer/adapters/wattpad.js` kế thừa `BaseAdapter`.
2. Phương thức `canHandle(url)`:
   - Nhận diện hostname `wattpad.com` hoặc `www.wattpad.com`.
3. Phương thức `resolveNovelUrl(url)`:
   - Nếu là Story URL: trích xuất `{story_id}` từ regex `/\/story\/(\d+)/`.
   - Nếu là Chapter URL: trích xuất `{part_id}` từ regex `/\/(\d+)-/`. Sau đó request trang web để lấy story ID từ thuộc tính `wpId` hoặc JSON cấu trúc `group.id`.
4. Phương thức `inspectNovel(url)`:
   - Gọi endpoint `https://www.wattpad.com/api/v3/stories/{story_id}`.
   - Chuẩn hóa thông tin: `title`, `author`, `cover`, `description`, `totalChapters`, `chapters` (mảng tuần tự 1..N).
   - Kiểm tra cờ `paidModel` / `mature`: Nếu truyện yêu cầu tiền tệ trả phí, cảnh báo sớm cho người dùng.
5. Phương thức `fetchChapter(url)`:
   - Trích xuất `part_id`.
   - Gọi endpoint `https://www.wattpad.com/apiv2/storytext?id={part_id}`.
   - Bóc tách văn bản sạch, chuẩn hóa các đoạn văn `<p>` và ngắt dòng, bảo lưu 100% tiếng Việt có dấu.
   - Trả về cấu trúc chuẩn: `{ id, title, charCount, paragraphCount, contentHtml }`.

### Giai đoạn 2: Tích hợp vào hệ thống Quản lý Job
1. Đăng ký `WattpadAdapter` vào danh sách adapter trong `src/utils/main/importer/job-manager.js`:
   - Đặt trước `GenericNovelAdapter` để ưu tiên bộ bóc tách chuyên dụng với tốc độ và độ chuẩn xác cao nhất.
2. Áp dụng cơ chế delay tuần tự chuẩn của Novel Reader (tối thiểu 1.2s – 1.5s/chương) để tránh kích hoạt Cloudflare rate-limit.
3. Tích hợp cơ chế tự động thử lại (auto-retry 3 lần khi gặp socket reset/hang up).

### Giai đoạn 3: Xử lý rào cản mạng tại Việt Nam & Xác thực phiên
1. Bổ sung hướng dẫn khắc phục DNS nếu người dùng tại VN gặp lỗi kết nối `ENOTFOUND` hoặc `ETIMEDOUT` (chuyển sang DNS Cloudflare 1.1.1.1 / Google DNS 8.8.8.8).
2. Tùy chọn nâng cao trong tương lai: Hỗ trợ nạp cookie `auth_token` nếu người dùng cần tải truyện gắn nhãn 18+ (Mature) mà họ có quyền đọc trên tài khoản cá nhân.

### Giai đoạn 4: Kiểm thử toàn trình (Pilot Test) & Nghiệm thu
1. Kiểm thử trích xuất 2–3 chương mẫu từ một tác phẩm tiếng Việt công khai trên Wattpad.
2. Xác minh dữ liệu:
   - Manifest hợp chuẩn `manifest.json`.
   - Các file chapter JSON tại thư mục lưu trữ người dùng đã chọn.
   - Xuất EPUB3 đọc offline trên Novel Reader với đầy đủ ảnh bìa, mục lục và dấu tiếng Việt.

---

## 5. Ràng buộc dự án & Tôn chỉ an toàn

- **Tôn chỉ bảo vệ bản quyền & Điều khoản:** Chỉ tải nội dung mà người dùng có quyền lưu để đọc offline cá nhân. Không vượt paywall (Wattpad Paid Stories), không can thiệp gian lận xu/coin. Gặp mã chặn hoặc hạn chế truy cập thì dừng và thông báo rõ ràng cho người dùng.
- **Trạng thái hành động:** Tài liệu này được tạo và lưu trữ độc lập tại thư mục gốc dự án theo đúng chỉ đạo của người dùng. Không thực hiện commit, push, hay rebuild cho đến khi có yêu cầu cụ thể tiếp theo.
