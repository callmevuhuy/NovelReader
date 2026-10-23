# Cải thiện trải nghiệm cuộn khi đọc

**Ngày ghi nhận:** 2026-10-23  
**Trạng thái:** Đã xử lý và xác minh ngày 2026-10-23.

## Vấn đề

Khi người đọc kéo/lăn để di chuyển lên xuống, thao tác hiện tại quá nhạy: thay vì cuộn một đoạn vừa phải, ứng dụng có thể nhảy thẳng sang trang kế tiếp. Người đọc mất vị trí đang theo dõi và khó đọc liên tục.

## Mục tiêu

- Giữ thao tác cuộn nhỏ và liên tục trong trang; không tự chuyển trang chỉ vì một wheel event thông thường.
- Phân biệt hành vi chuột wheel, trackpad và thao tác đổi trang có chủ ý.
- Không làm hỏng điều hướng trang hiện có bằng bàn phím, nút next/previous hoặc chế độ đọc phân trang.

## Hướng khảo sát

1. Kiểm tra xử lý wheel/scroll trong renderer và reader engine, gồm quy đổi delta, throttle/debounce và ngưỡng kích hoạt page turn.
2. Đo hành vi với wheel delta nhỏ/lớn, trackpad delta liên tục, cuộn nhanh nhiều nấc và các chế độ single-page/two-page/continuous.
3. Xem xét bổ sung tùy chọn độ nhạy hoặc chế độ cuộn liên tục nếu không thể tạo mặc định phù hợp cho mọi thiết bị.

## Tiêu chí nghiệm thu đề xuất

- Một wheel tick nhỏ không làm nhảy nguyên trang ngoài ý muốn.
- Trackpad cuộn mượt, không bị gom thành nhiều lần next-page.
- Page-turn bằng thao tác rõ ràng vẫn phản hồi nhanh và không kích hoạt lặp ngoài ý muốn.
- Hành vi nhất quán ở EPUB/TXT và PDF, hoặc khác biệt được giải thích rõ theo engine của từng định dạng.
- Kiểm tra cả zoom PDF và các chế độ một trang/hai trang/cuộn liên tục.

## Kết quả xử lý P1 — 2026-10-23

- Nguyên nhân: chế độ phân trang gọi `rendition.prev()/next()` ngay trên từng wheel event. Trackpad gửi nhiều event cho một cử chỉ nên có thể lật nhiều trang liên tiếp.
- Thêm bộ tích lũy delta theo hướng tại `src/utils/reader/wheelNavigation.ts`: một tick thông thường 100px không lật trang; input phải đạt ngưỡng 180px trong cùng đợt cuộn (khoảng cách event tối đa 260ms); một đợt chỉ phát tối đa một lần lật trang; đổi hướng hoặc dừng cuộn sẽ bắt đầu lượt tích lũy mới. Chuẩn hóa cả wheel delta theo line và page.
- Wheel theo chiều ngang không bị chặn; `Ctrl + wheel` vẫn đi vào xử lý zoom trước; chế độ đọc liên tục giữ native scrolling và chỉ tự chuyển chương ở ranh giới như cũ; điều hướng bàn phím/nút vẫn dùng luồng hiện có.
- Regression test độc lập: `node test-data/verify-wheel-navigation.js` — đạt 10 assertions cho tick đơn, tích lũy ngưỡng, giới hạn một lần/lượt, reset khi nghỉ/đổi chiều và chuẩn hóa đơn vị.
- `npm test` không dùng được trong môi trường hiện tại do Jest không thể `realpath` thư mục temp bị sandbox giới hạn; lần build đầu cũng phát hiện cấu hình thiếu `@types/jest`, nên test harness đã được chuyển ra `test-data/` và không thêm dependency.
- Production build: `npm run build` thành công; bundle JS gzip 1.45 MB và CSS 25.4 kB. Electron-builder tạo lại NSIS, Portable, ZIP và `win-unpacked` trong `dist/`; bundle JS mới được đưa vào `app.asar`. Bản `win-unpacked` chạy liên tục 15 giây trong smoke-test ngoài sandbox.
- Jest không chạy được trong môi trường sandbox do `realpath` thư mục temp bị từ chối; build ban đầu cũng phát hiện dự án không khai báo `@types/jest`. Regression coverage được chạy bằng Node + TypeScript có sẵn, không cài package.
- Các hành vi được bảo toàn theo kiểm tra mã và build: `Ctrl + wheel` vẫn đi vào xử lý zoom trước; wheel ngang không bị chặn; continuous scroll còn native; bàn phím và các nút prev/next không đổi.
