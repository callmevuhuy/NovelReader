# Bộ Chuyển Đổi Nguồn Cào Truyện (Novel Importer Adapters)

**Cập nhật:** 2026-10-24  
**Vị trí:** `Given Docs/TODO/TODO_adapters.md`  
**Mục tiêu:** Tài liệu tổng hợp kiến trúc, khảo sát và lộ trình triển khai các bộ bóc tách dữ liệu truyện trực tuyến mở rộng của Novel Reader.

---

## 🧭 BẢNG TỔNG QUAN CÁC NGUỒN CÀO (ADAPTER STATUS MATRIX)

| Nền tảng | Domain | Trạng thái | Kiến trúc kỹ thuật | Ghi chú & Rào cản |
|---|---|---|---|---|
| **TruyenSac** | `truyensac.buzz` | **Hoàn tất 100%** | Dedicated Cheerio scraper | Nguồn truyện mặc định ban đầu |
| **Generic Importer** | Đa nguồn WordPress | **Hoàn tất 100%** | WP-PageNavi, DoH 1.1.1.1 | Quét phân trang tự động, bypass DNS sinkhole |
| **AO3 (Archive of Our Own)** | `archiveofourown.org` | **Hoàn tất 100%** | REST `/navigate` TOC | Tự động vượt Adult Warning, trích xuất sạch |
| **Wattpad** | `wattpad.com` | **Hoàn tất 100%** | REST API v3 + `storytext` | Nhận diện Story/Chapter URL, chặn Paywall |
| **Smart Omni-Search** | Multi-engine Waterfall | **Hoàn tất 100%** | Wattpad → AO3 → History → Web | Tìm kiếm keyword, Confidence Scoring Top 5 |
| **Light Novel DocLN** | `docln.net` | **Hoãn / Chờ chỉ đạo** | Đề xuất Off-screen Electron | Client-side `xor_shuffle`, rate limit 60 req/phút |

---

## 1. ADAPTER ARCHIVE OF OUR OWN (AO3) — [HOÀN TẤT 100%]

### 1.1 Bối cảnh & Khảo sát thực tế
- Nền tảng: `archiveofourown.org` (Mạng xã hội fanfiction & sáng tác phi thương mại lớn nhất thế giới).
- URL kiểm chứng thực tế: `https://archiveofourown.org/works/94243666/chapters/251533321` (*Harry Potter and the Girl with the Diary* - 19 chapters).

### 1.2 Giải pháp kỹ thuật đã triển khai thành công
1. **Vượt rào cản Adult Content Warning:**
   - Tự động gắn query param `?view_adult=true` và header `Cookie: view_adult=true` trong mọi request của `AO3Adapter`.
2. **Khám phá mục lục siêu tốc qua `/navigate` (TOC Discovery):**
   - Thay vì tải từng trang hoặc bóc tách dropdown thiếu sót, `AO3Adapter` gửi request đến endpoint `https://archiveofourown.org/works/{work_id}/navigate?view_adult=true`.
   - Thu thập trọn vẹn 100% danh sách chương trong đúng 1 request (quét thành công toàn bộ 19 chương của tác phẩm mẫu).
   - Hỗ trợ fallback cho truyện 1 chương (One-shot) nếu `/navigate` không có danh sách phân đoạn.
3. **Bóc tách văn bản sạch:**
   - Trích xuất từ container `div.userstuff[role="article"]` hoặc `#chapters .userstuff`.
   - Lọc bỏ triệt để các thành phần điều hướng, kudos, share, comments.
   - Định dạng văn bản ngắt đoạn `<p>` và làm sạch qua `DOMPurify.sanitizeHtml()`.
