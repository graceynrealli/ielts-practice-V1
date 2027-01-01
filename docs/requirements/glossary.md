# Bảng thuật ngữ

Phiên bản 1.1, 02/01/2027.

| Thuật ngữ | Nghĩa trong dự án |
|---|---|
| A1, A2, B1, B2, C1, C2 | Sáu trình độ theo khung CEFR; dùng làm "trình độ" của bài |
| IELTS | Kỳ thi tiếng Anh quốc tế; mục tiêu dài hạn của app |
| CEFR | Khung tham chiếu ngôn ngữ châu Âu |
| Track / Lộ trình | Cách nhóm bài: `grammar` (Ngữ pháp), `cefr`, `ielts` |
| Bài (lesson) | Một đơn vị học gồm lý thuyết và bài tập; có mã như `a1-12-hien-tai-don` |
| Phiên bản bài (lesson version) | Bản nháp hoặc đã xuất bản của một bài |
| Xuất bản (publish) | Làm bản nháp thành bản học viên thấy |
| Cấp bài tập (exercise) | Nhóm câu cùng loại trong bài, mang nhãn mức |
| Mức / cấp độ khó | Dễ (easy), Vừa (medium), Khó (hard) |
| Phần | Bước nhỏ trong một lượt luyện ("Phần 1/2") |
| Loại bài | `choice`, `tap`, `fill`, `fix`, `order`, `translate`, `open` |
| Đạt | Đúng mọi câu chấm được của mức |
| Làm lại câu sai (`retry`) | Chế độ ôn câu sai; không đổi trạng thái, không XP |
| XP | Điểm thưởng khi đạt một mức lần đầu |
| Chuỗi (streak) | Số ngày liên tiếp có ít nhất một lần làm bài |
| Combo | Số câu đúng liên tiếp (âm thanh ở 5 và 10) |
| Mầm | Linh vật của app |
| Khách (guest) | Người chưa đăng nhập; dữ liệu ở máy |
| Cổng đăng nhập | Cơ chế chuyển người chưa đăng nhập về `/welcome` |
| BFF | Lớp route Next.js đặt cookie phiên, gọi API thay trình duyệt |
| JWT | Token xác thực: access 15 phút, refresh 30 ngày |
| RBAC | Phân quyền theo vai trò; vai trò là tập quyền |
| CMS | Trang `/admin` soạn bài |
| Khóa lạc quan (`rowVersion`) | Cách chặn ghi đè khi nhiều người sửa cùng bản |
| Seed | Nhập bài từ file JSON vào DB |
| ADR | Architecture Decision Record: ghi quyết định kiến trúc (`docs/adr/`) |
| FEAT-NNN | Mã tính năng; tài liệu ở `docs/planning/features/` |
| BRD, SRS | Tài liệu yêu cầu nghiệp vụ, đặc tả yêu cầu phần mềm |
| FR, NFR, BR, UC, TC | Mã yêu cầu chức năng, phi chức năng, nghiệp vụ, use case, ca kiểm thử |
| Agent | Vai trò AI làm việc theo `tasks.md`: pm, tech-lead, frontend, backend, content, reviewer |
| Expo, Expo Go | Nền tảng và app thử cho mobile React Native |
| Render, Neon, Vercel, Fly.io | Nhà cung cấp hạ tầng (API, Postgres, web, phương án API trả phí) |

