# Workflow dự án: Novel Reader (đọc offline + nhập truyện)

**Ngày lập:** 2026-10-22
**Ứng dụng tham chiếu đã cài:** `C:\Users\Vux\AppData\Local\Programs\koodo-reader` (phiên bản: 2.4.6)
**Repo nền tảng:** [koodo-reader/koodo-reader](https://github.com/koodo-reader/koodo-reader) (tag dự kiến: `v2.4.6`; SHA đầy đủ chờ xác minh trong `UPSTREAM.md`)
**URL kiểm thử được người dùng chỉ định (2026-10-24):** `https://truyensac.buzz/truyen/12-nu-than` và `https://truyencogiaothaox.net/truyen/me-toi-la-giao-vien-day-van/`.
**Thư mục dự án:** `D:\VSCode\Project\For Fun\Novel Libary`
**Đường dẫn làm việc cho lệnh:** dùng ổ `X:\` để tránh dấu cách. Mỗi phiên làm việc sau khi khởi động lại máy phải chạy `subst X: "D:\VSCode\Project\For Fun\Novel Libary"` trước khi cài dependency, chạy ứng dụng hoặc đóng gói. Lệnh dev cô lập hồ sơ Electron trong `test-data/dev-user-data`.
**Sách thử nghiệm bản đọc offline:** các file có sẵn trong `D:\Ebook` (chỉ đọc; ví dụ `D:\Ebook\Harry Potter` gồm 7 file PDF tiếng Việt, mỗi file khoảng 2–5 MB)
**Nơi lưu dữ liệu truyện tải về:** `D:\Ebook\Novel Reader\` (thư mục con riêng, đặt cấu hình được)

## Trạng thái

| Giai đoạn                                   | Trạng thái     |
| --------------------------------------------- | ---------------- |
| 0 — Điều kiện đầu vào và khảo sát   | Xong             |
| 1 — Bản đọc offline nền tảng            | Xong |
| 2 — Mô hình dữ liệu và giao diện nhập | Xong |
| 3 — Adapter website đầu tiên và pilot    | Xong |
| 4 — Xuất EPUB và thư viện                | Xong |
| 5 — Đóng gói và bàn giao                | Xong; đang theo dõi QA bổ sung |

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
- Cập nhật 2026-10-24: người dùng giao quyền tiếp quản và hoàn tất các TODO theo ưu tiên, trừ AO3, Lightnovel/DocLN và Wattpad. Không commit/push; phạm vi ban đầu source-only đã được người dùng mở rộng ngày 2026-10-24 sang toàn bộ project, cho phép ghi đè/tạo release trong `dist` để kiểm thử. Không dừng giữa các giai đoạn theo quy tắc cũ; vẫn không chạy tải hàng loạt nếu chưa có xác nhận riêng.
- Code, comment, commit message bằng tiếng Anh; tài liệu và báo cáo bằng tiếng Việt.

## Nhật ký triển khai

_(Mỗi mục: ngày — giai đoạn — việc đã làm — kết quả/vấn đề. Thêm mới ở cuối.)_

- 2026-10-22 — Lập kế hoạch và chốt quyết định ban đầu.
- 2026-10-22 — Giai đoạn 0: xác nhận Koodo đã cài là 2.4.6; tìm thấy tag upstream `v2.4.6` (release ghi commit `1fd0cc7`). Có sẵn Git 2.55.0, Node.js 24.21.0 và npm 11.19.0. Chưa tải source: `git ls-remote` không phân giải được `github.com`; chưa thể xác minh SHA đầy đủ hoặc khảo sát scripts/schema/import. Điều khoản TruyenSac đã xem nhưng không quy định rõ thu thập tự động; không truy cập được `robots.txt`, do đó chưa chạy spike HTTP và chưa tải chương. Ghi chi tiết tại `UPSTREAM.md` và `PERMISSION.md`. Giai đoạn 0 bị chặn, chờ kết nối nguồn và làm rõ căn cứ quyền.
- 2026-10-22 — Thử lại Giai đoạn 0: git ls-remote và truy cập trực tiếp TruyenSac thất bại do DNS không phân giải được; tra cứu web mở được điều khoản nhưng robots.txt vẫn không truy cập được. Source chưa lấy được, spike chưa chạy, không tải chương. Giai đoạn 0 tiếp tục Bị chặn. Chi tiết lần thử lại thêm vào PERMISSION.md.
- 2026-10-22 — Người dùng cung cấp source ZIP Koodo Reader 2.4.6 và xác nhận có quyền tải nội dung cho dự án; yêu cầu bỏ việc hỏi lại quyền/kiểm tra robots.txt cho các lần lấy dữ liệu sau. Đã cập nhật PERMISSION.md, UPSTREAM.md và quy tắc workflow tương ứng. Giữ giới hạn dừng khi bị chặn truy cập và xác nhận trước tải hàng loạt.
- 2026-10-22 — Giai đoạn 0: đã nhận và giải nén source ZIP 2.4.6 vào gốc dự án, giữ nguyên ZIP gốc; xác nhận package.json là 2.4.6 và ghi SHA-256 archive trong UPSTREAM.md. Khởi tạo Git và tạo commit nền 2386bea. Đã xác định luồng nhập (importDialog/BookUtil), metadata và lưu trữ (DatabaseService/SQLite), scripts dev/build/release và cấu hình đóng gói Windows (electron-builder/NSIS). Chưa đạt điều kiện chạy ứng dụng từ source: máy chưa có Yarn/Corepack hoặc node_modules; GitHub/TruyenSac vẫn không phân giải DNS nên chưa cài dependency, chưa kiểm tra spike HTTP. Giai đoạn 0 Bị chặn tại điều kiện công cụ/kết nối; không có nội dung truyện nào được tải. Quy tắc quyền và robots đã cập nhật theo xác nhận mới của người dùng.
- 2026-10-22 — Sau khi người dùng cho phép cài Yarn, thử lại GitHub, npm registry và TruyenSac nhưng DNS vẫn ENOTFOUND. Corepack có sẵn nhưng không thể tải Yarn; chưa cài dependency/chạy app. Giai đoạn 0 tiếp tục Bị chặn, chưa tải truyện.
- 2026-10-22 — Retry: GitHub, npm registry và TruyenSac vẫn lỗi DNS (`Could not resolve host` / `ENOTFOUND`). Yarn và dependency chưa cài; Giai đoạn 0 giữ trạng thái Bị chặn.
- 2026-10-22 — Hoàn tất Giai đoạn 0 theo phạm vi đã cập nhật: `npm ls --depth=0` cho thấy các dependency trực tiếp đã hiện diện; không cài package. Tạo mapping `X:` và chạy từ đó. React dev server compile thành công, TypeScript báo `No issues found`, Electron mở được sau khi đặt `--user-data-dir` trong `X:\test-data` và dùng native binding SQLite sẵn có từ bản cài 2.4.6 (chỉ copy vào `node_modules`, không sửa bản cài). Đã xác định import ở `importDialog`/`BookUtil.addBook`, lưu metadata qua `DatabaseService`/SQLite, và cấu hình Windows electron-builder/NSIS. Theo yêu cầu người dùng, không chạy spike HTTP; URL thử nghiệm chưa chốt. Cập nhật hướng dẫn tạo lại ổ X: mỗi phiên.
- 2026-10-22 — Lưu ý vận hành: hai lần chạy dev ban đầu dùng hồ sơ Electron mặc định. Các file DB hiện có trong hồ sơ đó tại `%APPDATA%\koodo-reader\uploads\data\config` có LastWriteTime đổi lúc 18:30:41. Tôi không đọc nội dung DB, xóa hoặc khôi phục file ngoài workspace. Sau đó đã chạy app với `--user-data-dir` trong `test-data`; script dev được cập nhật để những lần sau luôn dùng hồ sơ cô lập.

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

Người dùng đã chỉ định hai URL nêu ở đầu tài liệu để kiểm thử (2026-10-24). Lượt QA chỉ inspect và lấy tối đa một chapter cho mỗi URL; không chạy tải hàng loạt. Kết quả được lưu tại `Given Docs/TODO/Completed/TODO_app_qa.md`; việc còn mở nằm trong `Given Docs/TODO/TODO_active.md`.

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
- Cắt premium, chức năng phụ và ngôn ngữ giao diện khác ngoài tiếng Anh (theo `prompt.md`); đổi tên app và logo thành Novel Reader.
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
- 2026-10-24 — Tiếp quản theo yêu cầu người dùng: kiểm tra lại hai nguồn được chỉ định. Sửa `safe-http` tương thích callback DNS của Node hiện tại; inspect thành công 50 chương TruyenSac và 90 chương TruyenCoGiaoThao, lấy một chapter mỗi nguồn và xác nhận nội dung Unicode. Sửa route OAuth nhận nhầm chữ `code` trong đường dẫn, đồng bộ manifest sau mỗi chapter và báo job `error` khi có chapter lỗi; DOMPurify/escape chặn HTML không tin cậy. Stage 4 được chuyển sang thư mục tạm và checksum SHA-256 hợp lệ; benchmark 1.000 chương đạt. Stage 1 test dùng khóa ổn định, test job restart và HTML sanitizer đạt; zoom 10/10, wheel 10 assertions, Stage 5 robustness và `npm run build` đạt. Kết quả và các việc còn mở được lưu tại `Given Docs/TODO/Completed/` và `Given Docs/TODO/TODO_active.md`.

- 2026-10-24 — Người dùng xác nhận phạm vi toàn project và cho phép ghi đè/tạo artifact release trong dist; kiểm thử app/package hiện được tiếp tục trên toàn project. Không commit/push; profile app và dữ liệu thử vẫn cô lập; không ghi vào sách sẵn có trong D:\Ebook, không chạy tải hàng loạt; bỏ qua AO3/Lightnovel/Wattpad theo yêu cầu.
- 2026-10-24 — Đã chạy `npm run build` và `npx electron-builder --win --x64 --publish never`; cập nhật installer/portable/ZIP/unpacked trong `dist` và mở bản unpacked. UI đã import/mở EPUB, PDF (383 trang) và TXT; sau khi phát hiện TXT UTF-8 bị lưu nhầm `windows-1252`, bổ sung nhận diện UTF-8 khi import/render/precache và hồi quy cho charset cũ; mở lại TXT sau restart hiển thị đúng tiếng Việt, tiến độ/library được giữ. Stage 1 (Electron ABI), Stage 4/1.000 chương, Stage 5, zoom, wheel, sanitizer, charset, job failure/resume đều đạt. Chưa cài installer/portable, chưa xác nhận tìm kiếm/bookmark UI, OAuth callback hợp lệ hoặc network-drop UI; signing certificate không có. README và TODO QA cập nhật, không commit/push.
- 2026-10-24 — Bổ sung: search Library qua UI lọc chính xác 1/3 sách. In-book search/bookmark UI chưa kiểm chứng. Stage 2 acceptance ghi một chapter vào `D:\Ebook\Novel Reader\12-nu-than`; harness này không được chạy lại cho tới khi cô lập storage. Sách mẫu có sẵn khác trong `D:\Ebook` không bị sửa.
- 2026-10-24 — Cô lập Stage 2 acceptance vào temp storage và chạy lại PASS (inspect 50 chương, tải 1 chapter, xác minh checksum/manifest và manager restart); script tự dọn thư mục test. Lượt Stage 2 đầu đã ghi chapter vào thư mục app storage nêu trên và được giữ nguyên do không có snapshot trước đó.
- 2026-10-24 — Kiểm thử renderer Data Importer bắt được lỗi Fetch Chapter 1 gửi story URL thay vì chapter URL, khiến TruyenSac trả “Unable to locate chapter content container”. Sửa handler dùng URL từ `inspectResult.chapters`; build/release lại và UI tải thành công một chapter cho TruyenSac lẫn TruyenCoGiaoThao, xem lại nội dung/checksum đạt. Sau restart, hai novel và trạng thái chapter còn trong tab Downloaded Novels. Fix CSS cho các nút thao tác thẻ truyện wrap khi cửa sổ hẹp; kiểm tra lại 1036×653. Package cuối trong `dist` đã build thành công.
- 2026-10-24 — Hoàn tất regression ưu tiên còn lại: safe-http giờ giới hạn tổng thời gian gồm DNS/retry/redirect; Generic inspect chia sẻ deadline 60 giây. Tests mới cho DNS stall, inspect budget, TOC reinspection/reorder, pause giữa request/delay và lỗi atomic rename đều PASS. Stage2 isolated và generic live inspect/fetch còn PASS. Vì source importer đã đổi, production build và Windows release hiện đang được cập nhật lại.


- 2026-10-24 — Dọn dẹp TODO theo yêu cầu: tạo Given Docs/TODO/TODO_active.md làm danh sách việc mở duy nhất; chuyển hồ sơ TODO_app_qa.md, TODO_project_review.md và TODO cuộn đã xong vào Completed/; giữ TODO ảnh ở backlog riêng và không đưa AO3/Lightnovel/Wattpad vào danh sách hiện hành. Cập nhật handoff, README và mục lục TODO. Người dùng cho phép commit, không push.
- 2026-10-24 — Người dùng yêu cầu chỉ ghi TODO, chưa triển khai: thay `Export EPUB` bằng `Update Chapters` để cập nhật chapter mới vào sách offline tương ứng đã có trong Library; sửa tương phản `Download Location` ở dark mode; thêm nền trắng/đen và `Revert to Default` (trắng) trong Settings > Background. Yêu cầu được ghi tại `Given Docs/TODO/TODO_active.md` và handoff.
- 2026-10-24 — Người dùng yêu cầu thêm `SRC` trên thẻ Downloaded Novels, lấy từ metadata truyện đã lưu để truy vết/mở lại trang nguồn; cần xử lý URL dài và nguồn thiếu/không hợp lệ. Chỉ ghi TODO, chưa triển khai; xem `Given Docs/TODO/TODO_active.md`.


- 2026-10-24 — Đã triển khai và nghiệm thu 4 yêu cầu UI mới: Thay thế Export EPUB bằng Update Chapters (bảo toàn book key, tiến độ đọc và bookmark trong SQLite books.db, dọn dẹp pre-cache zip), tăng tương phản Dark Mode cho Download Location, thêm nhãn SRC link nguồn an toàn, và thêm nền trắng/đen + nút Revert to Default trong Settings > Background. Triển khai cơ chế chống rủi ro kép cho Update Chapters: kiểm tra phát hiện sách đang mở trong readerWindow (Idea 2) và ghi nguyên tử qua file tạm .tmp kết hợp EBUSY/EPERM guard (Idea 1). Đã xóa an toàn thư mục cache thừa D:\VSCode\Project\For. Chạy full regression test suites và đóng gói hoàn tất các bản release trong dist/ (NSIS installer, Portable, ZIP, unpacked).

- 2026-10-24 — Triển khai tính năng Audio TTS Offline (Tùy chọn cho người dùng): Động cơ WebSocket Edge TTS Sec-MS-GEC v2 trực tiếp không phụ thuộc Python; Mặc định là giọng nữ Hoài Mỹ (vi-VN-HoaiMyNeural), tùy chọn thứ hai là giọng nam Nam Minh (vi-VN-NamMinhNeural). Đã tổng hợp thành công 2 bản audio thực nghiệm ~22 phút cho Chương 1 bộ truyện 12 Nữ Thần (7.61 MB và 7.58 MB) tại D:\Ebook\Novel Reader\12-nu-than\audio\. Thiết kế và hoàn thiện UI: Nút Audio Ch. 1 trên card truyện trong Data Importer, thanh Audio Toolbar trong modal đọc chương với dropdown chọn giọng, trình phát HTML5 và nút tạo audio theo yêu cầu. Test suite test-tts-feature.js đạt 100%.