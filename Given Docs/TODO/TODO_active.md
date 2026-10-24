# TODO ưu tiên trước mắt — Novel Reader

**Cập nhật:** 2026-10-24
**Phạm vi:** Việc còn mở có ảnh hưởng trực tiếp đến nghiệm thu/bàn giao sau QA trên Windows. AO3, Wattpad và Lightnovel/DocLN bị loại theo yêu cầu người dùng; xem các TODO riêng nếu được giao sau.
**Nguồn hợp nhất:** tracker QA và rà soát project đã lưu trong `Completed/`.

## P1 — Hoàn tất xác minh luồng cốt lõi

- [ ] **Tìm kiếm trong sách và bookmark qua UI:** chạy trên EPUB và PDF, xác nhận kết quả tìm kiếm, thêm/mở bookmark và kiểm tra trạng thái sau restart. Stage 1/DB test đã kiểm tra logic persistence, nhưng chưa thay cho kiểm thử renderer.
- [ ] **Mất mạng giữa job qua UI:** bắt đầu một job thử giới hạn, ngắt mạng trong request hoặc giữa các chapter, ghi nhận trạng thái/thông báo, xác nhận resume/retry không tải lại chapter đã hoàn tất. Không chạy tải hàng loạt; dừng nếu nguồn trả 403/429 hoặc cơ chế chặn.
- [ ] **Cài bản NSIS và chạy Portable như người dùng mới:** xác nhận cài/mở/gỡ cài đặt và đường dẫn dữ liệu; bản unpacked đã chạy. Bản phát hành hiện chưa ký số do máy không có certificate.

## Yêu cầu sản phẩm mới — giao diện Data Importer và Background (ĐÃ HOÀN TẤT)

Triển khai ngày 2026-10-24 theo yêu cầu người dùng; toàn bộ đã được kiểm thử tự động, build và smoke test đạt:

- [x] **Thay luồng Export EPUB bằng Update Chapters trên thẻ Downloaded Novels:** Bỏ option `Export EPUB` khỏi giao diện, thay bằng `Update Chapters`. Đã bổ sung handler `novel-update-library-book` trong `importer-ipc.js`: tự động tìm sách đích theo `libraryBookKey` hoặc title, ghi đè file EPUB mới, cập nhật hash/size và xóa cache `cache-<key>.zip` để reader nạp lại mục lục mới. Giữ nguyên primary `key` và reading progress (`page`) trong `books.db` để bảo toàn vị trí đọc và toàn bộ bookmarks/notes. Nếu chưa có sách trong Library sẽ báo rõ; nếu không có chương mới sẽ thông báo sách đã cập nhật đầy đủ.
- [x] **Tăng tương phản Download Location ở Dark Mode:** Thay thế toàn bộ hardcoded color bằng CSS variables đồng bộ theo theme (`--text-color`, `--input-bg`, `--divider`, `--panel-bg`). Hiển thị sắc nét, tương phản cao trên cả Dark Mode và Light Mode.
- [x] **Thêm nền cơ bản trong Settings > Background:** Bổ sung nhóm "Basic Backgrounds" gồm White (Default) và Dark cạnh các nền ảnh hiện có; bổ sung nút `Revert to Default` đặt lại nền trắng nguyên bản. Trạng thái active và lưu config hoạt động chuẩn xác.
- [x] **Hiển thị nguồn truyện trên thẻ Downloaded Novels:** Thêm nhãn và link `SRC` trên header thẻ truyện, trích xuất từ `manifest.url`. Cho phép mở URL an toàn bằng trình duyệt ngoài qua `open-external` IPC handler. Hiển thị text rút gọn có title tooltip và hiển thị `Source unavailable` nếu URL không hợp lệ.

## P2 — Kiểm chứng độ bền và phát hành

- [ ] **PDF lớn và chất lượng tiếng Việt:** mở một PDF lớn hơn mẫu hiện có; kiểm tra render, chuyển trang, TOC và dấu tiếng Việt ở các trang đại diện. PDF 383 trang đã mở được nhưng chưa đánh giá toàn diện chất lượng trích xuất.
- [ ] **Lỗi dung lượng đĩa khi ghi:** mô phỏng hoặc kiểm thử lỗi ghi tương đương `ENOSPC`; xác nhận manifest/chapter hợp lệ cũ còn nguyên, temp được dọn và UI báo lỗi có thể hiểu được. Lỗi atomic rename đã có regression; disk-full chưa được mô phỏng.
- [ ] **OAuth callback hợp lệ:** chỉ kiểm tra nếu luồng OAuth còn được giữ/được yêu cầu; chức năng đăng nhập đã bị loại khỏi phạm vi ứng dụng offline. Regression false-positive URL `vscode` đã PASS.

## Điều kiện đóng TODO

- Ghi phiên bản/commit và các bước kiểm thử tái hiện được; cập nhật README, `Given Docs/workflow.md` và `Given Docs/handoff.md` khi trạng thái thay đổi.
- Không chạy tải hàng loạt; dùng profile và storage thử nghiệm cô lập. Không sửa sách có sẵn ngoài `D:\Ebook\Novel Reader\`.
- Không cài package mới nếu chưa được người dùng cho phép; không commit nội dung truyện.

## Backlog riêng, không thuộc việc cấp thiết này

- Tải/đóng gói hình ảnh trong chương: [`TODO_novel_images.md`](TODO_novel_images.md).
- Các adapter bị loại khỏi phạm vi hiện tại: [`TODO_ao3.md`](TODO_ao3.md), [`TODO_lightnovel.md`](TODO_lightnovel.md), [`TODO_wattpad.md`](TODO_wattpad.md).
