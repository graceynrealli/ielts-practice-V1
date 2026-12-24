# FEAT-024: Ghép chữ đấu online (2 người)

Trạng thái: **đã chốt** (grace, 2026-12-24). Đang làm đợt 1.

Căn cứ: [luật đấu v1.2](../../../research/multiplayer-rules-v1.2.md) · [ADR 0006](../../../adr/0006-realtime-multiplayer.md) (Accepted) · mock đã duyệt: https://claude.ai/artifact/7kU4AR6XGcLStSZBKXJYoU (trang "Đấu Ghép chữ") · [FEAT-022](../FEAT-022-ghep-chu-moi/spec.md).

## 1. Mục tiêu
Hai người đã đăng nhập, ở web hoặc app, cùng ghép một bộ từ trong cùng thời gian và thấy kết quả theo thời gian thực.

**Không làm:** ghép trận với người lạ, quá 2 người, chia đội, chat, bảng xếp hạng, xem trận, biệt danh tự đặt, mở link mời thẳng vào app, game khác.

## 2. Luồng (theo 8 màn của mock)
1. Tạo phòng (chủ đề, số từ 10/15/20) hoặc nhập mã.
2. Phòng chờ: mã 6 ký tự, link mời; người vào sau bấm sẵn sàng, chủ phòng bấm bắt đầu.
3. Đếm ngược 3 giây.
4. Mỗi từ: nghĩa tiếng Việt, ô chữ, khay chữ, gợi ý, nút Nộp.
5. Đã nộp: thấy đúng/sai của mình, chờ đối thủ.
6. Hết lượt: lộ đáp án, chữ hai người đã ghép, thời gian; 3 giây sau sang từ mới.
7. Đối thủ rớt mạng: báo và đếm ngược giữ chỗ.
8. Kết quả: thắng/thua/hòa, từng từ, XP, đấu lại, báo cáo, chặn.

## 3. Luật
| Luật | Giá trị |
|---|---|
| Cấu trúc | Một trận là một Level; mỗi từ là một Round; hai người làm đồng thời nên không có ưu tiên lượt |
| Thời gian | 30 giây mỗi từ; chấp nhận trễ mạng 1 giây |
| Nộp | 1 lần mỗi từ, đủ ô mới nộp được, không sửa |
| Điểm | Đúng 1 điểm. Không nộp hoặc sai 0 điểm |
| Phân hòa | Bằng điểm: tổng thời gian của các từ đúng ít hơn thắng; vẫn bằng thì hòa |
| Gợi ý | 2 lượt mỗi người mỗi trận, tối đa theo `maxHintsFor` của từng từ; không trừ điểm; không dùng kho 💡 chơi một mình |
| Chọn từ | Server chọn theo chủ đề, cấp của người có cấp thấp hơn, tránh từ gần đây của cả hai nếu đủ từ |
| Mất kết nối | Giữ chỗ 30 giây, trận vẫn chạy. Quá hạn thì người còn lại thắng |
| Rời trận | Bấm thoát là thua ngay |
| Hủy trận | Chưa ai nộp từ nào mà có người rời; cả hai rớt quá hạn; server khởi động lại mà không khôi phục được hoặc có người không vào lại được trong 30 giây. Không ai thắng, không XP |
| Gợi ý | Đã đặt đúng hết hoặc chỉ sai một ô mà xin gợi ý: không mở ô nào nhưng vẫn mất một lượt |
| XP | 1 XP mỗi từ đúng, cả người thua, chung trần 20 XP game mỗi ngày. Người bỏ trận và trận bị hủy không có XP |
| Phòng | Hết hạn sau 10 phút chờ; chủ phòng thoát thì người kia thành chủ; đấu lại cần cả hai đồng ý |
| Thiết bị | Một người một phòng; kết nối mới thay kết nối cũ |

Khi Round còn mở, dữ liệu gửi cho một người **không chứa** đáp án, chữ hay đúng/sai của đối thủ, chỉ có "đã nộp hay chưa". Không phát âm trước khi lộ đáp án.

## 4. Biệt danh, báo cáo, chặn
- Người chơi nhận biệt danh tự sinh (ví dụ "Mầm 4821") ở lần đấu đầu. Không gửi tên hay email Google cho đối thủ. Ảnh đại diện là chữ cái đầu.
- Chặn: hai người không vào được phòng của nhau.
- Báo cáo: lưu lại để grace xem trong database; chưa có màn quản trị.

## 5. Tiêu chí chấp nhận
- **AC1** Tạo phòng, vào bằng mã; người thứ ba, người chưa đăng nhập và người bị chặn bị từ chối. Thử mã sai quá 10 lần một phút bị chặn theo tài khoản.
- **AC2** Trận chỉ bắt đầu khi đủ 2 người, người thứ hai sẵn sàng và chủ phòng bấm.
- **AC3** Hai người nhận cùng từ, cùng khay chữ, cùng hạn.
- **AC4** Không tin nhắn nào gửi khi Round còn mở chứa đáp án hoặc dữ liệu được bảo vệ của đối thủ (kiểm trên dữ liệu thô).
- **AC5** Nộp lần hai, nộp quá hạn, nộp Round khác, gửi lại cùng `actionId`: không đổi điểm.
- **AC6** Round đóng khi cả hai nộp hoặc hết giờ, rồi mới lộ đáp án.
- **AC7** Kết nối lại trong 30 giây thấy đúng trạng thái; quá hạn, thoát chủ động, cả hai rớt cho đúng kết quả ở mục 3.
- **AC8** Khởi động lại API giữa trận: trận chơi tiếp hoặc bị hủy, không ai bị tính thua.
- **AC9** XP đúng mục 3, không vượt trần kể cả chơi lẫn với game một người.
- **AC10** Một người web và một người app chơi trọn một trận.
- **AC11** Đối thủ chỉ thấy biệt danh; chặn và báo cáo hoạt động.
- **AC12** Tắt `DUEL_ENABLED` thì không tạo được phòng, giao diện ẩn lối vào; game một người không đổi.
- **AC13** `/privacy` nói rõ dữ liệu trận đấu và biệt danh.

## 6. Rủi ro
- Deploy giữa trận ngắt kết nối (AC8).
- Gói Render miễn phí và Neon: độ trễ và số kết nối đồng thời chưa đo.
- `keepalive.yml` chỉ chạy 07:00-22:59; ngoài giờ đó người mở phòng đầu tiên có thể chờ khoảng 1 phút.
- Người chơi có thể tra từ điển bên ngoài; chấp nhận.

## 7. Đã chốt (grace đồng ý cả 4, 2026-12-24)
| # | Điểm tôi đặt thêm khi lập kế hoạch | Quyết định |
|---|---|---|
| C1 | Biệt danh tự sinh, chưa cho đổi (mock chưa có màn đặt tên) | Đồng ý |
| C2 | Luật v1.2 mục 8 liệt kê nhiều sự kiện; kế hoạch chỉ gửi **một sự kiện trạng thái đầy đủ, đã lọc, có số phiên bản**. Đây là ngoại lệ theo mục 15: ít lỗi đồng bộ và lộ dữ liệu hơn, đổi lại gói tin lớn hơn | Đồng ý |
| C3 | Chưa ai nộp mà có người rời thì hủy, không xử thắng (mock ghi "bạn được tính thắng", đúng từ lúc đã có người nộp) | Đồng ý, sửa câu trên màn 7 khi code |
| C4 | Link mời mở bản web; app nhập mã | Đồng ý |
