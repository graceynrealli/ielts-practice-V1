# FEAT-024: kết quả kiểm chéo (T9)

Ngày 2026-12-24, chạy ở máy local: API thật + PostgreSQL thật, người chơi web là bản Next.js trên Chrome chạy ẩn (390px), người chơi app là **màn hình app thật chạy trong Jest** nối socket thật. **Chưa chạy trên điện thoại hay máy giả lập.**

| Kịch bản | Kết quả |
|---|---|
| Web tạo phòng, app vào bằng mã viết thường, sẵn sàng, bắt đầu | Đạt |
| Trận 10 từ, hai bên thấy cùng kết quả (10-7, web thắng), XP 10 và 7 (AC10) | Đạt |
| Khởi động lại API ở từ thứ 3 (tắt khoảng 4 giây): trận chơi tiếp, không ai bị tính thua (AC8) | Đạt |
| Web rời trang khoảng 6 giây rồi quay lại: app báo đối thủ mất mạng, trận chơi tiếp | Đạt |
| Đấu lại | Đạt |
| Bản API mới lên trong khi bản cũ còn giữ kết nối (kiểu deploy của Render): người chơi chuyển sang bản mới, trận chơi tiếp (test tự động, chưa thử trên Render) | Đạt |
| App thoát trận sau khi đã nộp: web thắng, thấy "Bạn kia đã rời trận" | Đạt |

## Còn phải thử tay
- Màn chơi và kết quả trên iPhone qua Expo Go, gồm bố cục, chia sẻ link, app chạy nền rồi mở lại.
- Android: nút back.
- Deploy thật trên Render giữa trận; đăng nhập Google; mạng di động chậm.

## Việc nhỏ đã biết
- XP từ game (kể cả đấu) không cộng vào tổng XP ở đầu trang; tổng đó chỉ tính XP bài học, như các game khác.
- Người kia không được báo khi bạn mời đấu lại (cần sửa hợp đồng API).
- Ảnh đại diện đối thủ là hai số cuối của biệt danh, khác spec (chữ cái đầu).
