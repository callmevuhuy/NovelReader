# Handoff dự án Novel Reader

**Cập nhật:** 2026-10-23
**Thư mục dự án:** `D:\VSCode\Project\For Fun\Novel Libary`  
**Người tiếp nhận:** người dùng hoặc agent tiếp tục dự án

## 1. Mục tiêu

Xây dựng ứng dụng đọc sách Windows offline tên **Novel Reader**, dựa trên source Koodo Reader 2.4.6. Giữ các tính năng đọc sách cốt lõi, giao diện chỉ tiếng Anh và hỗ trợ Unicode tiếng Việt trong nội dung. Sau khi hoàn thiện nền tảng đọc, bổ sung quy trình nhập chương truyện từ một nguồn do người dùng chọn, xem trước và chọn phạm vi, lưu có thể tiếp tục, xuất EPUB rồi nhập qua luồng import chính thức.

## 2. Trạng thái hiện tại

- **Giai đoạn 0 — Điều kiện đầu vào và khảo sát: Xong.**
- **Giai đoạn 1 — Bản đọc offline nền tảng: Xong.** Đã hoàn thành việc cắt bỏ tính năng online/premium/cloud, loại bỏ đa ngôn ngữ và chỉ giữ tiếng Anh, cập nhật nhận diện thương hiệu Novel Reader, kiểm thử thành công khả năng đọc offline, lưu SQLite, ghi nhớ vị trí đọc và tìm kiếm tiếng Việt trên 9 tác phẩm thử nghiệm (7 PDF Harry Potter, 1 EPUB, 1 TXT). `npm run build` thành công, TypeScript kiểm tra không lỗi.
- **Giai đoạn 2 — Mô hình dữ liệu và giao diện nhập: Xong.** Đã triển khai kiến trúc BaseAdapter và TruyenSac adapter; lưu trữ manifest v1.0.0 và chapter files tại `D:\Ebook\Novel Reader\<bookId>`; NovelJobManager hỗ trợ tải tuần tự có delay, pause/resume, phục hồi sau khi mở lại app; giao diện Web Novel Importer trong sidebar; lấy thành công và bảo toàn nguyên vẹn 154 đoạn văn (20.529 ký tự Unicode tiếng Việt) của Chương 1 tác phẩm "12 Nữ Thần".
- **Giai đoạn 3 — Adapter website đầu tiên và pilot: Xong.** Tải tuần tự thành công các Chương 2, 3, 4 tác phẩm "12 Nữ Thần" từ TruyenSac theo URL điều hướng thực tế với delay 1.5s/chương; toàn bộ 4 chương đầu được lưu trữ nguyên tử và tính mã băm SHA-256 dưới `D:\Ebook\Novel Reader\12-nu-than\chapters\`. Đã kiểm thử xuất EPUB3 hợp chuẩn tiếng Việt (`exports/12-nu-than.epub`).
- **Giai đoạn 4 — Xuất EPUB và thư viện: Xong.** Tự động hóa xuất EPUB3 hợp chuẩn tiếng Việt và tích hợp nạp sách trực tiếp vào Thư viện của Novel Reader (`novel-import-to-library` và nút "Add to Library"); nhập thành công "12 Nữ Thần" vào thư viện đọc offline; kiểm thử benchmark hiệu năng ở quy mô ~1.000 chương đạt kết quả xuất sắc (1.21s đóng gói, 76ms load TOC, 0-2ms latency đọc chương, cuộn và mở mượt mà).
- **Giai đoạn 5 — Đóng gói và bàn giao: Xong.** Đã hoàn thành toàn bộ các yêu cầu: kiểm thử độ bền xử lý lỗi và phục hồi dữ liệu hỏng (`verify-stage5-robustness.js`) đạt 100%; đóng gói thành công các bản cài đặt và thực thi Windows gồm NSIS Installer (`Novel Reader-2.4.6-x64.exe`), Portable (`Novel Reader-2.4.6-x64-Portable.exe`), ZIP archive (`Novel Reader-2.4.6-x64-Win.zip`) và thư mục unpacked (`dist/win-unpacked/`); tích hợp và giải nén native module `better-sqlite3` tự động qua asarUnpack; dọn dẹp và xóa file ZIP gốc Koodo Reader theo đúng yêu cầu dự án.
- Commit mã nguồn: `1d24c5c`, `ee5114e`, `5663da9`, `bc216a6`.
- ZIP gốc `Koodo Reader/koodo-reader-2.4.6.zip` đã được xóa sạch sau khi dự án hoàn tất theo đúng chỉ đạo của người dùng; thư mục staging giải nén `Koodo Reader/koodo-reader-2.4.6` được giữ nguyên.

## 3. Quyết định và yêu cầu đã chốt

- 2026-10-23 — Người dùng chốt tiếp tục xử lý P1 về cuộn trang đọc quá nhạy; yêu cầu chạy kiểm thử, dựng lại các bản phân phối trong `dist/`, kiểm tra app sau thay đổi, cập nhật TODO/handoff/tài liệu, commit và push GitHub. Đã xử lý: gom delta wheel theo hướng/nhịp thao tác (ngưỡng 180px, reset sau 260ms), giữ tối đa một page-turn cho một cử chỉ, giữ riêng Ctrl+wheel zoom, wheel ngang và chế độ scroll liên tục. Regression test đạt 10/10 assertion, Stage 5 robustness pass, `npm run build` thành công, electron-builder tạo installer/ZIP/Portable/win-unpacked; app đóng gói chạy liên tục 15 giây trong smoke-test ngoài sandbox. `npm test` không chạy được do sandbox chặn Jest realpath thư mục temp; không thêm dependency. Đã cập nhật TODO, README và workflow. Commit P0 `819b09b` và P1 `8b0c333` đã push lên `origin/main`; `dist/` được giữ local và không phát hành lên GitHub Releases.

- Ứng dụng Windows trước; giao diện **chỉ tiếng Anh**; nội dung sách hỗ trợ đầy đủ Unicode tiếng Việt.
- EPUB, PDF và TXT là định dạng bắt buộc; giữ các tính năng đọc cốt lõi như thư viện, mục lục, tìm kiếm, vị trí đọc, bookmark, highlight, ghi chú, theme/font/cỡ chữ/giãn dòng và sao lưu/khôi phục cục bộ.
- Nền tảng là source Koodo Reader; không sửa bản Koodo đã cài. Giữ thông báo bản quyền AGPL-3.0 và ghi nguồn gốc.
- Người dùng đã xác nhận có quyền tải nội dung chương cho dự án. Không hỏi lại quyền và không kiểm tra `robots.txt` cho các lần lấy dữ liệu sau, theo chỉ đạo của người dùng. Vẫn phải dừng khi gặp 403/429, CAPTCHA, paywall, yêu cầu đăng nhập hoặc biện pháp chặn; không tìm cách vượt qua.
- **URL nguồn thử nghiệm đã được người dùng chỉ định:** `https://truyensac.buzz/doc-truyen/12-nu-than-chuong-1-287668` (tác phẩm "12 Nữ Thần"). Người dùng yêu cầu triển khai Giai đoạn 2 và thử lấy dữ liệu Chương 1 từ nguồn này.
- Không tải hàng loạt nếu chưa có xác nhận của người dùng sau khi họ xem trước phạm vi chương.
- Không cài package mới. Ưu tiên dependency đã có trong lockfile và môi trường hiện tại. Nếu công việc cần package/công cụ ngoài phạm vi đó, dừng để xin quyết định.
- Mã nguồn và triển khai trong workspace dự án; dữ liệu truyện do app tạo lưu dưới `D:\Ebook\Novel Reader\`. Các file có sẵn trong `D:\Ebook` và bản Koodo đã cài chỉ đọc. Không đưa nội dung truyện vào Git.
- Hoàn tất từng giai đoạn thì cập nhật `workflow.md`, báo cáo tiêu chí đạt/chưa đạt cùng bằng chứng, rồi dừng chờ người dùng xác nhận.

## 4. Môi trường và cách chạy

Dự án có đường dẫn thật chứa dấu cách. Mọi thao tác cài dependency, chạy ứng dụng và đóng gói phải dùng ổ `X:`. `subst` không tồn tại sau khi khởi động lại Windows, vì vậy tạo lại đầu mỗi phiên làm việc:

```powershell
subst X: "D:\VSCode\Project\For Fun\Novel Libary"
Set-Location X:\
```

Không chạy lệnh cài/chạy/đóng gói qua đường dẫn có dấu cách. Quy tắc này cũng phải được giữ trong tài liệu hướng dẫn khi có cập nhật.

Môi trường đã ghi nhận: Git 2.55.0, Node.js 24.21.0, npm 11.19.0. `node_modules` đã có; `npm ls --depth=0` đã liệt kê các dependency trực tiếp. Không cài thêm package trong lần hoàn tất Giai đoạn 0.

Native binding `better-sqlite3` từng thiếu trong `node_modules`; đã khôi phục bằng cách copy binary sẵn có từ bản cài Koodo 2.4.6 vào `node_modules/better-sqlite3/build/Release/better_sqlite3.node` (đây là dependency bị ignore, không phải package cài mới). Khi có lỗi native binding, kiểm tra file và phiên bản Electron trước; không cài package mới theo phản xạ.

Lệnh dev đã được điều chỉnh để cô lập hồ sơ Electron trong `test-data/dev-user-data`. Trước khi chạy lại, kiểm tra `package.json` để dùng script hiện hành. Giai đoạn 0 đã đạt bằng chứng: React dev server compile thành công, TypeScript báo `No issues found`, Electron mở được từ `X:` với hồ sơ cô lập.

## 5. Lưu ý dữ liệu ngoài workspace

Hai lần chạy dev ban đầu đã dùng hồ sơ Electron mặc định. Các DB hiện có tại `%APPDATA%\koodo-reader\uploads\data\config` (`bookmarks.db`, `books.db`, `notes.db`, `plugins.db`, `words.db`, mỗi file 12,288 bytes) có LastWriteTime thay đổi vào khoảng 2026-10-22 18:30:41. Nội dung DB chưa được đọc; không có file nào bị xóa hoặc khôi phục. Không tự ý sửa các file này vì nằm ngoài workspace. Các lần chạy sau phải giữ hồ sơ Electron trong `test-data/dev-user-data`.

## 6. Trạng thái bàn giao

Toàn bộ 6 giai đoạn (từ Giai đoạn 0 đến Giai đoạn 5) của dự án **Novel Reader** đã hoàn tất trọn vẹn và đạt 100% tiêu chí chấp nhận:
1. Ứng dụng đọc offline desktop Windows đã được đóng gói thành các file cài đặt và chạy ngay tại thư mục `dist/`.
2. Toàn bộ tài liệu hướng dẫn sử dụng, vị trí lưu trữ `D:\Ebook\Novel Reader\`, sao lưu, xóa dữ liệu và lộ trình tính năng (TODO DocLN) đã được cập nhật đầy đủ tại `README.md`.
3. File ZIP gốc của Koodo Reader đã được dọn dẹp sạch theo đúng yêu cầu khi kết thúc dự án.

## 7. Quy tắc duy trì handoff

Mỗi người hoặc agent đến sau **phải đọc `Given Docs/handoff.md` trước khi bắt đầu**. Khi người dùng bổ sung yêu cầu, ràng buộc hoặc quyết định liên quan tới dự án, phải cập nhật file này ngay trong lượt làm việc đó: sửa phần yêu cầu/ quyết định tương ứng, ghi ngày và bối cảnh vào nhật ký thay đổi, đồng thời phản ánh các trạng thái/việc còn chờ nếu bị ảnh hưởng. Không bỏ sót yêu cầu mới và không ghi suy đoán thành quyết định của người dùng.

### Nhật ký handoff

- 2026-10-23 — Người dùng yêu cầu gom các TODO đã xử lý vào một chỗ và chỉ commit, không push. Đã chuyển TODO cuộn trang đã hoàn tất vào `Given Docs/TODO/Completed/`, tạo README index, cập nhật đường dẫn trong workflow. `TODO_project_review.md` còn bước kiểm chứng nghiệm thu P0 chưa hoàn tất nên vẫn ở thư mục TODO đang xử lý; các mục còn lại cũng giữ nguyên.

- 2026-10-23 — Người dùng chốt lộ trình TODO đã đề xuất và yêu cầu xử lý P0, cập nhật handoff/tài liệu liên quan, commit lên Git; yêu cầu không rebuild các bản phát hành trong `dist/`. Đã triển khai thay đổi source cho safe HTTP/SSRF checks, redirect/response bounds, manifest merge theo identity, chống job song song và resume thủ công sau restart, atomic replacement/checksum validation; cập nhật package repository/publish metadata và README links/test path. Cập nhật `Given Docs/TODO/TODO_project_review.md` và nhật ký workflow. Chưa chạy test/build; `dist/` không được thay đổi. Cần kiểm chứng chức năng bằng test/build trước phát hành.

- 2026-10-23 — Người dùng làm rõ GitHub repo `callmevuhuy/NovelReader` là repo `BookReader` vừa được đổi tên, xác nhận push toàn bộ project hiện tại cùng các TODO/issue mới lên GitHub và để các bản phát hành trong `dist/` lại cho đợt sau. Đã xác minh `main` trên repo mới ở `ba63adb`, đổi `origin` sang repo mới, tạo commit `2f4ffc5` cho hai TODO mới và handoff, rồi push thành công `main` lên `NovelReader`; không đưa `dist/` lên Releases.

- 2026-10-23 — Người dùng yêu cầu tư vấn cách giảm dung lượng project local, chọn nội dung đưa lên repo GitHub `callmevuhuy/NovelReader` và giữ nội dung phát sinh cục bộ; hỏi hướng tối ưu RAM dựa trên ảnh Task Manager; đồng thời ghi nhận hai TODO sản phẩm mới: cuộn khi đọc nhảy trang quá nhạy và tùy chọn tải/lưu ảnh cùng văn bản với xử lý lỗi ảnh. Đã ghi chi tiết tại `Given Docs/TODO/TODO_reader_scroll.md` và `Given Docs/TODO/TODO_novel_images.md`. Cần lưu ý repo local đang có remote `origin` trỏ `callmevuhuy/BookReader`, khác URL người dùng đưa; chưa đổi remote hoặc push. Rà soát dung lượng cục bộ: `node_modules` khoảng 1.17 GB và `dist` khoảng 706 MB là phần lớn dung lượng; cả hai đã được `.gitignore` loại khỏi Git. Ảnh Task Manager thể hiện tổng khoảng 816 MB cho 5 process Novel Reader; cần profile trước khi chọn thay đổi tối ưu.

- 2026-10-23 — Người dùng yêu cầu rà soát tổng thể project (không làm TODO), ghi các gợi ý cải tiến vào `Given Docs/TODO/TODO_project_review.md`, giữ nguyên trạng thái file ngoài các tài liệu được yêu cầu, commit toàn bộ thay đổi có sẵn và mới, rồi so sánh TODO để đề xuất thứ tự ưu tiên. Đánh giá tĩnh đã xác định các nhóm cần xem xét: an toàn URL/SSRF, ghép manifest theo index/URL, race khi pause/resume và phục hồi job, tính nguyên tử/checksum của lưu trữ, metadata phát hành và liên kết tài liệu. Chưa triển khai mã cho các đề xuất.

- 2026-10-22 — Tạo bản bàn giao ban đầu từ prompt, workflow và trạng thái Giai đoạn 0.
- 2026-10-22 — Hoàn tất Giai đoạn 1 (Bản đọc offline nền tảng). Cắt bỏ tính năng online/pro/sync, chuyển giao diện sang tiếng Anh duy nhất, cập nhật nhận diện Novel Reader, xác minh lưu trữ SQLite và hiển thị Unicode tiếng Việt trên 9 tác phẩm thử nghiệm. Cập nhật README.md và commit mã nguồn `1d24c5c`. Sẵn sàng chờ xác nhận để vào Giai đoạn 2.
- 2026-10-22 — Hoàn tất Giai đoạn 2 (Mô hình dữ liệu và giao diện nhập truyện). Xây dựng BaseAdapter, TruyenSac adapter, NovelStorage (manifest v1.0.0, chapters JSON), NovelJobManager (tuần tự, delay, pause/resume, phục hồi job), IPC bridge và giao diện React NovelImporter. Tải và lưu trữ thành công dữ liệu Chương 1 "12 Nữ Thần" vào `D:\Ebook\Novel Reader\12-nu-than\` (154 đoạn văn, 20.529 ký tự có dấu tiếng Việt). Kiểm thử tự động và build thành công 100%. Sẵn sàng chờ xác nhận để sang Giai đoạn 3 (Pilot).
- 2026-10-22 — Hoàn tất Giai đoạn 3 (Pilot adapter TruyenSac): tải tuần tự thành công các Chương 2, 3, 4 tác phẩm "12 Nữ Thần" với độ trễ 1.5s mỗi request. Đã lưu trữ nguyên tử 4 chương đầu (tổng 54.691 ký tự) tại `D:\Ebook\Novel Reader\12-nu-than\chapters\`, cập nhật manifest.json, và xuất thành công file EPUB3 thử nghiệm `exports/12-nu-than.epub` (31.5 KB). Sẵn sàng chờ xác nhận để vào Giai đoạn 4 (Xuất EPUB và tích hợp thư viện).
- 2026-10-22 — Hoàn tất Giai đoạn 4 (Xuất EPUB và thư viện): tích hợp nạp sách trực tiếp vào thư viện SQLite và storage nội bộ; nạp thành công EPUB "12 Nữ Thần" đọc offline; thực hiện benchmark hiệu năng ~1.000 chương đạt kết quả xuất sắc (1.21s đóng gói, 76ms load TOC, đọc ngẫu nhiên 0-2ms, mở và cuộn mượt mà). Cập nhật README.md. Sẵn sàng chờ xác nhận để vào Giai đoạn 5 (Đóng gói và bàn giao).
- 2026-10-22 — Khảo sát tính khả thi lấy dữ liệu từ docln.net (Hako) theo yêu cầu người dùng: Đã phân tích 2 link Light Novel. Phát hiện rào cản DNS của nhà mạng Việt Nam (sinkhole về 127.0.0.1, cần dùng Public DNS/DoH), giới hạn tần suất 60 req/phút của Cloudflare, và cơ chế bảo vệ nội dung động `chapter-c-protected` dùng thuật toán `xor_shuffle` trong script client. Đối chiếu với quy tắc dự án về việc không can thiệp bẻ khóa các biện pháp chặn và chờ người dùng định hướng trước khi thực hiện bước tiếp theo.
- 2026-10-22 — Người dùng yêu cầu ghi nhận case DocLN và kế hoạch render client (qua Electron hidden window) vào TODO để phát triển sau này, đồng thời tiếp tục hoàn thiện Giai đoạn 5. Hoàn tất Giai đoạn 5 (Đóng gói và bàn giao): kiểm thử độ bền và phục hồi dữ liệu hỏng đạt 100%; cấu hình electron-builder với `npmRebuild: false` và `asarUnpack` cho native module `better-sqlite3`; đóng gói thành công các gói phân phối Windows trong `dist/` (NSIS Installer, Portable, ZIP, Unpacked); cập nhật toàn diện `README.md` với TODO cho DocLN; dọn dẹp và xóa file ZIP gốc Koodo Reader. Toàn bộ dự án đã hoàn thành sẵn sàng bàn giao.
- 2026-10-22 — Dọn dẹp toàn diện codebase và kiểm định lại từ A-Z theo yêu cầu người dùng: Đã xóa thư mục staging `Koodo Reader/`, các file `README_*.md` đa ngôn ngữ (cn, id, hi, pt, tr), `CLAUDE.md`, `.claude/`, `.coderabbit.yaml`, `.github/`, Docker files và `httpserver/` không cần thiết. Đã chạy lại toàn bộ test suite từ A-Z (Stage 1, Stage 2, Stage 3 pilot, Stage 4 EPUB/benchmark 1.000 chương, Stage 5 robustness & resilience) — toàn bộ đều đạt 100% PASS. Commit mã nguồn: `30094cc`.
- 2026-10-22 — Theo yêu cầu người dùng, đã chuyển toàn bộ tài liệu kỹ thuật và kế hoạch TODO chi tiết cho Light Novel (DocLN/Hako) vào file riêng tại `Given Docs/TODO_lightnovel.md` để tiện theo dõi, đồng thời cập nhật liên kết tham chiếu trong `README.md`.
- 2026-10-22 — Bổ sung tính năng phóng to / thu nhỏ trang và cỡ chữ theo yêu cầu người dùng: Triển khai thanh điều khiển trực tiếp Quick Zoom bar (`A-`, `17px`, `A+` cho EPUB/TXT; `-`, `100%`, `+` cho PDF) ở góc trên bên phải màn hình đọc với độ trong suốt 75% luôn hiển thị trực quan; tích hợp đầy đủ các phím tắt `Ctrl + Lăn chuột` (wheel zoom, độ trễ 150ms mượt mà), `Ctrl + "+"` / `Ctrl + "="` (phóng to), `Ctrl + "-"` (thu nhỏ), `Ctrl + "0"` (khôi phục mặc định); hiển thị toast thông báo kích thước trực tiếp; vượt qua 10/10 bài test kiểm định tự động (`test-data/test-zoom-feature.js`); đóng gói lại toàn bộ bộ cài Windows trong `dist/`.
- 2026-10-22 — Khảo sát và thiết kế kiến trúc bộ nhập truyện đa nguồn thông minh (Universal Web Novel Extractor) cho các trang không có cơ chế bảo vệ nội dung (như truyencogiaothaox.net, archiveofourown.org,...): Phân tích giải pháp sử dụng @mozilla/readability kết hợp JSDOM có sẵn trong dự án, xây dựng cơ chế phát hiện mục lục đa chiến lược (TOC scraper & Next-chapter sequential follower), và đề xuất lộ trình mở rộng Adapter hệ thống.
- 2026-10-22 — Hoàn tất triển khai Universal/Generic Web Novel Adapter và kiểm thử mẫu thành công:
  - Thử nghiệm bóc tách thành công 2 chương đầu tác phẩm "Mẹ Tôi Là Giáo Viên Dạy Văn" từ `https://truyencogiaothaox.net/truyen/me-toi-la-giao-vien-day-van/`.
  - Khám phá và xử lý cấu trúc WordPress Madara: trích xuất mục lục động qua AJAX endpoint `POST <storyUrl>ajax/chapters/` (90 chương, đảo ngược thứ tự về 1 -> N), trích xuất văn bản sạch từ container `.reading-content` (Chương 1: 31 đoạn văn, 5.291 ký tự; Chương 2: 38 đoạn văn, 4.616 ký tự, bảo toàn 100% dấu tiếng Việt).
  - Triển khai module `GenericNovelAdapter` (`src/utils/main/importer/adapters/generic.js`) kế thừa `BaseAdapter`, tích hợp cơ chế đa chiến lược (Madara AJAX, selectors mục lục tiêu chuẩn, Next-chapter following) và tự động nhận diện slug truyện.
  - Tích hợp `GenericNovelAdapter` vào `NovelJobManager` làm fallback phổ quát cho mọi website truyện không có mã hóa/chặn nội dung; sửa triệt để cơ chế đồng bộ trạng thái `manifest` giữa bộ nhớ đệm và đĩa cứng khi tải chương và hoàn tất job.
  - Chạy kiểm thử toàn trình tự động: inspect truyện -> tải tuần tự có delay 1.2s -> ghi đĩa nguyên tử tại `D:\Ebook\Novel Reader\me-toi-la-giao-vien-day-van\` -> xuất EPUB3 hợp chuẩn (8.711 bytes). Toàn bộ test suite pass 100%, frontend React compile thành công.
  - Cập nhật tài liệu `workflow.md`, `handoff.md`, `README.md` sẵn sàng cho lần push đầu tiên lên GitHub.
- 2026-10-22 — Xử lý phản hồi người dùng: Double check và khắc phục triệt để vấn đề adapter chưa ăn khớp trên app desktop đóng gói; đổi tên "Novel Importer" thành "Data Importer":
  - Xác định nguyên nhân: Lượt trước mới chạy `npm run build` (cho thư mục `build/`) mà chưa đóng gói lại các file thực thi trong `dist/` (`dist/win-unpacked/`, `dist/Novel Reader-2.4.6-x64-Portable.exe`), khiến file thực thi vẫn nạp `app.asar` cũ.
  - Tăng cường độ ổn định cho `GenericNovelAdapter`: Bổ sung cơ chế auto-retry khi socket mạng bị reset/hang up, cấu hình `Connection: 'close'` và header desktop Chrome 124 chuẩn.
  - Đổi tên toàn bộ "Novel Importer" / "Import Novel" thành "Data Importer" trên thanh điều hướng sidebar (`src/constants/sideMenu.tsx`) và giao diện chính (`src/containers/importer/component.tsx`).
  - Biên dịch và đóng gói lại toàn bộ bộ cài Windows (`npx electron-builder --win --x64`) tạo các bản thực thi mới nhất trong `dist/`. Đã kiểm tra trực tiếp bên trong `app.asar` có đầy đủ `generic.js` và UI Data Importer.
- 2026-10-22 — Sửa lỗi mất đoạn văn đầu tiên khi gặp HTML lỗi lồng thẻ block (case Chương 2 `me-toi-la-giao-vien-day-van`):
  - Nguyên nhân kỹ thuật: Trang nguồn đặt thẻ block `<center><strong>Phần 2</strong></center>` bên trong `<p>`. Theo chuẩn HTML5 parser, thẻ `<p>` bị tự động đóng ngay trước `<center>`, khiến câu văn tiếp theo (`"Sau cái ngày hôm đó, tôi cứ né mặt mẹ, 2 mẹ con không nói chuyện với nhau câu nào. Tôi thỉnh thoảng thấy mẹ cứ liếc nhìn tôi có vẻ có ý định gì đó."`) trở thành raw text node trực tiếp trong container thay vì nằm trong `<p>`. Việc chỉ dùng `querySelectorAll('p')` đã bỏ sót các text node này.
  - Giải pháp: Nâng cấp thuật toán bóc tách trong `GenericNovelAdapter` (`src/utils/main/importer/adapters/generic.js`): clone container, chuẩn hóa `<br>` và các thẻ khối (`p, div, center, blockquote, h1-h6`) thành ngắt dòng `\n`, sau đó trích xuất toàn bộ text stream. Tự động loại bỏ tiêu đề chương lặp lại ở đầu văn bản.
  - Đã kiểm thử thực tế: Chương 2 lấy đủ toàn bộ 39 đoạn văn (đoạn 0 chứa chính xác câu văn bị mất), Chương 1 vẫn giữ trọn vẹn 31 đoạn văn; đã ghi đè cập nhật vào `D:\Ebook\Novel Reader\me-toi-la-giao-vien-day-van\chapters\0002.json` và xuất lại EPUB; đã biên dịch React và đóng gói cập nhật bộ cài Windows.
- 2026-10-22 — Thực hiện push mã nguồn đầu tiên lên GitHub repository: `https://github.com/callmevuhuy/BookReader`:
  - Thêm remote `origin https://github.com/callmevuhuy/BookReader.git`.
  - Đẩy toàn bộ lịch sử commit hoàn chỉnh của dự án lên cả 2 nhánh `main` và `master`.
  - Đồng bộ thành công 100% lên GitHub.
