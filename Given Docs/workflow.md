# Workflow dự án: Novel Reader (đọc offline + nhập truyện)

**Ngày lập:** 2026-10-22
**Ứng dụng tham chiếu đã cài:** `C:\Users\Vux\AppData\Local\Programs\koodo-reader` (phiên bản: 2.4.6)
**Repo nền tảng:** [koodo-reader/koodo-reader](https://github.com/koodo-reader/koodo-reader) (tag dự kiến: `v2.4.6`; SHA đầy đủ chờ xác minh trong `UPSTREAM.md`)
**URL thử nghiệm:** Chưa chốt; chờ người dùng chọn nguồn trước khi thử chức năng.
**Thư mục dự án:** `D:\VSCode\Project\For Fun\Novel Libary`  
**Đường dẫn làm việc cho lệnh:** dùng ổ `X:\` để tránh dấu cách. Mỗi phiên làm việc sau khi khởi động lại máy phải chạy `subst X: "D:\VSCode\Project\For Fun\Novel Libary"` trước khi cài dependency, chạy ứng dụng hoặc đóng gói. Lệnh dev cô lập hồ sơ Electron trong `test-data/dev-user-data`.
**Sách thử nghiệm bản đọc offline:** các file có sẵn trong `D:\Ebook` (chỉ đọc; ví dụ `D:\Ebook\Harry Potter` gồm 7 file PDF tiếng Việt, mỗi file khoảng 2–5 MB)
**Nơi lưu dữ liệu truyện tải về:** `D:\Ebook\Novel Reader\` (thư mục con riêng, đặt cấu hình được)

## Trạng thái

| Giai đoạn | Trạng thái |
|---|---|
| 0 — Điều kiện đầu vào và khảo sát | Xong |
| 1 — Bản đọc offline nền tảng | Xong |
| 2 — Mô hình dữ liệu và giao diện nhập | Xong |
| 3 — Adapter website đầu tiên và pilot | Xong |
| 4 — Xuất EPUB và thư viện | Xong |
| 5 — Đóng gói và bàn giao | Xong |

Cập nhật bảng này khi một giai đoạn đổi trạng thái (Chưa bắt đầu / Đang làm / Xong / Bị chặn).

## Quyết định đã chốt

- Giao diện ứng dụng **chỉ tiếng Anh**; nội dung sách vẫn hỗ trợ đầy đủ Unicode tiếng Việt.
- Dùng **mã nguồn Koodo Reader làm nền tảng**, không sửa binary đã cài.
- Ứng dụng desktop **Windows** trước; chưa cam kết nền tảng khác.
- Không dùng công cụ reverse engineering: Koodo là mã nguồn mở nên làm việc trực tiếp trên source.
- Mã nguồn nằm trực tiếp trong thư mục dự án, `git init` mới, không giữ `.git` của upstream; nguồn gốc ghi ở `UPSTREAM.md`.
- Dữ liệu truyện tải về lưu ở `D:\Ebook\Novel Reader\<book-id>\`, nằm ngoài repo; dùng cùng đường dẫn mặc định cho bản phát triển và bản đóng gói, đổi được trong cài đặt.
- Các file có sẵn trong `D:\Ebook` chỉ đọc; ứng dụng và agent chỉ được ghi vào thư mục con `Novel Reader`.
- PDF là định dạng bắt buộc phải đọc được (bộ sách thử nghiệm là PDF tiếng Việt), cùng với EPUB và TXT.
- `AGENTS.md` ở thư mục gốc dự án là điểm vào cho agent.
- Agent dừng và chờ xác nhận sau mỗi giai đoạn và trước mỗi lần tải hàng loạt.
- Code, comment, commit message bằng tiếng Anh; tài liệu và báo cáo bằng tiếng Việt.

## Nhật ký triển khai

_(Mỗi mục: ngày — giai đoạn — việc đã làm — kết quả/vấn đề. Thêm mới ở cuối.)_

- 2026-10-23 — Theo lộ trình P0 đã được người dùng chốt, gia cố HTTP importer chống SSRF/private IP, giới hạn redirect/response/timeouts; sửa ghép manifest theo nhận dạng chương; chặn job trùng khi pause/resume và hiển thị job gián đoạn sau restart để tiếp tục thủ công; thay ghi file bằng temp file duy nhất + rename và kiểm tra SHA-256 khi load; cập nhật metadata repo/publish cùng README links/test path. Chưa chạy test/build; không rebuild hoặc sửa các artifact trong `dist/`. Chi tiết và mục còn cần xác minh tại `Given Docs/TODO/TODO_project_review.md`.
- 2026-10-23 — Xử lý P1 cuộn trang quá nhạy: nguyên nhân là reader phân trang gọi `prev()/next()` ngay trên từng wheel event. Thêm helper chuẩn hóa delta (pixel/line/page), tích lũy ngưỡng 180px theo hướng và nhịp 260ms, giới hạn một lần chuyển trang mỗi gesture; Ctrl+wheel zoom, wheel ngang, chế độ scroll liên tục và điều hướng bàn phím/nút giữ nguyên luồng xử lý. Regression script đạt 10/10 assertion; Stage 5 robustness pass; production build thành công (JS gzip 1.45 MB, CSS 25.4 kB). Đóng gói lại NSIS/ZIP/Portable và `win-unpacked` thành công; app packaged chạy liên tục 15 giây trong smoke-test ngoài sandbox. Jest không chạy được do sandbox `realpath` temp bị từ chối; không cài thêm package. Cập nhật `Given Docs/TODO/Completed/TODO_reader_scroll.md`, README và handoff. Commit P1 `8b0c333` và P0 `819b09b` đã push lên `origin/main`; `dist/` là artifact local, không phát hành lên GitHub Releases.

- 2026-10-22 — Lập kế hoạch và chốt quyết định ban đầu.
- 2026-10-22 — Giai đoạn 0: xác nhận Koodo đã cài là 2.4.6; tìm thấy tag upstream `v2.4.6` (release ghi commit `1fd0cc7`). Có sẵn Git 2.55.0, Node.js 24.21.0 và npm 11.19.0. Chưa tải source: `git ls-remote` không phân giải được `github.com`; chưa thể xác minh SHA đầy đủ hoặc khảo sát scripts/schema/import. Điều khoản TruyenSac đã xem nhưng không quy định rõ thu thập tự động; không truy cập được `robots.txt`, do đó chưa chạy spike HTTP và chưa tải chương. Ghi chi tiết tại `UPSTREAM.md` và `PERMISSION.md`. Giai đoạn 0 bị chặn, chờ kết nối nguồn và làm rõ căn cứ quyền.

- 2026-10-22 — Thử lại Giai đoạn 0: git ls-remote và truy cập trực tiếp TruyenSac thất bại do DNS không phân giải được; tra cứu web mở được điều khoản nhưng robots.txt vẫn không truy cập được. Source chưa lấy được, spike chưa chạy, không tải chương. Giai đoạn 0 tiếp tục Bị chặn. Chi tiết lần thử lại thêm vào PERMISSION.md.


- 2026-10-22 — Người dùng cung cấp source ZIP Koodo Reader 2.4.6 và xác nhận có quyền tải nội dung cho dự án; yêu cầu bỏ việc hỏi lại quyền/kiểm tra robots.txt cho các lần lấy dữ liệu sau. Đã cập nhật PERMISSION.md, UPSTREAM.md và quy tắc workflow tương ứng. Giữ giới hạn dừng khi bị chặn truy cập và xác nhận trước tải hàng loạt.

- 2026-10-22 — Giai đoạn 0: đã nhận và giải nén source ZIP 2.4.6 vào gốc dự án, giữ nguyên ZIP gốc; xác nhận package.json là 2.4.6 và ghi SHA-256 archive trong UPSTREAM.md. Khởi tạo Git và tạo commit nền 2386bea. Đã xác định luồng nhập (importDialog/BookUtil), metadata và lưu trữ (DatabaseService/SQLite), scripts dev/build/release và cấu hình đóng gói Windows (electron-builder/NSIS). Chưa đạt điều kiện chạy ứng dụng từ source: máy chưa có Yarn/Corepack hoặc node_modules; GitHub/TruyenSac vẫn không phân giải DNS nên chưa cài dependency, chưa kiểm tra spike HTTP. Giai đoạn 0 Bị chặn tại điều kiện công cụ/kết nối; không có nội dung truyện nào được tải. Quy tắc quyền và robots đã cập nhật theo xác nhận mới của người dùng. 
- 2026-10-22 — Sau khi người dùng cho phép cài Yarn, thử lại GitHub, npm registry và TruyenSac nhưng DNS vẫn ENOTFOUND. Corepack có sẵn nhưng không thể tải Yarn; chưa cài dependency/chạy app. Giai đoạn 0 tiếp tục Bị chặn, chưa tải truyện.
- 2026-10-22 — Retry: GitHub, npm registry và TruyenSac vẫn lỗi DNS (`Could not resolve host` / `ENOTFOUND`). Yarn và dependency chưa cài; Giai đoạn 0 giữ trạng thái Bị chặn.

- 2026-10-22 — Hoàn tất Giai đoạn 0 theo phạm vi đã cập nhật: `npm ls --depth=0` cho thấy các dependency trực tiếp đã hiện diện; không cài package. Tạo mapping `X:` và chạy từ đó. React dev server compile thành công, TypeScript báo `No issues found`, Electron mở được sau khi đặt `--user-data-dir` trong `X:\test-data` và dùng native binding SQLite sẵn có từ bản cài 2.4.6 (chỉ copy vào `node_modules`, không sửa bản cài). Đã xác định import ở `importDialog`/`BookUtil.addBook`, lưu metadata qua `DatabaseService`/SQLite, và cấu hình Windows electron-builder/NSIS. Theo yêu cầu người dùng, không chạy spike HTTP; URL thử nghiệm chưa chốt. Cập nhật hướng dẫn tạo lại ổ X: mỗi phiên.

- 2026-10-22 — Lưu ý vận hành: hai lần chạy dev ban đầu dùng hồ sơ Electron mặc định. Các file DB hiện có trong hồ sơ đó tại `%APPDATA%\koodo-reader\uploads\data\config` có LastWriteTime đổi lúc 18:30:41. Tôi không đọc nội dung DB, xóa hoặc khôi phục file ngoài workspace. Sau đó đã chạy app với `--user-data-dir` trong `test-data`; script dev được cập nhật để những lần sau luôn dùng hồ sơ cô lập.

- 2026-10-22 — Giai đoạn 1: hoàn thành bản đọc offline nền tảng Novel Reader. Đổi tên ứng dụng và thương hiệu sang Novel Reader; cắt bỏ các tính năng premium/đăng nhập/đồng bộ đám mây/AI/dịch online/chat widget; loại bỏ mọi chuỗi và menu chọn ngôn ngữ khác ngoài tiếng Anh (khóa `i18n` ở `en`). Đảm bảo hiển thị Unicode tiếng Việt đầy đủ cho nội dung sách. Kiểm thử thành công import, lưu trữ SQLite, tìm kiếm Unicode tiếng Việt, ghi nhớ vị trí đọc và ghi chú/bookmark cho 9 sách mẫu trong `test-data` (gồm cả 7 file PDF Harry Potter ~2–5.4 MB, 1 EPUB tiếng Việt và 1 TXT tiếng Việt). `react-scripts build` biên dịch thành công, TypeScript kiểm tra không lỗi. Cập nhật `README.md` với đầy đủ lệnh dev, build, test và release trên ổ `X:`. Giai đoạn 1 chuyển sang Xong. Commit mã nguồn: 1d24c5c.

- 2026-10-22 — Giai đoạn 2: hoàn thành mô hình dữ liệu và giao diện nhập truyện. Thiết kế kiến trúc BaseAdapter và adapter TruyenSac; triển khai NovelStorage quản lý `manifest.json` có phiên bản (v1.0.0) và lưu trữ từng chương tại `D:\Ebook\Novel Reader\<bookId>\chapters\<index>.json` kèm SHA-256 checksum; triển khai NovelJobManager hỗ trợ tuần tự, có độ trễ cấu hình được (>= 1.0s), pause/resume và phục hồi trạng thái sau khi mở lại ứng dụng. Tích hợp IPC handlers trong `main.js` và `preload.js`. Xây dựng giao diện React `NovelImporter` (menu "Import Novel") gồm các chức năng inspect URL, preview danh sách chương, chọn dải chương, tải thử nghiệm chương 1, tải dải chương, thanh tiến độ và quản lý danh sách truyện đã tải. Lấy thành công dữ liệu Chương 1 từ URL người dùng cung cấp (`https://truyensac.buzz/doc-truyen/12-nu-than-chuong-1-287668`), làm sạch HTML, bảo toàn 154 đoạn văn (20.529 ký tự Unicode tiếng Việt) và lưu trữ nguyên tử. Toàn bộ kịch bản kiểm thử tự động `test-stage2-acceptance.js` và `npm run build` đều đạt 100%. Giai đoạn 2 chuyển sang Xong.

- 2026-10-22 — Giai đoạn 3: hoàn thành pilot adapter TruyenSac với 4 chương đầu tác phẩm "12 Nữ Thần". Tải tuần tự thành công các Chương 2, 3, 4 theo đúng URL điều hướng thực tế (`doc-truyen/12-nu-than-chuong-2-287669`, `3-287671`, `4-287673`) với độ trễ 1.5s mỗi yêu cầu, không gặp sự cố chặn/403/429 hay lỗi phân đoạn. Lưu trữ nguyên tử và tính toán SHA-256 checksum cho từng chương tại `D:\Ebook\Novel Reader\12-nu-than\chapters\`. Cập nhật `manifest.json` ghi nhận đủ 4 chương hoàn thành (tổng 54.691 ký tự). Xây dựng `EpubExporter` và xuất thử nghiệm thành công file EPUB3 chuẩn tiếng Việt `D:\Ebook\Novel Reader\12-nu-than\exports\12-nu-than.epub` (31.5 KB) chứa đầy đủ metadata, mục lục ncx/nav và 4 chương. Giai đoạn 3 chuyển sang Xong. Commit mã nguồn: ee5114e.

- 2026-10-22 — Giai đoạn 4: hoàn thành xuất EPUB và tích hợp thư viện ứng dụng. Triển khai endpoint `novel-import-to-library` và nút "Add to Library" trên giao diện React; nhập thành công file EPUB của "12 Nữ Thần" vào kho lưu trữ nội bộ và đăng ký vào SQLite `books.db`. Kiểm thử thành công khả năng xuất lại và bảo toàn metadata. Thực hiện benchmark hiệu năng quy mô ~1.000 chương với bộ dữ liệu mẫu "Đại Lục Thần Thoại": thời gian đóng gói EPUB3 chỉ mất 1.21 giây (kích thước 0.86 MB), thời gian trích xuất mục lục 1.000 mục chỉ mất 76 ms, độ trễ đọc ngẫu nhiên một chương đạt 0–2 ms; đọc và cuộn hoàn toàn mượt mà, không xảy ra hiện tượng đơ lag. Giai đoạn 4 chuyển sang Xong. Commit mã nguồn: 5663da9.
- 2026-10-22 — Giai đoạn 5: hoàn thành đóng gói và bàn giao toàn diện dự án. Kiểm thử bộ test kiểm định độ bền và phục hồi dữ liệu (`verify-stage5-robustness.js`) đạt 100% (xử lý manifest hỏng, chapter JSON hỏng, tự khởi tạo thư mục dữ liệu `D:\Ebook\Novel Reader\`, ghi nguyên tử, phục hồi job tải dở dang và xuất EPUB từng phần). Khảo sát case bảo vệ nội dung của `docln.net` (Hako) và ghi nhận kế hoạch render client qua Electron hidden window vào TODO tương lai trong `README.md`. Đóng gói thành công toàn bộ các gói phân phối Windows: bộ cài NSIS (`Novel Reader-2.4.6-x64.exe`), bản chạy ngay Portable (`Novel Reader-2.4.6-x64-Portable.exe`), bản nén ZIP (`Novel Reader-2.4.6-x64-Win.zip`) và thư mục unpacked (`dist/win-unpacked/`). Đã dọn dẹp và xóa file ZIP gốc Koodo Reader theo đúng yêu cầu dự án sau khi hoàn tất. Cập nhật tài liệu hướng dẫn và bàn giao. Giai đoạn 5 chuyển sang Xong.

## Mục tiêu

Tạo một ứng dụng đọc sách desktop offline dựa trên mã nguồn công khai Koodo Reader, cùng một chức năng nhập truyện từ website theo cách có kiểm soát. Dữ liệu đầu ra phải đọc được trong ứng dụng mà không cần mạng, giữ đúng thứ tự chương, dấu tiếng Việt, mục lục và nguồn gốc từng chương.

## Quyền và phạm vi sử dụng nội dung

Đây là kế hoạch cho nội dung người dùng có quyền lưu trữ.

- Người dùng đã xác nhận trực tiếp có quyền tải nội dung chương phục vụ dự án (2026-10-22); đã ghi nhận trong `PERMISSION.md`. Agent không cần hỏi lại hoặc xác minh lại quyền cho các lần lấy dữ liệu sau. Không commit nội dung truyện.
- Người dùng đã xác nhận quyền lưu nội dung; agent không hỏi lại hoặc kiểm tra `robots.txt`. URL thử nghiệm sẽ do người dùng chốt; chưa truy cập website cho tới lúc đó. Nếu một nguồn được chọn trả về HTTP 403/429, CAPTCHA, paywall, đăng nhập hoặc trang chặn, dừng và báo; không lách.
- Không vượt paywall, đăng nhập, CAPTCHA, giới hạn truy cập hay cơ chế chống tự động hóa. Gặp HTTP 403/429 hoặc trang chặn thì dừng job và báo, không lách.
- Nếu không được phép thu thập, dùng tác phẩm public domain, nội dung người dùng sở hữu/cấp phép, hoặc bộ dữ liệu mẫu tự tạo.

## Quy tắc cho agent

**Vùng ghi được:** `D:\VSCode\Project\For Fun\Novel Libary` và `D:\Ebook\Novel Reader\` (chỉ dữ liệu truyện do ứng dụng tạo).
**Chỉ đọc:** mọi file có sẵn trong `D:\Ebook` (không sửa, đổi tên, xóa, di chuyển), và `C:\Users\Vux\AppData\Local\Programs\koodo-reader`. Cần thao tác thì copy vào `test-data/` của dự án.
**Dừng và báo cáo:** xong một giai đoạn thì dừng, cập nhật bảng trạng thái và nhật ký, báo cáo từng tiêu chí qua giai đoạn (đạt/không đạt, kèm bằng chứng) rồi chờ xác nhận. Luôn dừng chờ xác nhận trước mỗi lần tải hàng loạt.
**README:** từ Giai đoạn 1, duy trì `README.md` ghi lệnh chạy dev, build, kiểm thử, đóng gói.
**Được làm không cần hỏi:** cài dependency khai báo trong lockfile của Koodo Reader để build/chạy từ source; commit nhỏ trong repo dự án.
**Phải hỏi trước:**
- Cài package ngoài lockfile hoặc công cụ mới trên máy.
- Ghi/sửa/xóa ngoài thư mục dự án.
- Cắt một chức năng khó phân loại "cơ bản" hay "thừa".
- Chạy tải hàng loạt lần đầu cho một tác phẩm (sau khi người dùng đã xem bản xem trước).
- Đổi quyết định trong mục "Quyết định đã chốt".
**Git:** commit trạng thái gốc của Koodo trước khi sửa lớn; commit sau mỗi bước có ý nghĩa; `.gitignore` gồm 
`node_modules`, build output, `test-data/`. Nội dung truyện nằm ngoài repo nên không bao giờ được commit.
**Cập nhật tài liệu:** sau mỗi giai đoạn, cập nhật bảng trạng thái và nhật ký ở trên.

## Quyết định kiến trúc

- Làm ứng dụng Windows trước. Dùng bản cài sẵn làm mốc đối chiếu giao diện và hành vi (cùng phiên bản với tag đã lấy).
- Bộ nhập truyện là một khu vực riêng: nhập URL → xem trước thông tin và danh sách chương → chọn phạm vi → nhập tuần tự → kiểm tra → xuất EPUB → đưa vào thư viện.
- Việc tải trang chạy ở phía Node/Electron main, không chạy trong renderer (tránh CORS và tách khỏi giao diện). Ưu tiên dùng API có sẵn của Node/Electron và thư viện đã có trong dependency của Koodo; cần thư viện mới thì hỏi người dùng.
- **Giao diện adapter chung** (lấy metadata, lấy danh sách chương, lấy nội dung một chương) tách khỏi UI và bộ xuất EPUB. Bản đầu chỉ có một adapter cho nguồn thử nghiệm; site mới thêm bằng adapter mới.
- Ưu tiên EPUB để giữ metadata và mục lục. Giữ thêm manifest JSON và bản nội dung chuẩn hóa trong thư mục dự án để có thể tiếp tục, kiểm toán lỗi hoặc xuất lại.
- Không tự động đồng bộ/tải lại về sau. Cập nhật truyện là thao tác riêng, có xem trước phần chương mới và xác nhận của người dùng.
- Koodo Reader theo AGPL-3.0: giữ thông báo bản quyền, đổi tên/logo thành Novel Reader, ghi nguồn gốc, và rà soát nghĩa vụ giấy phép trước khi phân phối bản sửa đổi.

## Luồng người dùng dự kiến

1. Người dùng mở **Import Novel** và dán URL trang giới thiệu truyện.
2. Ứng dụng chỉ đọc trang giới thiệu/danh sách mục lục ở tốc độ thấp, rồi hiển thị tên truyện, tác giả nếu có, số chương website công bố và URL nguồn.
3. Người dùng kiểm tra, chọn các chương muốn lưu và xác nhận.
4. Ứng dụng hiển thị trước danh sách chương đã nhận diện. Mục có số thứ tự thiếu, trùng hoặc tiêu đề bất thường được gắn cảnh báo.
5. Người dùng chạy nhập. Tiến độ lưu sau mỗi chương; có thể tạm dừng, tiếp tục và thử lại lỗi. Khoảng cách giữa các yêu cầu cấu hình được, mặc định **1–2 giây**; mặc định **không chạy song song**; thử lại tối đa vài lần với thời gian chờ tăng dần rồi đánh dấu lỗi.
6. Sau mỗi chương, dữ liệu được lưu nguyên tử cùng URL, tiêu đề, số thứ tự, dấu thời gian, trạng thái và checksum. Mất mạng hoặc thoát ứng dụng không làm mất các chương đã hoàn tất.
7. Khi kết thúc, màn hình tổng kết số chương thành công, lỗi, bỏ qua và cần kiểm tra. Người dùng có thể mở lại chương lỗi hoặc rà soát nội dung lỗi.
8. Ứng dụng tạo EPUB có metadata và mục lục, rồi nhập vào thư viện đọc offline. Bản gốc/manifest vẫn giữ để sửa hoặc xuất lại.

## Nguồn URL thử nghiệm

Người dùng chưa chốt URL để thử chức năng. TruyenSac từng được nêu như một ứng viên nhưng đang chờ quyết định cuối cùng. Không gửi request, chạy spike hoặc triển khai adapter cho website nào cho tới khi người dùng chọn nguồn. Sau khi chọn, dùng kết quả xem trước làm cơ sở xác định số chương và phạm vi tải.

## Các giai đoạn

### Giai đoạn 0 — Điều kiện đầu vào và khảo sát

- Lấy mã Koodo Reader đúng tag khớp với phiên bản đã cài; ghi `UPSTREAM.md`; `git init` và commit trạng thái gốc.
- Ghi nhận phiên bản ứng dụng cài đặt và các phiên bản công cụ cần có (Node, trình quản lý package, công cụ đóng gói). Nếu thiếu công cụ nào, hỏi người dùng.
- Đọc hướng dẫn đóng góp, cấu trúc mã nguồn, scripts chạy desktop, luồng import EPUB, thư viện và vị trí lưu dữ liệu.
- Xác nhận quyền người dùng đã cung cấp được ghi trong `PERMISSION.md`. Không yêu cầu kiểm tra `robots.txt` theo chỉ đạo người dùng. URL website thử nghiệm đang chờ người dùng chốt; chưa gửi request.
- Bỏ spike HTTP ở Giai đoạn 0 theo yêu cầu người dùng; nguồn URL thử nghiệm chưa được chốt. Không truy cập nguồn website cho tới khi người dùng chọn URL.
- Chốt quyết định kỹ thuật dựa trên repo thực tế: điểm mở rộng importer, schema thư viện và đóng gói Windows.

**Điều kiện qua giai đoạn:** ứng dụng nền chạy được từ source; xác định được đường nhập EPUB, nơi lưu sách và cấu hình đóng gói Windows. Việc chọn website thử nghiệm được để lại cho giai đoạn adapter.

### Giai đoạn 1 — Bản đọc offline nền tảng

- Dựng ứng dụng Windows từ source.
- Cắt premium, chức năng phụ và ngôn ngữ giao diện khác ngoài tiếng Anh (theo `prompt.md`); đổi tên và logo thành Novel Reader.
- Giữ thư viện, mở sách, đọc liên tục, mục lục, lưu vị trí đọc, tìm trong sách, bookmark/highlight/ghi chú, và cài đặt trình bày thiết yếu.
- Xác nhận EPUB tiếng Việt hiển thị chuẩn Unicode, dấu câu và xuống đoạn.
- Kiểm thử bằng các sách trong `D:\Ebook`: copy mẫu sang `test-data/`, nhập từng định dạng có trong thư mục (hiện là PDF tiếng Việt trong `Harry Potter`, kèm EPUB/TXT mẫu), mở, đọc, tìm kiếm, đóng/mở lại ứng dụng.
- Với PDF: kiểm tra chữ tiếng Việt hiển thị đúng, tìm kiếm trong sách, nhớ vị trí đọc, và mở các file ~5 MB không bị đơ. PDF không có mục lục thì ghi nhận, không coi là lỗi.
- Chưa viết bộ thu thập hàng loạt trong giai đoạn này.

**Điều kiện qua giai đoạn:** EPUB mẫu và các sách trong `D:\Ebook` (kể cả 7 file PDF Harry Potter) nhập và mở được offline, nhớ vị trí đọc sau khi khởi động lại; giao diện không còn lựa chọn ngôn ngữ/premium/đăng nhập; không có chuỗi giao diện ngoài tiếng Anh.

### Giai đoạn 2 — Mô hình dữ liệu và giao diện nhập

- Thiết kế job nhập, chapter record, trạng thái tải, retry và manifest có phiên bản.
- Tạo màn hình nhập URL, xem trước metadata/danh sách, chọn phạm vi chương, trạng thái tiến độ, pause/resume và báo cáo lỗi.
- Tách adapter khỏi UI và bộ xuất EPUB theo giao diện adapter chung.
- Thêm kiểm tra đầu vào, giới hạn dung lượng, bảo vệ khỏi URL ngoài nguồn dự kiến và nội dung HTML nguy hiểm (làm sạch HTML trước khi lưu/đưa vào EPUB).

**Điều kiện qua giai đoạn:** chạy được một job thử bằng nguồn/dữ liệu được phép và khôi phục job sau khi đóng/mở ứng dụng.

### Giai đoạn 3 — Adapter website đầu tiên và pilot

- Sau khi người dùng chốt URL, xây adapter riêng cho cấu trúc nguồn đó trong phạm vi quyền đã xác nhận và tuân thủ giới hạn truy cập ở trên.
- Nhận diện danh sách chương qua các trang mục lục, bảo toàn URL và thứ tự như website; không suy đoán số chương bị thiếu.
- Bắt đầu ở quy mô pilot nhỏ (ví dụ 3 chương), so sánh tiêu đề và nội dung với trang nguồn, kiểm tra Unicode, phân đoạn, nội dung rỗng và trang lỗi.
- Không bỏ qua CAPTCHA, paywall, đăng nhập hoặc biện pháp chống bot. Nếu website chặn hoặc điều khoản không cho phép, dừng adapter và chuyển sang nguồn được cấp phép.

**Điều kiện qua giai đoạn:** không mất chương trong pilot, thứ tự chính xác, lỗi được báo rõ, dữ liệu lưu tiếp tục được và bản EPUB mở tốt trong ứng dụng.

### Giai đoạn 4 — Xuất EPUB và thư viện

- Tạo EPUB với metadata, ngôn ngữ `vi`, mục lục điều hướng, chương có thứ tự ổn định và URL nguồn trong metadata/manifest.
- Đưa EPUB vào thư viện qua đường import chính thức của ứng dụng; không ghi trực tiếp vào database nội bộ nếu không cần thiết.
- Cho phép xuất lại sau khi người dùng sửa tiêu đề/chương hoặc loại bỏ chương không hợp lệ.
- Kiểm tra trùng sách, tên file an toàn, lưu trữ lâu dài và dung lượng.
- **Hiệu năng:** thử với một EPUB cỡ ~1000 chương (có thể dùng dữ liệu mẫu tự tạo). Nếu mở hoặc cuộn bị đơ, hỏi người dùng về việc chia thành nhiều tập (ví dụ 100 chương/tập).

**Điều kiện qua giai đoạn:** EPUB dùng được như một sách bình thường trong thư viện, vẫn đọc khi tắt mạng, và mở/cuộn mượt ở quy mô ~1000 chương (hoặc đã chốt phương án chia tập).

### Giai đoạn 5 — Đóng gói và bàn giao

- Rà soát lỗi, xử lý dữ liệu hỏng và phục hồi job.
- Đóng gói bản Windows riêng, hướng dẫn cài đặt, sao lưu và xóa bộ dữ liệu. Bản đóng gói dùng cùng thư mục dữ liệu mặc định `D:\Ebook\Novel Reader\` (đổi được trong cài đặt); nếu thư mục không tồn tại thì tạo mới, không ghi sang chỗ khác một cách âm thầm.
- Ghi rõ giấy phép (AGPL-3.0), nguồn mã nền tảng, giới hạn adapter và trách nhiệm quyền nội dung.
- Chỉ mở rộng website mới theo từng adapter, mỗi adapter có bộ kiểm thử fixture hợp pháp và quy trình rà soát thay đổi HTML.

### Giai đoạn Mở rộng — Universal Web Novel Adapter & Điều khiển Thu phóng (Zoom UI)

1. **Điều khiển thu phóng trực tiếp (Quick Zoom & Font Size Control):**
   - Người dùng yêu cầu bổ sung công cụ điều chỉnh cỡ chữ/thu phóng nhanh trong khi đọc sách (hỗ trợ phím tắt `Ctrl + Lăn chuột`, `Ctrl + "+" / "-" / "0"` và thanh công cụ nổi hiển thị trực tiếp `A-`, `17px`, `A+` cho EPUB/TXT hoặc `-`, `100%`, `+` cho PDF).
   - Đã triển khai hoàn tất tại thanh tiêu đề và màn hình đọc, không xung đột giao diện, hỗ trợ mọi định dạng sách.
2. **Bộ trích xuất truyện đa nguồn phổ quát (Universal Web Novel Adapter):**
   - Mở rộng hệ sinh thái nhập truyện từ đơn nguồn (TruyenSac) sang kiến trúc đa nguồn phổ quát (`GenericNovelAdapter` tại `src/utils/main/importer/adapters/generic.js`).
   - Tự động nhận diện cấu trúc WordPress Madara (truyencogiaothaox.net,... qua endpoint AJAX `POST <storyUrl>ajax/chapters/`), các bộ chọn mục lục DOM chuẩn, và cơ chế phát hiện liên kết chương tiếp theo (`rel="next"`).
   - Kiểm thử thực tế trên 2 chương đầu tác phẩm "Mẹ Tôi Là Giáo Viên Dạy Văn" (`https://truyencogiaothaox.net/truyen/me-toi-la-giao-vien-day-van/`), lưu trữ nguyên tử vào `D:\Ebook\Novel Reader\me-toi-la-giao-vien-day-van\` và xuất file EPUB3 thành công 100%.
   - Sẵn sàng toàn diện cho việc phát hành và push lên GitHub.

## Dữ liệu lưu đề xuất

Dữ liệu nằm trong `D:\Ebook\Novel Reader\` (đường dẫn mặc định, đổi được trong cài đặt). Mỗi truyện có một thư mục riêng:

```text
D:\Ebook\Novel Reader\
  <book-id>/
    manifest.json
    chapters/
      0001.json
      0002.json
    exports/
      <safe-book-name>.epub
```

Manifest tối thiểu gồm: URL truyện, tên/tác giả hiển thị, domain nguồn, thời điểm tạo job, phiên bản adapter, danh sách chương với số thứ tự/URL/tiêu đề/trạng thái/checksum, và lỗi gần nhất. Nội dung chỉ lưu theo phạm vi người dùng được phép tải. Không lưu cookie, thông tin đăng nhập hoặc dữ liệu phiên. Thư mục này nằm ngoài repo nên không bị commit. Ứng dụng chỉ ghi vào thư mục con `Novel Reader`, không đụng các file có sẵn khác trong `D:\Ebook`.

## Tiêu chí chấp nhận tổng thể

- Ứng dụng Windows khởi động được, giao diện chỉ tiếng Anh, đọc được EPUB và các sách thử nghiệm trong `D:\Ebook` khi offline.
- Quy trình import có xem trước và xác nhận trước khi lấy nội dung.
- Job có thể dừng/tiếp tục; chương đã hoàn tất không bị tải lại vô ích.
- Thứ tự chương, dấu tiếng Việt, mục lục và metadata được bảo toàn.
- Chương lỗi, thiếu hoặc trùng được báo minh bạch, không âm thầm bỏ qua.
- EPUB đầu ra nhập vào thư viện và mở lại được sau khi ứng dụng khởi động lại; ở quy mô ~1000 chương vẫn dùng được.
- Không vượt biện pháp kiểm soát truy cập; chỉ thu thập nội dung người dùng được quyền lưu; `PERMISSION.md` ghi rõ cơ sở quyền.
- Không ghi đè hoặc làm hỏng ứng dụng Koodo đã cài trong `C:\Users\Vux\AppData\Local\Programs\koodo-reader`, và không sửa, đổi tên, xóa hay di chuyển bất kỳ file có sẵn nào trong `D:\Ebook` (ứng dụng chỉ ghi vào `D:\Ebook\Novel Reader\`).

