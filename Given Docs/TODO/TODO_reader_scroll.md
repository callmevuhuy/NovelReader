# Cải thiện trải nghiệm cuộn khi đọc

**Ngày ghi nhận:** 2026-10-23  
**Trạng thái:** TODO — chưa phân tích sâu nguyên nhân, chưa sửa mã.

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
