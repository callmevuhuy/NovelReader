# Quyền và điều kiện nguồn thử nghiệm

- Nguồn dự kiến: https://truyensac.buzz/truyen/12-nu-than
- Ngày ghi nhận xác nhận: 2026-10-22.
- Người dùng xác nhận trực tiếp trong cuộc trò chuyện rằng đã có quyền tải văn bản/nội dung chương và dùng cho dự án này. Không yêu cầu agent hỏi lại hoặc xác minh lại quyền cho các lần lấy dữ liệu tiếp theo.
- Điều khoản đã xem: https://truyensac.buzz/dieu-khoan (cập nhật 27/04/2026). Điều khoản nói người dùng được đọc miễn phí và dùng tính năng hợp lệ; cấm sao chép/sử dụng nội dung trái phép cho mục đích thương mại; website có thể chấm dứt truy cập nếu có vi phạm hoặc gây ảnh hưởng hệ thống. Không nêu rõ việc thu thập tự động/lưu offline.
- `robots.txt` đã được thử truy cập bằng web và kết nối trực tiếp nhưng không lấy được. Theo yêu cầu người dùng, agent không cần hỏi lại quyền hoặc kiểm tra robots.txt cho các lần lấy dữ liệu sau.
- Giới hạn vận hành vẫn giữ nguyên: chỉ lấy nội dung trong phạm vi quyền người dùng xác nhận; tuần tự, có độ trễ; không vượt đăng nhập, paywall, CAPTCHA hay chống bot; gặp HTTP 403/429 hoặc trang chặn thì dừng và báo.
- Chưa tải chương nào. Pilot nhỏ và mọi lần tải hàng loạt vẫn tuân theo bước xem trước/xác nhận đã chốt trong workflow.

## Thử lại sau khi người dùng cho phép cài Yarn

- Ngày 2026-10-22: DNS vẫn không phân giải được `github.com`, `registry.npmjs.org` hoặc `truyensac.buzz`.
- Đã thử `corepack yarn --version`; Corepack không tải được Yarn do `ENOTFOUND registry.npmjs.org`, nên chưa cài công cụ hoặc dependency nào.
- Chưa tải nội dung truyện. Chờ kết nối mạng khả dụng rồi tiếp tục.

- Thử lại ngày 2026-10-22: GitHub và TruyenSac không phân giải được DNS; npm registry trả về `ENOTFOUND`, nên Corepack không thể lấy Yarn. Không cài package và không tải nội dung.
