# Kế hoạch phát triển: Adapter Light Novel DocLN (Hako)

**Tài liệu theo dõi:** `Given Docs/TODO_lightnovel.md`  
**Ngày lập:** 2026-10-22  
**Nguồn mục tiêu:** `docln.net` (Cổng Light Novel - Đọc Light Novel)  
**Trạng thái:** TODO / Kế hoạch tính năng mở rộng trong tương lai

---

## 1. Bối cảnh & Các đường dẫn mẫu khảo sát

Người dùng yêu cầu khảo sát khả năng nhập dữ liệu từ 2 tác phẩm Light Novel:
1. `https://docln.net/truyen/26233-toi-da-nuoi-duong-dung-si-vo-lai-qua-tot` (Tôi Đã Nuôi Dưỡng Dũng Sĩ Vô Lại Quá Tốt)
2. `https://docln.net/truyen/22896-co-ve-nhu-cac-nu-chinh-trong-gal-game-sau-khi-tranh-duoc-bad-ending-da-doc-duoc-nhat-ky-cua-toi-va-phat-hien-ra-bi-mat-ma-toi-da-che-giau` (Có Vẻ Như Các Nữ Chính Trong Gal Game...)

---

## 2. Các rào cản kỹ thuật đã xác định

Qua kiểm thử thực tế trên mạng và máy chủ, đã ghi nhận 3 đặc điểm kỹ thuật quan trọng của `docln.net`:

### A. Rào cản phân giải tên miền (DNS Sinkholing tại Việt Nam)
- **Hiện tượng:** Hầu hết các ISP tại Việt Nam (Viettel, VNPT, FPT,...) đều cấu hình DNS sinkhole tên miền `docln.net` về địa chỉ loopback cục bộ `127.0.0.1` hoặc `::1`, dẫn đến lỗi `ECONNREFUSED` khi gọi HTTP thông thường.
- **Giải pháp:** Bắt buộc phải phân giải qua **Public DNS** (Google `8.8.8.8` / Cloudflare `1.1.1.1`) hoặc sử dụng giao thức **DNS-over-HTTPS (DoH)**.

### B. Giới hạn tần suất nghiêm ngặt (Cloudflare Rate Limit)
- Máy chủ trả về header kiểm soát lưu lượng:
  ```http
  x-ratelimit-limit: 60
  x-ratelimit-remaining: 59
  ```
- **Quy tắc:** Tối đa 60 requests/phút. Mọi adapter tải tuần tự bắt buộc phải có độ trễ lịch sự $\ge 1.5\text{s} - 2.0\text{s}$ giữa các lượt tải để tránh nhận mã lỗi `429 Too Many Requests` hoặc bị tường lửa Cloudflare kích hoạt CAPTCHA.

### C. Cơ chế bảo vệ nội dung động (Client-Side Content Protection)
- Khác với các web truyện thông thường (chứa sẵn văn bản thô trong mã nguồn HTML tĩnh), `docln.net` mã hóa toàn bộ văn bản chương:
  ```html
  <div id="chapter-c-protected" 
       data-s="xor_shuffle" 
       data-k="3aa1a5b89c1b2464" 
       data-c="[&quot;0034DTUJ...&quot;,&quot;0003XUEV...&quot;]">
  </div>
  ```
- Toàn bộ nội dung chữ bị xáo trộn (`xor_shuffle`) với khóa ngẫu nhiên `data-k`. File script `/scripts/app.js` của trang web sẽ chạy phía client trên trình duyệt để giải mã và chèn các thẻ `<p>` vào DOM khi người đọc mở trang.
- Nếu chỉ dùng HTTP fetch đơn thuần, dữ liệu lấy được chỉ là mảng chuỗi mã hóa vô nghĩa.

---

## 3. Kiến trúc giải pháp đề xuất: Electron Hidden Window Off-screen Renderer

Nhằm tuân thủ nguyên tắc dự án:
> *"Vẫn phải dừng khi gặp CAPTCHA, paywall, yêu cầu đăng nhập hoặc biện pháp chặn; không tìm cách vượt qua."*