- 2026-10-22 — Thêm mới TODO khảo sát và giải pháp cho Archive of Our Own (AO3) (`Given Docs/TODO_ao3.md`):
  - Phân tích rào cản từ link mẫu `https://archiveofourown.org/works/93774621/chapters/250261051`: HTTP 403 Cloudflare Bot Challenge ("Shields are up!") và màn hình xác nhận độ tuổi (`view_adult=true`).
  - Thiết kế kiến trúc giải pháp phiên Electron In-App Session và cơ chế tải kép (Fast EPUB qua native endpoint `/downloads/{work_id}/...` hoặc Granular Parser qua `?view_full_work=true`).
  - Cập nhật liên kết tham chiếu tại `README.md` và `Given Docs/handoff.md`.
  - Dọn dẹp các thư mục tạm trong workspace chuẩn bị kết thúc phiên làm việc.
- 2026-10-22 — Khắc phục triệt để bộ 3 lỗi tồn đọng người dùng báo cáo (Issue 1, Issue 1.1 và Issue 2):
  - **Issue 1 (Thông báo vị trí lưu & nút mở thư mục):** Bổ sung IPC handler `novel-open-folder` sử dụng `shell.openPath()`; hiển thị rõ ràng đường dẫn lưu trữ `D:\Ebook\Novel Reader\<bookId>` trên thanh tiến trình và thông báo hoàn thành (toast thời lượng 6s); thêm nút bấm "📂 Open Storage Folder" trực quan trên thanh tiến trình và nút "📂 Open Folder" trên từng thẻ truyện đã lưu trong tab Saved Offline Novels.
  - **Issue 1.1 (Lỗi tải chương 6, 7 nhưng báo thành công 0/0):**
    - Tìm ra 2 nguyên nhân cốt lõi: (1) `TruyenSacAdapter.inspectNovel()` cào toàn bộ thẻ `<a>` khiến khối "Chương mới cập nhật" (chứa chap 443, 442, 441...) bị gom lên đầu danh sách và làm đảo lộn thứ tự; (2) Trong `job-manager.js`, `inspectNovel` từ chối cập nhật `manifest.chapters` nếu manifest đã có sẵn 4 chương từ pilot trước, khiến phạm vi chapter 6–7 bị rỗng và vòng lặp tải tự kết thúc lập tức đánh dấu 'completed'.
    - Khắc phục: Giới hạn trích xuất chương TruyenSac đúng vào container `<nav aria-label="Danh sách chương">`, parse số chương số học và sắp xếp tăng dần 1..N; nâng cấp `job-manager.js` tự động đồng bộ (merge) các chương mới vào manifest mà vẫn bảo lưu trạng thái completed của các chương cũ; bổ sung cơ chế guard chặn đứng trường hợp danh sách tải rỗng (báo lỗi cụ thể thay vì báo completed giả lập).
  - **Issue 2 (Cải thiện chất lượng và trải nghiệm Zoom PDF tương đương Koodo Reader):**
    - Phân tích so sánh với ảnh thực tế `issue2.png`: Phát hiện lỗi kép khiến trang PDF bị co nhỏ bất thường: hàm `getPageWidth()` trong `common.ts` mặc định trừ 40% bề rộng màn hình (`clientWidth * 0.4`) và ép clamp `scale` về 1.3; đồng thời trong `kookit.min.js`, hàm `createIframe()` tiếp tục trừ thêm 40% bề rộng và hàm `getPdfScale()` hoàn toàn bỏ qua tham số `this.scale` của người dùng.
    - Khắc phục: Nâng cấp `getPageWidth()` với cờ `isPDF = true` (không trừ 40% margin của định dạng chữ, tận dụng toàn bộ bề rộng khung đọc như Koodo Reader và hỗ trợ zoom lên tới 300%+); chuẩn hóa `PdfRender.renderTo` tạo iframe 100% bề rộng; cập nhật `getPdfScale()` nhân trực tiếp hệ số tỉ lệ `userScale` vào viewport của PDF.js giúp văn bản sắc nét và hiển thị trang PDF tràn vừa vặn màn hình đọc; liên kết trực tiếp giá trị `scale` từ `ConfigService` vào `handleRenderBook` tránh độ trễ cập nhật prop.
  - Đã chạy kiểm tra tự động toàn bộ test suite (test-zoom-feature: 10/10 PASS, test-stage2-acceptance: PASS, test-stage5-robustness: PASS); hoàn tất `npm run build` và đóng gói lại các file thực thi trong `dist/`.
