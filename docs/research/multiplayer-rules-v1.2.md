# Luật game đấu online thời gian thực

Phiên bản 1.2. Trạng thái: **PROPOSED**. PO đã chốt P1 đến P6 (mục 0), các phần còn lại chưa duyệt. Chưa phải yêu cầu để code.

Dựa trên bản 1.1. Nhãn: **[SỬA]** đổi so với 1.1, **[KHÔI PHỤC]** có ở 1.0 nhưng 1.1 bỏ mất, **[MỚI]** bổ sung. Mọi con số là đề xuất, chưa đo.

## 0. Quyết định của PO

### Đã chốt (2026-12-24)

| # | Quyết định |
|---|---|
| P1 | **Làm đấu thời gian thực**, đổi hướng so với FEAT-019. Cần viết ADR (WebSocket, hạ tầng) trước khi lập kế hoạch |
| P2 | Khi Round còn mở, người đã nộp **chỉ thấy đúng/sai của mình và ai đã nộp** (mục 5) |
| P3 | Level trước hòa thì người đang có ưu tiên giữ tiếp |
| P4 | Bản đầu 2 người, không chia đội |
| P5 | Game đấu đầu tiên là **Ghép chữ** |
| P6 | Trận đấu có XP, chung trần XP game theo ngày |

## 1. Nguyên tắc chung
1. Game đấu nhóm luôn chơi online.
2. Người chơi phải cùng Room và cùng Match.
3. Trạng thái được đồng bộ theo thời gian thực.
4. Backend là nguồn thẩm quyền về trạng thái, hành động, điểm, thời gian, kết quả.
5. Mọi hành động phải được Backend kiểm tra trước khi thành trạng thái chính thức. Client chỉ gửi ý định, không gửi kết quả.
6. Mỗi game có cơ chế riêng nhưng phải theo luật chung.
7. Trạng thái và tính toán ở Client không bao giờ là chính thức.
8. **[MỚI]** Game có cả trên web và app; người dùng web đấu được với người dùng app.

## 2. Room

### 2.1. Tạo và tham gia
- Room có ID duy nhất; người tạo là Room Owner; có số người tối thiểu và tối đa.
- Chỉ người đã đăng nhập được tạo hoặc vào Room.
- **[MỚI]** Vào phòng bằng mã hoặc link mời. Bản đầu chỉ có phòng riêng, chưa ghép trận tự động. Mã phải khó đoán và bị giới hạn số lần thử.
- Không vào Match đang chạy, trừ khi game hỗ trợ vào muộn.
- Một người không ở nhiều Match đang chạy cùng lúc. **[MỚI]** Mở thiết bị hoặc tab thứ hai thì phiên mới tiếp quản, phiên cũ bị ngắt.
- **[MỚI]** Hai người cùng giành chỗ cuối: Backend chỉ nhận một.

### 2.2. Chủ phòng **[MỚI]**
- Trận chỉ bắt đầu khi mọi người đã bấm sẵn sàng và Owner bấm bắt đầu.
- Owner được mời người ra khi còn ở phòng chờ.
- Owner thoát ở phòng chờ thì quyền chuyển cho người vào sớm nhất; không còn ai thì hủy phòng. Trong trận, Owner không có quyền gì hơn người khác.

### 2.3. Trạng thái **[SỬA]**
Tách Room và Match, vì một Room có thể có nhiều Match.

