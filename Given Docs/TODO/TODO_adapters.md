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
| **Light Novel DocLN / Hako** | `docln.net` & `ln.hako.vn` | **Hoàn tất 100%** | Native XOR Decode + Volume Tree | Giải mã `xor_shuffle`, bóc tách Volume Arc |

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

## 3. ADAPTER LIGHT NOVEL DOCLN & HAKO (`docln.net` & `ln.hako.vn`) — [HOÀN TẤT 100%]

### 3.1 Kết quả khảo sát thực tế chuyên sâu (2026-10-27)
1. **URL & Phân tích định dạng:**
   - Link tác phẩm: `https://docln.net/truyen/{series_id}-{slug}` (ví dụ: `22896`, `26233`).
   - Link chương: `https://docln.net/truyen/{series_id}-{slug}/c{chapter_id}-{chapter_slug}`.
   - Tham số Cloudflare: Có thể chứa `?__cf_chl_tk=...` $\to$ Cần làm sạch query param khi chuẩn hóa URL.
   - Nhận diện ngược: Từ Chapter URL tự động quy về Novel URL bằng regex `/truyen\/(\d+-[^\/]+)/`.
2. **Cấu trúc Volume/Arc phân cấp (Tính chất đặc thù của Light Novel):**
   - Không có danh sách chương phẳng và mã ID chương (`c296225`, `c226206`) không tăng theo thứ tự đọc.
   - Các chương được nhóm trong các thẻ `<section class="volume-list">`, mỗi Volume có tiêu đề (`.sect-title`, ví dụ: *Light Novel Vol.1*, *Web Novel*, *Ngoại truyện*).
   - *Giải pháp duyệt:* Duyệt tuần tự theo thứ tự hiển thị DOM từ trên xuống dưới (Volume 1..M, trong mỗi Volume duyệt Chapter 1..N). Gắn tiền tố Volume vào tên chương: `[{Vol_Title}] {Chapter_Title}` để người đọc dễ theo dõi.
3. **Giải mã văn bản bảo vệ Client-side (`xor_shuffle`):**
   - Đã dịch ngược thành công thuật toán từ `/scripts/app.js`: Thẻ `<div id="chapter-c-protected" data-s="xor_shuffle" data-k="{key}" data-c="[...]">`.
   - Các chunk JSON được sắp xếp theo 4 chữ số thứ tự đầu.
   - Cắt bỏ 4 ký tự đầu, giải mã base64 sang mảng bytes, thực hiện phép toán XOR với chuỗi `data-k` lặp vòng `key[r % key.length]`, giải mã UTF-8.
   - *Đột phá:* Thực hiện giải mã 100% bằng JavaScript/NodeJS thuần mà **không cần Electron Hidden Window**, thời gian xử lý chỉ ~20ms, tiết kiệm 100% RAM. Đã thử nghiệm thực tế trên Chapter 1 giải mã trọn vẹn 17.134 ký tự sạch.
4. **Tốc độ tải & Giới hạn Rate Limit:**
   - Server giới hạn ~60 req/phút. Cấu hình độ trễ mặc định $\ge 1.2$s giữa các chương trong `NovelJobManager`.
   - Kết hợp DoH Cloudflare 1.1.1.1 trong `SafeHttpClient` để bypass hoàn toàn hiện tượng chặn DNS của các ISP trong nước.

### 3.2 Tiêu chí nghiệm thu & Kết quả kiểm thử
- [x] Xây dựng class `DocLNAdapter` kế thừa `BaseAdapter` trong `src/utils/main/importer/adapters/docln.js`.
- [x] Đăng ký `DocLNAdapter` vào `NovelJobManager` trong `job-manager.js`.
- [x] Thêm domain `docln.net` vào các gợi ý hỗ trợ trong UI Data Importer.
- [x] Viết test tự động `tests/test-docln-feature.js` kiểm chứng đầy đủ 6/6 tiêu chí: Inspect Novel, Inspect Chapter URL ngược, Giải mã XOR văn bản sạch 15.000 - 19.000+ ký tự cho cả 3 tác phẩm mẫu (DocLN 22896, DocLN 26233, Hako 15056), lưu trữ manifest và xuất EPUB đạt **100% PASS**.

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
- [x] **Lõi OmniSearchService:** Đã hoàn tất module `src/utils/main/importer/omni-search.js` và IPC `novel-omni-search`. Đã bổ sung whitelist trong `preload.js` và kiểm thử tự động `tests/test-omni-search.js` + `tests/test-verify-preload-channels.js` đạt 100% PASS.
- [ ] **Tối ưu hóa & Nâng cấp tương lai (Future Enhancements):** Chức năng đang được người dùng kiểm thử thực tế. Sẵn sàng tinh chỉnh thuật toán chấm điểm, thêm bộ lọc thể loại/ngôn ngữ và điều chỉnh thứ tự ưu tiên các engine tìm kiếm dựa trên phản hồi cụ thể tiếp theo của người dùng.