Không thực hiện hành vi bẻ khóa / reverse engineering thuật toán xáo trộn, giải pháp tối ưu và hợp lệ nhất là **sử dụng chính môi trường trình duyệt Electron của ứng dụng**:

```mermaid
flowchart TD
    A["User nhập URL docln.net"] --> B["DocLnAdapter.inspectNovel()"]
    B --> C["Parse HTML tĩnh lấy Bìa, Tác giả, Mục lục tập/chương"]
    C --> D["JobManager bắt đầu tải tuần tự"]
    D --> E["Mở Electron Hidden BrowserWindow (show: false)"]
    E --> F["Cấu hình DNS Google/Cloudflare / DoH"]
    F --> G["Tải trang chương, cho script gốc docln giải mã tự nhiên"]
    G --> H["Trích xuất văn bản đã render từ DOM (#chapter-content p)"]
    H --> I["Đóng tab ngầm, delay >= 2.0s"]
    I --> J["Lưu trữ atomic vào D:\\Ebook\\Novel Reader\\"]
    J --> K["Đóng gói EPUB3 & Nạp vào Thư viện"]
```

---

## 4. Kế hoạch triển khai chi tiết khi bắt đầu làm

### Bước 1: Kích hoạt DNS-over-HTTPS (DoH) trong Electron Main Process
Cấu hình trong `main.js`:
```javascript
app.configureHostResolver({
  enableBuiltInResolver: true,
  secureDnsMode: 'secure',
  secureDnsServers: [
    'https://cloudflare-dns.com/dns-query',
    'https://dns.google/dns-query'
  ]
});
```

### Bước 2: Xây dựng Headless Renderer Pool
Tạo module `src/utils/main/importer/renderers/hidden-renderer.js`:
- Khởi tạo `BrowserWindow` ẩn (`show: false`, `webPreferences: { offscreen: true, images: false }`).
- Chặn tải các tài nguyên nặng không cần thiết (hình ảnh quảng cáo, analytics, video) để tiết kiệm băng thông và tăng tốc độ.
- Hàm `renderChapter(url)`:
  1. `await window.loadURL(cleanUrl, { userAgent: '...' })`
  2. Đợi phần tử `#chapter-content p` xuất hiện sau khi hàm `xor_shuffle` giải mã xong.
  3. Bóc tách danh sách văn bản tiếng Việt đã giải mã qua `window.webContents.executeJavaScript(...)`.

### Bước 3: Triển khai `DocLnAdapter`
Kế thừa từ `BaseAdapter`:
- `canHandle(url)`: nhận diện domain `docln.net`.
- `inspectNovel(url)`: bóc tách metadata từ trang truyện gốc (tên, tác giả, danh sách volume, link chương).
- `fetchChapter(url)`: gọi `hidden-renderer` để lấy nội dung chuẩn Unicode đã giải mã.

### Bước 4: Tích hợp vào quy trình xuất EPUB và thư viện
- Sử dụng sẵn hạ tầng `NovelStorage` và `EpubExporter` của Novel Reader (hỗ trợ phân chia tập theo Volume của Light Novel).
- Tích hợp nút **"Add to Library"** để nạp thẳng vào thư viện đọc offline.

---

## 5. Danh mục kiểm thử nghiệm thu (Acceptance Checklist)

- [ ] Phân giải DNS thành công qua DoH trên mạng gia đình tại Việt Nam mà không cần đổi DNS của hệ điều hành.
- [ ] Tải thành công mục lục đầy đủ của 2 tác phẩm Light Novel mẫu.
- [ ] Trích xuất văn bản tiếng Việt đầy đủ dấu, đúng cấu trúc phân đoạn từ DOM đã render.
- [ ] Tuân thủ nghiêm ngặt độ trễ $\ge 2.0$s giữa các chương, không gặp mã lỗi 429.
- [ ] Đóng gói thành công file EPUB3 chuẩn, mở đọc offline mượt mà trên Novel Reader.
