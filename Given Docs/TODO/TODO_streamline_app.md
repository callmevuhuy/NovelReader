# Kế hoạch Tinh giản & Tối ưu hoá Ứng dụng Novel Reader (TODO Streamlining Plan)

> **Mục tiêu:** Loại bỏ toàn bộ các chức năng thừa, các tính năng bị khóa bởi bản Pro (paywall), các thành phần AI không cần thiết, và các ngôn ngữ ngoài Tiếng Việt & Tiếng Anh. Tối ưu mã nguồn giúp ứng dụng gọn nhẹ, tải nhanh, chạy mượt mà và tập trung 100% vào trải nghiệm đọc truyện offline.
>
> ⚠️ **Lưu ý:** Đây là tài liệu kế hoạch TODO tham khảo ý kiến người dùng. Không tự ý chỉnh sửa mã nguồn cho đến khi nhận được sự đồng thuận.

---

## 🔒 NGUYÊN TẮC BẤT KHẢ XÂM PHẠM — 6 CÔNG NGHỆ LÕI BẮT BUỘC BẢO TỒN

> **RÀO BUỘC DÀNH CHO MỌI DEV VÀ AI AGENT TIẾP QUẢN DỰ ÁN:**
> Trong toàn bộ quá trình tinh giản hoặc nâng cấp ứng dụng, tuyệt đối **KHÔNG ĐƯỢC PHÉP** gỡ bỏ, sửa đổi kiến trúc gây hỏng, hoặc thay thế 6 công nghệ nền tảng dưới đây nếu **KHÔNG CÓ SỰ ĐỒNG Ý TRỰC TIẾP TỪ USER**:
>
> 1. **Kookit Universal Render Core** (`src/assets/lib/kookit.min.js`, `kookit-extra.min.mjs`): Lõi kết xuất đa định dạng (EPUB, PDF, MOBI, AZW3, TXT qua Chardet, DOCX, MD, CBZ/CBR) hoạt động 100% offline, quản lý pagination, CFI, cuộn và giao diện đọc.
> 2. **Rangy DOM Highlighter Engine** (`src/utils/reader/`): Hệ thống đánh dấu, highlight và ghi chú neo tọa độ CFI trên DOM chính xác.
> 3. **Better-SQLite3 Native Database** (`better-sqlite3: ^11.6.0`): Cơ sở dữ liệu SQLite cục bộ siêu tốc lưu trữ metadata sách, kệ sách, bookmark, và tiến độ đọc.
> 4. **Direct Edge Neural TTS WebSocket** (`src/utils/main/importer/edge-tts-service.js`): Giao thức `Sec-MS-GEC v2`, 4 giọng đọc chất lượng cao (Hoài Mỹ mặc định, Nam Minh, Jenny, Guy) không bloat, không API key và có cache audio offline.
> 5. **Smart Universal Novel Importer** (`src/utils/main/importer/`): Tích hợp DoH (DNS-over-HTTPS) vượt rào cản DNS sinkhole của ISP, tự động phát hiện mục lục/phân trang/one-shot, và làm sạch thân bài bằng `@mozilla/readability`.
> 6. **TXT Parser & Text Rules Engine** (`src/containers/settings/chapterSetting/`, `textSetting/`): Bộ regex tách chương tự động cho file TXT và bộ lọc thay thế từ ngữ theo thời gian thực.

---

## 1. Gỡ bỏ các chức năng bị khóa bởi bản Pro & Cơ chế Tài khoản (Pro Paywall & Account Gatekeeping)
*(Trạng thái: ĐÃ HOÀN TẤT)*

- [x] **Gỡ bỏ tab "Account" (Tài khoản) & Đăng nhập đám mây:**
  - Ứng dụng hoạt động theo định hướng hoàn toàn offline, không cần đăng nhập tài khoản người dùng, máy chủ chứng thực hay kiểm tra trạng thái Pro (`isAuthed`). Mặc định `isAuthed = true` toàn hệ thống và `TokenService.getToken("is_authed")` luôn trả về `"yes"`.
  - Vô hiệu hóa hộp thoại hết hạn bản quyền/kích hoạt mã Pro (`SupportDialog` render null), dọn dẹp các lời nhắc nâng cấp Pro.
- [x] **Gỡ bỏ hệ thống Plugin đám mây của bên thứ ba / Cửa hàng Plugin:**
  - Loại bỏ tab `Plugins` khỏi thanh điều hướng hộp thoại Cài đặt (Settings).
  - Loại bỏ hoàn toàn việc nạp các plugin AI thương mại trả phí: `official-ai-dict-plugin`, `official-ai-trans-plugin`, `official-ai-assistant-plugin`, `official-ai-voice-plugin`.
- [x] **Tinh giản chức năng Đồng bộ (Sync) & Dữ liệu:**
  - Vô hiệu hóa cơ chế hẹn giờ quét đồng bộ đám mây định kỳ (`scheduledSyncTimer`) chạy ngầm tốn CPU trong `Header`.
  - Đảm bảo ứng dụng mở ngay cuốn sách đọc dở gần nhất khi khởi động mà không bị chặn bởi tiến trình đồng bộ mạng.
  - Bảo tồn nguyên vẹn 100% cơ chế **Sao lưu & Khôi phục cục bộ** (Export / Import file JSON/ZIP, Snapshots) an toàn, nhanh chóng và hoạt động ngoại tuyến.

---

## 2. Loại bỏ các thành phần AI không sử dụng (AI Cleanup) & Tinh giản Ngôn ngữ (Chỉ giữ VN & EN)
*(Trạng thái: ĐÃ HOÀN TẤT)*

