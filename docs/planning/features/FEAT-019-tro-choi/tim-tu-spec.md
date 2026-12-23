# Tìm từ bản mới (bổ sung FEAT-019)

Trạng thái: grace duyệt mock ngày 2026-12-23, **chờ grace chốt spec và hợp đồng**. Mock: `mock/tim-tu.html`. Áp dụng cho web và app. Thay phần Tìm từ trong `spec.md`. Game gốc làm căn cứ: word search cổ điển.

## Tiêu chí chấp nhận
- AC1: Ba mức. Dễ: bảng 8x8, 5 từ, ngang và dọc (xuôi), hiện từ tiếng Anh. Vừa: 9x9, 6 từ, thêm hai đường chéo xuôi, hiện nghĩa và chữ đầu. Khó: 10x10, 8 từ, đủ 8 hướng, hiện nghĩa và số chữ.
- AC2: Chọn chủ đề (kèm số từ) hoặc trộn tất cả. Chủ đề thiếu từ thì ván ít từ hơn, tối thiểu 3.
- AC3: Kéo qua các chữ để khoanh, vệt chạy theo ngón tay và bắt vào hướng gần nhất; chạm chữ đầu rồi chữ cuối cũng được. Đọc ngược vẫn tính.
- AC4: Tìm đúng thì vệt giữ một màu riêng, đọc phát âm, hiện nghĩa và câu ví dụ; chạm thẻ từ đã tìm để nghe lại.
- AC5: Gợi ý làm chữ đầu của một từ chưa tìm nhấp nháy.
- AC6: Đủ từ thì kết thúc: sao (không gợi ý 3, một hoặc hai lần 2, còn lại 1), thời gian, danh sách ôn, XP hôm nay.
- AC7: Không từ nào trong ván nằm trong từ khác (kể cả đọc ngược).
- AC8: Web chơi được bằng bàn phím; bật giảm chuyển động thì không có hiệu ứng nảy, nhấp nháy.
- AC9: App yêu cầu đăng nhập để chơi.
- AC10: Bảng không đọc ra chữ tục tiếng Anh theo bất kỳ hướng nào, trừ chữ nằm gọn trong một từ ẩn (`class`, `grass`). Chuỗi tiếng Việt không dấu chưa chặn.
- AC11: Chạm lệch nhẹ qua ô bên vẫn là chạm; chỉ tính là kéo khi ngón đi quá nửa ô.
- AC12: VoiceOver và TalkBack chọn được hai đầu của từ và nghe được gợi ý của từng từ.
- AC13: Hết từ mới thì lấy từ lâu chưa gặp nhất.
- AC14: Client cũ vẫn chơi được: `grid.words` giữ là danh sách chuỗi, dữ liệu mới nằm ở `grid.level` và `grid.entries`.

## Giữ nguyên
XP 1 mỗi từ (5, 6 hoặc 8 XP một ván), trần 20 XP mỗi ngày, ván dở hoặc dưới 1 giây mỗi từ không có XP. Server chọn từ theo cấp của người học (khoảng 70% cấp hiện tại), tránh từ mới gặp, và chấm lại từ đã tìm. Mock trộn mọi cấp; app thì theo cấp.

## Khác mock hoặc cần biết
- Server gửi kèm từ, nghĩa và vị trí chữ đầu (cho gợi ý) xuống client, nên người cố ý xem được đáp án. Trần XP ngày giới hạn việc cày.
- App dùng thêm `expo-speech` để đọc phát âm, cần build lại bản TestFlight.
- Sao, thời gian và số lần gợi ý chỉ hiển thị, không lưu.

## Trường hợp dễ lỗi (mỗi dòng có test ở `tim-tu-tasks.md`)
1. Kéo lệch hướng hoặc ra ngoài bảng: bắt vào đường thẳng gần nhất, không vượt mép.
2. Chủ đề chỉ có từ cấp cao hơn người học (du lịch toàn A2): vẫn chia được ván.
3. Kéo lại từ đã tìm: không tính lần hai.
4. Chủ đề không tồn tại hoặc dưới 3 từ: báo 409, client nói chưa đủ từ.
5. Web hoặc app cũ gửi `{ "game": "wordsearch" }`: chơi mức Dễ, trộn tất cả.