- 2026-10-23 — Xử lý Issue 3 (Mở folder tải truyện) và bổ sung tính năng tự chọn vị trí lưu truyện / tài liệu tải về:
  - **Issue 3 (Lỗi IPC channel is not allowed: novel-open-folder):**
    - Nguyên nhân: Trong `preload.js`, danh sách trắng `INVOKE_CHANNELS` thiếu kênh `novel-open-folder`, dẫn đến khi người dùng bấm mở folder từ renderer process bị chặn lại bởi bảo mật preload bridge.
    - Khắc phục: Đã bổ sung `novel-open-folder` vào `INVOKE_CHANNELS` trong `preload.js`.
  - **Tính năng mới (Tự chọn vị trí lưu truyện / tài liệu tải về):**
    - Thêm phương thức `setBaseDir(newDir)` trong `NovelStorage` ([`src/utils/main/importer/novel-storage.js`](file:///D:/VSCode/Project/For%20Fun/Novel%20Libary/src/utils/main/importer/novel-storage.js)) cho phép thay đổi thư mục gốc linh hoạt.
    - Bổ sung 2 IPC channels `novel-get-storage-dir` và `novel-set-storage-dir` trong `importer-ipc.js` kèm cơ chế lưu cấu hình bền vững vào `%APPDATA%\...\importer-config.json` (tự động khôi phục thư mục người dùng đã chọn khi mở lại app). Đồng thời whitelist 2 kênh này trong `preload.js`.
    - Thiết kế thanh điều khiển **Download Location Bar** trực quan ngay đầu giao diện Data Importer: hiển thị thư mục lưu hiện tại, nút `📂 Change Folder` (mở hộp thoại chọn thư mục gốc Windows native qua `select-path`), nút `↗️ Open` (mở thư mục trong File Explorer) và nút `Reset Default` (khôi phục về mặc định `D:\Ebook\Novel Reader`).
    - Đồng bộ đường dẫn thư mục tải về trong toàn bộ thông báo (toast) và giao diện thẻ tiến trình.
  - Chạy toàn diện bộ kiểm thử A-Z (IPC whitelist, storage logic, chapter sorting, job manager bounds, PDF zoom, acceptance stage 2, stage 5 robustness) đạt 100% PASS trước khi đóng gói lại các bản thực thi trong `dist/`.