| Đối tượng | Trạng thái |
|---|---|
| Room | `WAITING`, `READY`, `IN_MATCH`, `CLOSED`, `EXPIRED` |
| Match | `COUNTDOWN`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED` |
| Level, Round | `OPEN`, `CLOSED` |
| Player trong Match | `ACTIVE`, `DISCONNECTED`, `LEFT` |

- Match kết thúc thì Room về `WAITING` để đấu lại. Đấu lại là Match mới, random ưu tiên lại.
- Phòng chờ không hoạt động 10 phút thì `EXPIRED`.
- Chỉ Backend được chuyển trạng thái.

## 3. Match
Mỗi Match có: ID, danh sách người chơi, Level và Round hiện tại, trạng thái game, trạng thái hành động từng người, điểm và tiến độ, kết quả, lịch sử sự kiện.

**[MỚI]** Khi Match bắt đầu, khóa phiên bản luật và nội dung. Mọi người nhận cùng bộ câu hỏi do server chọn; đáp án không nằm trong dữ liệu gửi xuống Client.

## 4. Mô hình tương tác: MIXED

| Mô hình | Quy tắc |
|---|---|
| Đồng thời | Mọi người hành động độc lập, không chờ nhau; hành động được giữ kín tới điều kiện công bố |
| Theo lượt | Backend giữ quyền lượt; chỉ người đến lượt được hành động; hành động được nhận thì đồng bộ ngay |
| Liên tục | Thao tác liên tục; Backend kiểm tra hành động quan trọng và kết quả; game phải định nghĩa thứ tự sự kiện, tranh chấp, độ trễ |
| Kết hợp | Game ghi rõ từng pha dùng mô hình nào |

## 5. Công bố kết quả: AFTER_EACH

1. Hành động đã được Backend chấp nhận thì **không được đổi hoặc rút lại**. **[MỚI]**
2. Người chưa nộp không thấy câu trả lời hay kết quả được bảo vệ của người khác.
3. Mỗi lần có người nộp, người đủ điều kiện nhận cập nhật ngay.
4. Backend lọc nội dung theo từng người nhận, cả ở API lẫn sự kiện realtime. Ẩn ở giao diện là không đủ. **[SỬA]**

**[SỬA] Nội dung được công bố (PO chốt P2).** Người đã nộp có thể nhắn đáp án cho người chưa nộp, hoặc một người dùng hai tài khoản để xem đáp án trước, nên:

| Thời điểm | Người đã nộp thấy |
|---|---|
| Round còn mở | Đúng/sai của mình; ai đã nộp |
| Round đóng | Đáp án đúng, lựa chọn, điểm, thời gian của mọi người |

Câu chỉ có 2 lựa chọn hoặc được đoán nhiều lần thì ẩn cả đúng/sai tới khi Round đóng.

**[MỚI]** Round đóng khi mọi người `ACTIVE` đã nộp hoặc hết giờ. Người đang mất kết nối không làm Round kéo dài quá hạn.

## 6. Ưu tiên lượt: FIRST_ROUND
- Level 1 của Match mới: Backend random người đi trước và lưu lại.
- Từ Level 2: người thắng Level trước được ưu tiên ở **Round đầu**; sau đó theo luật riêng của game.
- **[KHÔI PHỤC]** Chỉ kế thừa trong cùng Room, cùng Match chưa kết thúc, và người đó còn trong Match.
- Chỉ áp dụng cho game có lượt hoặc quyền đi trước. Game đồng thời không được cố tình bắt người khác chờ.
- Game tự quyết: hòa (xem P3), nhiều người thắng, người thắng đã mất kết nối hoặc rời trận.
- **[MỚI]** Nếu đi trước là lợi thế lớn, game có thể đề xuất ngoại lệ (người thua đi trước, hoặc luân phiên) theo mục 15.

## 7. Level **[KHÔI PHỤC]**
Level hoàn thành khi mọi Round đã đóng, hoặc đạt điều kiện kết thúc đặc biệt của game. Sau đó Backend: tổng hợp kết quả, xác định thắng/thua/hòa, cập nhật điểm, đặt ưu tiên, chuyển Level, đồng bộ. Client không được tự chuyển Level.

## 8. Đồng bộ thời gian thực

Sự kiện: `PLAYER_JOINED`, `PLAYER_LEFT` **[MỚI]**, `PLAYER_READY`, `MATCH_STARTED`, `LEVEL_STARTED`, `ROUND_STARTED`, `PLAYER_ACTION_SUBMITTED`, `PLAYER_ACTION_ACCEPTED`, `PLAYER_ACTION_REJECTED` **[MỚI]**, `PLAYER_RESULT_REVEALED`, `PLAYER_PROGRESS_UPDATED`, `TURN_CHANGED`, `ROUND_COMPLETED`, `LEVEL_COMPLETED`, `NEXT_LEVEL_STARTED`, `PLAYER_DISCONNECTED`, `PLAYER_RECONNECTED`, `MATCH_COMPLETED`, `MATCH_CANCELLED` **[MỚI]**.

Mỗi sự kiện có: event ID, Match ID, Room ID, player ID, Level ID, Round ID, số thứ tự, mốc giờ server.

**[MỚI]** Không coi việc đã gửi là đã tới:
- Mỗi hành động của Client có `actionId`; Client gửi lại tới khi được xác nhận; Backend trả cùng kết quả cho cùng `actionId`.
- Client thấy số thứ tự bị hụt, hoặc vừa kết nối lại, thì tải **toàn bộ trạng thái hiện tại** (đã lọc theo quyền).

## 9. Thời gian
- Backend giữ giờ chính thức; đồng hồ ở Client chỉ để hiển thị.
- **[MỚI]** Server gửi mốc hết hạn kèm giờ server để Client bù lệch đồng hồ. Cho phép trễ mạng tối đa 1 giây sau hạn.
- **[KHÔI PHỤC]** Không nộp câu trả lời không mặc nhiên là thua; game quy định (mặc định đề xuất: 0 điểm Round đó).
- Hành động đến muộn bị từ chối; gửi trùng không tính điểm hai lần; hết giờ phải kích hoạt chuyển trạng thái.
- Mỗi game khai báo: đếm ngược, thời lượng Level và Round, hạn nộp, thời gian chờ kết nối lại, thời điểm công bố.

## 10. Mất kết nối, rời trận, hủy trận
- Xử lý: mất mạng tạm, tải lại trang, đóng ứng dụng, **app chạy nền [MỚI]**, mất kết nối khi đang nộp hoặc đang công bố.
- Backend giữ trạng thái; kết nối lại phải đúng Match, Level, Round, người chơi.
- **[MỚI]** Thời gian giữ chỗ đề xuất: 30 giây cho game nhanh, tối đa 5 phút cho game theo lượt. Quá hạn thì `LEFT`.
- **[MỚI]** Đầu hàng hoặc bấm rời trận là `LEFT` ngay, không chờ.
- **[MỚI]** Trận bị hủy, không ai thắng thua, khi: mọi người cùng mất kết nối quá hạn; server khởi động lại mà không khôi phục được; rời trận trước khi có hành động đầu tiên.
- **[KHÔI PHỤC]** Một Client đóng màn hình không tự làm Match kết thúc.

Game khai báo: có tạm dừng không, giữ hành động đang dở không, đối thủ chơi tiếp không, khi nào xử thắng.

## 11. Kết thúc Match **[KHÔI PHỤC]**
Kết thúc khi hoàn thành mọi Level, đạt điều kiện thắng chung cuộc, có người bỏ cuộc theo luật game, hoặc bị hủy. Backend lưu: người tham gia, kết quả từng Level, tổng điểm, người thắng, lý do kết thúc, giờ bắt đầu và kết thúc.

## 12. Công bằng, bảo mật, an toàn

**Chống gian lận**
- Kiểm tra tư cách thành viên và quyền trên từng request và từng kết nối.
- Không thao tác thay người khác, không sửa trạng thái, điểm, giờ; không xem Match của người ngoài.
- Không gửi hành động ngoài lượt. **[KHÔI PHỤC]**
- Xử lý an toàn hành động trùng hoặc phát lại; giới hạn tần suất gửi.
- Lưu lịch sử sự kiện quan trọng để truy vết.

**Điểm và XP [MỚI]**
- XP do server tính. Trận cộng XP chung trần XP game theo ngày (hiện 20), để hai tài khoản thông đồng không cày được.
- Trận bị hủy hoặc quá nhanh bất thường không có XP.
- Người trình độ thấp dễ nản khi tính điểm theo tốc độ: xếp theo số câu đúng trước, tốc độ chỉ để phân hòa.

**Gợi ý [MỚI]**
- Server đếm và cấp gợi ý theo `hint_limit`. Đối thủ chỉ biết số gợi ý đã dùng, không thấy nội dung.

**An toàn người chơi [MỚI]**
- Đối thủ chỉ thấy biệt danh và ảnh đại diện mặc định hoặc tự chọn; không thấy email, tên thật từ Google.
- Bản đầu không có chat tự do. Có báo cáo biệt danh và chặn người chơi.
- Cập nhật `/privacy` trước khi mở cho người dùng thật. Dự án đang giả định người dùng từ 18 tuổi, chưa xác minh.

## 13. Đặc tả riêng từng game
Luật chung không thay thế luật riêng.

| Cấu hình | Mô tả |
|---|---|
| `game_mode` | Chế độ đấu |
| `min_players`, `max_players` | Số người |
| `max_levels`, `rounds_per_level` | Số Level, Round |
| `interaction_model` | Đồng thời, theo lượt, liên tục, kết hợp (theo từng pha) |
| `action_visibility` **[KHÔI PHỤC]** | Ẩn, công khai, kết hợp |
| `result_reveal_policy` | AFTER_EACH hoặc ngoại lệ đã duyệt |
| `first_turn_strategy` **[SỬA]** | Level 1 và từ Level 2 (mặc định RANDOM rồi PREVIOUS_WINNER) |
| `priority_duration` | FIRST_ROUND hoặc riêng |
| `countdown`, `level_duration`, `round_duration`, `action_timeout` | Thời gian |
| `scoring_rule`, `tie_break` | Tính điểm, phân hòa |
| `win_condition`, `lose_condition`, `draw_condition` | Kết quả |
| `hint_limit` | Số gợi ý |
| `disconnect_policy`, `reconnect_policy`, `reconnect_grace` | Kết nối |
| `xp_rule` **[MỚI]** | XP |

Đặc tả còn phải nêu: mục tiêu chơi, loại hành động, điều kiện công bố, cách lên Level, điều kiện kết thúc Match.

## 14. Tiêu chí chấp nhận
1. Người ngoài Room hoặc Match không đọc và không gửi được gì.
2. Level 1 random người đi trước; Level sau, người thắng chỉ được ưu tiên Round đầu.
3. Người chưa nộp không lấy được dữ liệu được bảo vệ, kể cả khi đọc thẳng API hoặc tin nhắn WebSocket.
4. Gửi lại cùng `actionId` không đổi điểm.
5. Hành động ngoài lượt, quá hạn, hoặc sửa sau khi nộp bị từ chối.
6. Ngắt mạng rồi kết nối lại trong thời gian chờ thì thấy đúng trạng thái hiện tại.
7. Quá thời gian chờ, đầu hàng, cả hai cùng rớt, server khởi động lại: mỗi trường hợp ra đúng kết quả đã định.
8. **[KHÔI PHỤC]** Gọi API trực tiếp không thao túng được lượt hay kết quả.
9. Một người web và một người app chơi trọn một trận.

## 15. Duyệt và ngoại lệ
Nền tảng đề xuất: chỉ online, cùng Room và Match, mô hình kết hợp, công bố dần, ưu tiên người thắng ở Round đầu, Backend thẩm quyền, đồng bộ thời gian thực.

Ngoại lệ phải nêu: luật bị ảnh hưởng, lý do, tác động kỹ thuật và gameplay, người duyệt, và được ghi vào đặc tả game. Không coi mục PROPOSED là yêu cầu cho tới khi PO xác nhận.

## Phụ lục: căn cứ nghiên cứu (tra ngày 2026-12-24)

| Nguồn | Điều rút ra | Dùng ở |
|---|---|---|
| [Socket.IO: Delivery guarantees](https://socket.io/docs/v4/delivery-guarantees) | Mặc định chỉ gửi tối đa một lần; tin lỡ khi mất kết nối không được server gửi lại | Mục 8 |
| [Colyseus: Reconnection](https://docs.colyseus.io/room/reconnection) | Giữ chỗ có thời hạn, gợi ý 30 giây (game nhanh) đến 5 phút (theo lượt); kết nối lại nhận toàn bộ trạng thái; phân biệt rời chủ động và rớt mạng | Mục 8, 10 |
| [Render: WebSockets](https://render.com/docs/websocket) | Kết nối bị đóng khi instance bị thay, ví dụ lúc deploy | Mục 10, P1 |
| [Render: gói miễn phí](https://render.com/hosting/nodejs) | Ngủ sau 15 phút không có lưu lượng, thức lại khoảng 1 phút, có thể khởi động lại bất kỳ lúc nào | Mục 10, P1 |
| [Kahoot community](https://support.kahoot.com/hc/en-us/community/posts/26708301497491-showing-the-correct-answer-at-the-end-of-the-answering-time) | Đáp án đúng hiện khi hết giờ hoặc mọi người đã trả lời | Mục 5 |
| [Bài hướng dẫn game theo lượt](https://aplusgamesstudio.com/blog/turn-based-multiplayer-game-development) | Đồng hồ lượt, khoảng ân hạn khi rớt mạng, không gửi cho người chơi thứ họ không được thấy | Mục 9, 10, 12 |

Các đề xuất về chủ phòng, XP, biệt danh và chat là suy luận từ bối cảnh dự án, không lấy từ nguồn ngoài. Kahoot công bố sau khi mọi người trả lời, nên AFTER_EACH là lựa chọn riêng của dự án và cần thử với người chơi thật.
