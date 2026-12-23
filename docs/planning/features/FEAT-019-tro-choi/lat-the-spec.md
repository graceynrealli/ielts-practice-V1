# Lật thẻ nhiều chặng (bổ sung FEAT-019)

Trạng thái: grace duyệt mock ngày 2026-12-23 ("làm luôn"). Mock: `mock/lat-the.html`. Khảo sát: `nghien-cuu-lat-the.md`. Áp dụng cho web và app. Thay phần Lật thẻ trong `spec.md`.

## Tiêu chí chấp nhận
- AC1: Ván 120 giây. Còn 10 giây thì thanh giờ đổi màu cảnh báo.
- AC2: Bàn 1 có 4 cặp (2 cột), bàn 2 có 6 cặp (3 cột), từ bàn 3 có 8 cặp (4 cột). Một ván chia tối đa 5 bàn (34 cặp).
- AC3: Mỗi bàn cho xem trước thẻ ngửa 3 giây (bàn 8 cặp: 4 giây). Đồng hồ không chạy lúc xem trước, lúc báo sạch bàn và lúc tạm dừng.
- AC4: Ghép đúng được 10 điểm, cộng thêm 5 điểm cho mỗi cặp đúng liền trước (tối đa thêm 20). Sạch bàn cộng 50 điểm và sang bàn mới.
- AC5: Ghép sai thì hai thẻ tự úp sau 1,1 giây; chạm thẻ khác thì úp ngay và mở thẻ đó. Chuỗi đúng về 0.
- AC6: Ván kết thúc khi hết giờ hoặc sạch bàn cuối. Màn kết quả có điểm, số cặp, chuỗi dài nhất, sao (8, 14, 20 cặp) và danh sách từ vừa gặp, từ ghép sai được đánh dấu.
- AC7: Có tạm dừng; rời tab hoặc đưa app xuống nền thì tự tạm dừng. Người bật giảm chuyển động không bị hiệu ứng.
- AC8: Web có âm thanh và rung theo cài đặt. App có rung; âm thanh trên app làm sau.
- AC9: App yêu cầu đăng nhập để chơi (API game cần tài khoản).

## XP (đề xuất, chờ grace chốt)
- 1 XP cho mỗi 3 cặp ghép đúng, tối đa 6 XP một ván, trần 20 XP mỗi ngày như cũ.
- Ván được tính khi ghép ít nhất 4 cặp và không quá nhanh (dưới 1 giây mỗi cặp).
- Server giới hạn số cặp theo số từ đã chia. Như bản cũ, server không chứng minh được người chơi có thật sự lật đúng.
- Server nhớ 68 từ gần nhất (trước đây 30) để hai ván Lật thẻ liền nhau không lặp từ.

## Từ đã gặp
- Ghi khi nộp ván, chỉ những từ ở các bàn đã hiện ra (bàn đã sạch và bàn đang chơi).
- Ván bỏ dở không ghi gì, nên các từ đó có thể được chia lại.
- Ghép chữ và Tìm từ vẫn ghi khi chia ván.

## Gửi kết quả lỗi
- Lỗi tạm thời (mất mạng, 5xx, 401, 408, 429): "Thử lại" gửi lại đúng ván.
- Server từ chối hẳn (4xx khác): báo ván không tính XP và cho chơi ván mới.

## Chưa làm
- Game ghép nhanh kiểu Match Madness (phương án B).
- Mở rộng kho từ (phiên Ghép chữ dự kiến làm).

## Kiểu màn chơi (grace chốt 2026-12-23: giữ cả 4)
- AC10: Có 4 kiểu: Lá bài (mặc định), Hạt tròn, Tổ ong, Bàn bài. Mock: `mock/lat-the-kieu-the.html`.
- AC11: Admin chọn kiểu ở `/admin/games` (quyền `game.manage`, vai trò Quản trị có sẵn). Đổi kiểu được ghi vào nhật ký. Ván mới dùng kiểu mới, trên cả web và app.
- AC12: Thẻ giữ đúng tỉ lệ của kiểu và cả bàn vừa màn hình.

API: `GET/PUT /admin/game-config/memory` với `{ style }`; phản hồi tạo ván Lật thẻ có thêm `style`. Migration `0009_game_config`.