## Thuật ngữ thêm từ FEAT-018 đến FEAT-038
| Thuật ngữ | Chữ trên giao diện | Tên trong code | Nghĩa |
|---|---|---|---|
| Trang chủ | "Trang chủ", "Học tiếp", "Luyện thêm" | `HomeView`, `continueItems` | Màn đầu, đưa người học về chỗ đang dở |
| Bảng IPA | "Phát âm", "Bảng IPA" | `/phat-am`, `IPA_SOUNDS` | 41 âm giọng Mỹ kèm âm mẫu và hình miệng |
| Bộ thẻ từ | "Bộ thẻ từ", "Từ vựng CEFR" | `CourseDeck`, `deck` | Bộ từ theo cấp CEFR trong khoá từ vựng |
| Bài thẻ | "Bài n", "Bài thẻ" | `CourseLesson`, đơn vị `cards` | Một bài gồm các thẻ từ |
| Thẻ từ | "Học thẻ", "Lật thẻ" (nút) | `CourseCard` | Từ, nghĩa, loại từ, IPA, ví dụ |
| Hướng học | "Từ → Nghĩa", "Nghĩa → Từ" | `dir=reverse` | Mặt trước của thẻ là từ hay nghĩa |
| Bài tập từ vựng | "Bài tập", "Chọn độ khó" | `buildCourseQuiz`, `COURSE_PASS_PERCENT` | Đề dựng từ thẻ; đạt từ 80% |
| Kho từ | "Kho từ cho game" | `vocab` | Từ dùng cho các game |
| Chủ đề từ | "Chủ đề", "Trộn tất cả" | `topic` | Nhóm từ để chọn khi chơi |
| Lật thẻ | "Lật thẻ" | `memory` | Game ghép cặp từ Anh và nghĩa Việt |
| Kiểu thẻ game | "Lá bài", "Hạt tròn", "Tổ ong", "Bàn bài" | `MemoryStyle`: `cards`, `seeds`, `hive`, `table` | Kiểu hiển thị bàn Lật thẻ |
| Ghép chữ | "Ghép chữ" | `ghepchu` | Điền chữ còn thiếu theo nghĩa |
| Gợi ý | "💡 Mở 1 chữ", "Kho gợi ý", "Quà hôm nay" | `hint`, `hintWallet`, `gift` | Số lượt mở chữ trong Ghép chữ |
| Ván ôn | "Ôn n từ" | `reviewOf` | Ván gồm các từ chưa đúng ngay lần đầu |
| Tìm từ | "Tìm từ" | `wordsearch` | Khoanh từ trong bảng chữ |
| Bắn chữ | "Bắn chữ", "bóng nổ", "tim" | `banchu`, `BAN_CHU` | Bắn bóng mang từ đúng nghĩa |
| Ván | "Ván mới" | `round`, `roundId` | Một lượt chơi do server chia |
| Một người | "▶ Oánh solo" | `solo` | Chơi một mình |
| Đấu online | "⚔️ Rủ bạn so tài" | `duel`, `/games/duel` | Hai người chơi thời gian thực |
| Phòng, mã phòng | "Phòng chờ", "Mã phòng", "Sao chép link mời" | `room`, `code` | Nơi hai người gặp nhau; mã 6 ký tự |
| Chủ phòng, khách trong phòng | "Chủ phòng", "Khách" | `ownerSeat` | "Khách" ở đây là người được mời, khác "khách" chưa đăng nhập |
| Sẵn sàng, Đấu lại | "Sẵn sàng", "Bắt đầu", "Đấu lại" | `ready`, `rematch` | Bước đồng ý trước trận |
| Nối lại | "Mất kết nối. Đang nối lại…" | `graceMs`, `recover` | 30 giây giữ chỗ khi rớt mạng |
| Ticket | (không hiện) | `DuelTicket` | Vé dùng một lần để nối socket |
| Chặn, báo cáo | "Báo cáo hoặc chặn", "Chặn người này" | `report`, `block` | Xử lý người chơi gây khó chịu |
| Trần XP game | "Trần XP game mỗi ngày" | `dailyCap` | XP tối đa từ mọi game trong ngày |
| Thưởng ván đầu | "Thưởng ván đầu ngày (XP)" | `firstWin`, `xpBonus` | XP thêm cho ván đủ điều kiện đầu ngày |
| Khoá học | "Khoá học" | `program` | Tập nhóm và bài (ADR 0007); ba khoá hệ thống |
| Nhóm | "Nhóm trong khoá" | `group` | Mục con của khoá |
| Thang trình độ | "Thang trình độ" | `levelScale` | Danh sách mức để xếp bài |
| Chỗ xếp bài | "Chỗ xếp bài" | `placement`, `unit` | Vị trí của bài trong một khoá |
| Trạng thái nội dung | "Nháp", "Chờ duyệt", "Đã xuất bản", "Đã lưu trữ", "Ẩn" | `draft`, `in_review`, `published`, `archived`, `hidden` | Vòng đời nội dung |
| Xem trước nhập | "Giống hệt", "Đang có nháp" | `ImportStatus`, `dryRun` | Kiểm file trước khi nhập |
| Quyền mới | (màn "Vai trò & quyền") | `vocab.*`, `game.manage`, `program.manage` | Quyền từ vựng, kiểu thẻ game, khoá học |