- [x] **Gỡ bỏ mã nguồn AI thừa & tab "AI service" trong Cài đặt:**
  - Xóa bỏ toàn bộ thư mục container cấu hình AI thừa (`src/containers/settings/aiSetting/`).
  - Dọn dẹp các thư mục dead-code: `accountSetting/`, `pluginSetting/`, `syncSetting/`.
- [x] **Dọn dẹp file dịch ngôn ngữ (Localization):**
  - Chỉ giữ lại 2 ngôn ngữ: `vi` (Tiếng Việt) và `en` (Tiếng Anh) trong `src/assets/locales/` và `src/i18n.tsx`.
  - Đã loại bỏ 39 file JSON ngôn ngữ không sử dụng (zh-CN, zh-TW, ru, de, fr, ja, ko, es, it...), giải phóng gần 5MB dung lượng.
- [x] **Bộ máy tìm kiếm mặc định (Search Engines):**
  - Loại bỏ các công cụ tìm kiếm nội địa Trung Quốc / ngoại ngữ thừa (Baidu, Baidu Baike, Naver, Yandex, Yahoo).
  - Giữ lại 4 bộ máy tìm kiếm phổ biến và hữu ích: Google, DuckDuckGo, Bing, Wikipedia.
- [x] **Dọn dẹp các Voice Plugin tiếng Trung trong mã nguồn:**
  - Đã xóa bỏ các file TTS Trung Quốc thừa (`mimoTTSVoice.js`, `minimaxTTSVoice.js`, `qwenTTSVoice.js`, `volcengineTTSVoice.js`, `zhipuTTSVoice.js`) và gỡ khỏi `registry.js`.

---

## 4. Tinh giản & Tái cấu trúc Giao diện Cài đặt (Settings Dialog — Tham chiếu `interface_issue.png`)
*(Trạng thái: ĐÃ HOÀN TẤT)*

Đã thu gọn thanh điều hướng Cài đặt từ 13 mục rời rạc xuống **7 nhóm chức năng tinh tế & 1 mục Thông tin**:

| Nhóm trước đây (13 mục) | Kế hoạch gộp & tinh giản (7 mục) | Chi tiết triển khai & Subtabs |
| :--- | :--- | :--- |
| **General** + **More settings** | ⚙️ **Chung (General)** | Subtabs: `General` (Thiết lập chung) & `Security & Proxy` (Bảo mật & Proxy). |
| **Reading** | 📖 **Đọc sách (Reading)** | Chế độ trang đôi/cuộn, lề trang, dãn dòng, cỡ chữ, phím tắt lật trang. |
| **Appearance** + **Background** | 🎨 **Giao diện & Nền (Appearance)** | Subtabs: `Theme & Style` (Giao diện & Chủ đề) & `Background` (Hình nền đọc). |
| **Shortcuts** | ⌨️ **Phím tắt (Shortcuts)** | Quản lý và tùy biến toàn bộ phím tắt thao tác. |
| **Font management** | 🔤 **Font chữ (Fonts)** | Quản lý và chọn font chữ hiển thị đẹp cho tiếng Việt và tiếng Anh. |
| **TXT parser** + **Text rules** + **Dict** | 📝 **Xử lý truyện & Quy tắc (Text & Rules)** | Subtabs: `TXT Parser` (Tách chương TXT), `Text Rules` (Quy tắc lọc từ), và `Local Dictionary` (Từ điển MDict). |
| **Data** | 💾 **Dữ liệu & Sao lưu (Backup & Data)** | Xuất / Nhập thư viện cục bộ, dọn dẹp cache audio và dữ liệu tạm. |
| **About** | ℹ️ **Thông tin (About)** | Phiên bản Novel Reader và thông tin đóng góp. |

*Các mục bị lược bỏ triệt để:* `Account`, `Plugins`, `AI service`, `Sync (Cloud)`. Toàn bộ dead-code đã xóa sạch khỏi repo.
*Đảm bảo tương thích ngược 100%: Mọi phím tắt hoặc nút bấm từ Reader gọi `handleSettingMode("chapter")`, `"background"`, `"text"`, `"more"`, `"dict"` đều tự động kích hoạt đúng nhóm cha và chọn đúng subtab con.*

---

## 5. Tinh giản Thanh công cụ bên trái (Sidebar Thư viện)

- [ ] Giữ lại các mục cốt lõi:
  - 📚 **Sách (Books)**: Toàn bộ sách và tiểu thuyết trong máy.
  - 🌐 **Data Importer**: Quản lý tải và cập nhật chương tiểu thuyết trực tiếp.
  - ⭐ **Yêu thích (Favorites)** & 📑 **Kệ sách (Shelves)**: Phân loại truyện.
  - 📝 **Ghi chú & Đánh dấu (Notes & Highlights)**: Lưu lại đoạn hay khi đọc.
  - 🗑️ **Thùng rác (Trash)**: Khôi phục sách đã xóa nhầm.
- [ ] Ẩn hoặc loại bỏ các tính năng thống kê đọc phức tạp không cần thiết nếu ít dùng để giải phóng CPU.

---

## 6. Lộ trình thực hiện đề xuất

1. **Giai đoạn 1:** Dọn dẹp tài khoản, paywall Pro và các plugin AI thương mại.
2. **Giai đoạn 2:** Cắt tỉa ngôn ngữ thừa (giữ lại VN & EN), dọn dẹp các engine tìm kiếm không liên quan.
3. **Giai đoạn 3:** Tái cấu trúc menu Settings theo bảng 7 nhóm, loại bỏ các tab thừa.
4. **Giai đoạn 4:** Kiểm thử toàn diện hiệu năng và bộ nhớ để đảm bảo app khởi động nhanh và đọc mượt mà nhất.