4. **Tích hợp vào Job Manager:**
   - Đăng ký `AO3Adapter` vào `NovelJobManager` ([`src/utils/main/importer/job-manager.js`](file:///X:/src/utils/main/importer/job-manager.js)).
   - Kiểm thử tự động chuyên sâu qua [`tests/test-ao3-feature.js`](file:///X:/tests/test-ao3-feature.js) pass 100%.

### 1.3 Tiêu chí nghiệm thu
- [x] Nhận diện chính xác Work ID và Chapter ID từ URL chương hoặc URL tác phẩm tổng quan.
- [x] Vượt qua kiểm tra xác nhận độ tuổi (Adult Warning) tự động với cookie `view_adult=true`.
- [x] Phát hiện đầy đủ toàn bộ 19 chương của tác phẩm mẫu.
- [x] Tải thành công nội dung chương 1 với 21.940 ký tự văn bản sạch, lưu trữ atomic và đúng cấu trúc.

---

## 2. ADAPTER WATTPAD — [HOÀN TẤT 100%]

### 2.1 Bối cảnh & Khảo sát thực tế
- Nền tảng: `wattpad.com` (Mạng xã hội xuất bản và đọc truyện sáng tác toàn cầu).
- URL hỗ trợ:
  - Story Landing URL: `https://www.wattpad.com/story/{story_id}-{story-slug}`
  - Chapter URL: `https://www.wattpad.com/{part_id}-{chapter-slug}` hoặc `https://www.wattpad.com/{part_id}`

### 2.2 Kiến trúc API nội bộ & Giải pháp triển khai
1. **Truy vấn ngược Story ID từ Chapter URL:**
   - Khi người dùng nhập Chapter URL (`/{part_id}`), adapter gửi request tới `https://www.wattpad.com/api/v3/story_parts/{part_id}` để bóc tách trường `groupId` (chính là Story ID), sau đó lấy trọn vẹn mục lục của toàn bộ tác phẩm.
2. **Endpoint lấy TOC & Metadata (`api/v3/stories/{story_id}`):**
   - Thu nhận toàn bộ tiêu đề, tác giả, mô tả, ảnh bìa và mảng `parts` (danh sách chương theo thứ tự 1..N) chỉ trong 1 request JSON siêu tốc.
   - Bỏ qua các chương nháp (`draft: true`).
3. **Endpoint lấy nội dung văn bản (`apiv2/storytext?id={part_id}`):**
   - Trả về trực tiếp văn bản dạng các thẻ `<p data-p-id="...">`.
   - Chuẩn hóa loại bỏ toàn bộ thuộc tính `data-p-id`, làm sạch qua `DOMPurify` bảo tồn nguyên vẹn 100% tiếng Việt có dấu.
   - Có cơ chế Fallback tự động cào trang đọc nếu `apiv2` gặp sự cố.
4. **Kiểm soát bản quyền & Truyện trả phí:**
   - Tự động phát hiện cờ `paidModel` / `isPaywalled` của các truyện yêu cầu Wattpad Coins và dừng lịch sự, thông báo rõ ràng cho người dùng.
5. **Kiểm thử toàn trình:**
   - [`tests/test-wattpad-feature.js`](file:///X:/tests/test-wattpad-feature.js) pass 100% qua 7 bài test (URL matching, ID extraction, live inspect story/chapter, fetch chapter 4.917 ký tự, paywall guardrail, Job Manager integration & EPUB export).

---

## 3. ADAPTER LIGHT NOVEL DOCLN (`docln.net`) — [DỰ THẢO / HOÃN THEO CHỈ ĐẠO]

### 3.1 Vấn đề kỹ thuật đặc thù
1. **Chặn DNS tại Việt Nam:**
   - Các ISP VN chuyển hướng `docln.net` về loopback `127.0.0.1`.
   - *Giải pháp:* Kế thừa hệ thống `SafeHttpClient` của Novel Reader sử dụng Cloudflare DoH `https://cloudflare-dns.com/dns-query` (1.1.1.1) để bypass hoàn toàn sinkhole.
2. **Xáo trộn ký tự phía Client (`xor_shuffle`):**
   - Văn bản chương trong HTML gốc bị mã hóa (`<div id="chapter-c-protected" data-s="xor_shuffle" data-k="...">`). Script phía trình duyệt của trang web sẽ giải mã chuỗi này khi render DOM.
   - *Giải pháp đề xuất:* Khởi tạo một Electron Off-screen Hidden Window (`show: false, webPreferences: { offscreen: true }`), cho phép trang web tự thực thi JS giải mã DOM, sau đó lấy chuỗi `document.querySelector('#chapter-c').innerHTML` sạch sẽ.
3. **Giới hạn tần suất nghiêm ngặt (Strict Rate Limiting):**
   - Server giới hạn `x-ratelimit-limit: 60` req/phút.
   - *Giải pháp:* Cấu hình delay tuần tự bắt buộc $\ge 2.0$s giữa các chương khi kích hoạt.

### 3.2 Trạng thái hiện tại
Tạm hoãn theo chỉ đạo của người dùng. Tài liệu thiết kế sẵn sàng kích hoạt bất cứ khi nào có yêu cầu.

---

## 4. TÍNH NĂNG SMART OMNI-SEARCH (TÌM KIẾM ĐA NGUỒN THEO TỪ KHÓA) — [KẾ HOẠCH & TIẾN ĐỘ]

### 4.1 Bối cảnh & Yêu cầu từ Người dùng
- Thay vì bắt buộc người dùng phải chủ động lướt web tìm URL rồi dán vào app, ứng dụng cung cấp cơ chế **Tìm kiếm từ khóa thông minh (Smart Omni-Search)** ngay tại tab Data Importer.
- Giao diện cung cấp **2 Option** rõ ràng:
  1. **Option 1 — Nhập URL:** Dành cho trường hợp người dùng đã có sẵn link tác phẩm/chương (giữ nguyên tính năng cũ).
     - Placeholder: `"Nhập URL (Ex:https://archiveofourown.org/works/94243666/chapters/253516006"`
  2. **Option 2 — Tìm kiếm keyword:** Người dùng nhập tên truyện, tiểu thuyết, từ khóa bất kỳ.
     - Placeholder: `"Nhập tên tác phẩm( Ex: Harry Potter and the Order of the Phoenix"`

### 4.2 Kiến trúc Tìm kiếm Tuần tự (Waterfall Search Strategy)
Để đảm bảo tốc độ nhanh, tỷ lệ trúng cao và an toàn tuyệt đối trước Cloudflare/Anti-bot, hệ thống thực hiện tìm kiếm theo thứ tự ưu tiên:
1. **Ưu tiên 1 — Wattpad Search API:**
   - Endpoint: `https://www.wattpad.com/api/v3/stories?query={keyword}&limit=5`
   - Bóc tách: Title, Author, Cover, Description, Parts count, Story URL.
2. **Ưu tiên 2 — AO3 (Archive of Our Own) Scraper:**
   - Endpoint: `https://archiveofourown.org/works/search?work_search[query]={keyword}`
   - Bóc tách: Title, Author, Chapters count, Work URL.
3. **Ưu tiên 3 — Nguồn lịch sử đã từng tải (Domain History Scraper):**
   - Quét danh sách các domain mà người dùng từng tải truyện thành công (lưu trong `manifest.json` của thư mục `D:\Ebook\Novel Reader\novels\`).
   - Gửi truy vấn nội bộ: `https://{domain}/?s={keyword}` hoặc `/tim-kiem?q={keyword}`.
4. **Ưu tiên 4 — Web Search Fallback (Chỉ 1 lượt trang đầu, giới hạn số request):**
   - **Google Search (Trang 1):** Chỉ lấy kết quả trang 1 để tránh bị bot detection, bóc tách URL và tiêu đề.
   - **DuckDuckGo Lite:** Fallback qua `https://lite.duckduckgo.com/lite/` khi Google bị chặn hoặc rate limit.

### 4.3 Cơ chế Ngắt Sớm (Early Exit) & Chấm Điểm Tin Cậy (Confidence Scoring)
- **Early Exit:** Khi bất kỳ nguồn ưu tiên nào tìm thấy kết quả có độ tin cậy $\ge 0.85$ (8.5/10), hệ thống **ngắt ngay lập tức** các bước tiếp theo để tiết kiệm thời gian phản hồi (~1-2 giây).
- **Thang điểm tin cậy (Confidence Score 0.0 – 1.0):**
  - $\ge 0.8$: **Xanh lá** (Rất tin cậy, tên truyện khớp cao, có mục lục rõ ràng).
  - $0.5 - 0.79$: **Vàng** (Khớp một phần, từ khóa tương đồng).
  - $< 0.5$: **Xám** (Độ tin cậy thấp).
  - **Cảnh báo đặc biệt:** Nếu toàn bộ Top 5 kết quả đều có độ tin cậy $< 0.5$, hệ thống hiển thị thông báo/banner cảnh báo để người dùng kiểm tra kỹ hoặc nhập trực tiếp URL chính xác.

### 4.4 Trạng thái triển khai
- [x] **Issue 1 (Đổi placeholder & Toggle 2 Option trong Data Importer):** Đã hoàn tất cả UI switch, placeholder URL và keyword theo đúng mẫu chuẩn.
- [x] **Issue 2 (Fix tên Koodo Reader -> Novel Reader trên Window Title & Tab):** Đã sửa triệt để trong `main.js`, `src/containers/viewer/component.tsx`, `src/pages/reader/component.tsx`, `src/components/emptyCover/index.tsx`.
- [x] **Lõi OmniSearchService:** Đã hoàn tất module `src/utils/main/importer/omni-search.js` và IPC `novel-omni-search`. Kiểm thử tự động `tests/test-omni-search.js` đạt 100% PASS.

