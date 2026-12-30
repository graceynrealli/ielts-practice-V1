# FEAT-029: Lật thẻ đấu online (2 người)

Trạng thái: **bản spec để lập kế hoạch**. Yêu cầu đã duyệt: [00-yeu-cau.md](00-yeu-cau.md) (không mở lại). Các điểm đánh dấu **[MĐ]** là mặc định PM tự chọn, grace đổi được.

Căn cứ: [phân tích](../../../research/multiplayer-other-games.md) · [luật đấu v1.2](../../../research/multiplayer-rules-v1.2.md) · [ADR 0006](../../../adr/0006-realtime-multiplayer.md) · [FEAT-024](../FEAT-024-ghep-chu-dau-online/spec.md) · [Lật thẻ một người](../FEAT-019-tro-choi/lat-the-spec.md). Game gốc: Concentration / Memory.

Mock đã duyệt: https://claude.ai/artifact/7kU4AR6XGcLStSZBKXJYoU (trang "Đấu Lật thẻ"). PM chưa mở được mock khi viết spec; mock khác spec về bố cục hoặc câu chữ thì theo mock, khác về luật thì báo lại.

Spec này gồm hai phần: **Phần A** là khung đấu dùng chung (FEAT-030 cũng dùng), **Phần B** là Lật thẻ đấu. Phần A làm trước.

## 1. Mục tiêu
Hai người đã đăng nhập, ở web hoặc app, lật chung một bàn 8 cặp theo lượt để ôn cặp từ tiếng Anh và nghĩa tiếng Việt.

## 2. Người dùng và quyền
| Người dùng | Được làm |
|---|---|
| Khách (chưa đăng nhập) | Không tạo, không vào phòng, không nhận dữ liệu trận. Web theo cổng đăng nhập hiện có; app hiện lời mời đăng nhập |
| Đã đăng nhập | Tạo phòng, vào bằng mã hoặc link, chơi, đấu lại, chặn, báo cáo |
| Người ngoài phòng | Không đọc, không gửi được gì vào phòng |
| Admin (`game.manage`) | Chọn kiểu thẻ như hiện nay; không có quyền mới |

## 3. Phạm vi

**Trong:** Phần A; Lật thẻ đấu trên web và app (iOS và Android).

**Ngoài:** ghép trận người lạ, quá 2 người, chat, bảng xếp hạng, xem trận, biệt danh tự đặt, mở link thẳng vào app, gợi ý, xem trước thẻ, nhiều bàn trong một trận, đổi luật Lật thẻ một người, đấu Bắn chữ.

## Phần A: khung đấu dùng chung

### A1. Yêu cầu
- Mỗi phòng có **loại game** (Ghép chữ, Lật thẻ, Tìm từ), đặt khi tạo và không đổi trong suốt đời phòng **[MĐ]**. Phòng không ghi loại (tạo trước khi triển khai) là Ghép chữ.
- Luật và trạng thái trận tách theo từng game. Phòng, mã, sẵn sàng, bắt đầu, đấu lại, kết nối lại, giữ chỗ 30 giây, hết hạn 10 phút, một người một phòng, biệt danh, chặn, báo cáo, XP chung trần ngày: **đúng như FEAT-024 mục 3 và 4**, áp dụng chung cho mọi loại game.
- Màn lối vào (tạo phòng, nhập mã), phòng chờ, đếm ngược, mất kết nối, kết thúc phiên (phòng hết hạn, bị thiết bị khác thay), báo cáo và chặn dùng chung trên web và trên mobile; mỗi màn hiện đúng tên game và cài đặt của game.
- Một mã phòng dùng được ở lối vào của bất kỳ game nào: client mới tự mở đúng game của phòng **[MĐ]**.
- Link mời web mở đúng game. Link Ghép chữ đã gửi trước đó (`/games/ghepchu/duel?code=`) vẫn chạy.
- **Công tắc**: `DUEL_ENABLED` vẫn là công tắc tổng. Mỗi game mới có công tắc riêng, mặc định tắt **[MĐ]**. Tắt công tắc riêng thì không tạo và không vào được phòng mới của game đó; trận đang chạy chơi nốt **[MĐ]**.
- **Tương thích ngược**: app bản cũ đã cài chỉ biết Ghép chữ. Client không khai báo hỗ trợ game nào thì server coi là chỉ hỗ trợ Ghép chữ:
  - Tạo phòng theo cách cũ cho ra phòng Ghép chữ.
  - Nhập mã phòng của game khác: từ chối như không tìm thấy phòng (câu đang có sẵn trên app cũ), không chiếm chỗ, không làm rời phòng đang chờ, không tính vào số lần nhập mã sai **[MĐ]**.
  - Không bao giờ nhận dữ liệu trận của game khác.
  - `/games/duel/config` giữ nghĩa cũ của `enabled` (Ghép chữ có đấu được không) khi công tắc tổng bật.
- Lời mời (chia sẻ mã) của game mới ghi thêm: cần app bản mới nhất, hoặc chơi trên web **[MĐ]**.
- `/privacy` nói rõ lịch sử trận được lưu cho cả game mới.

### A2. Tiêu chí chấp nhận
- **AC-K1** Test hiện có của Ghép chữ đấu (luật, API, web, mobile) vẫn đạt mà không đổi kỳ vọng về hành vi; FEAT-024 AC1 đến AC13 vẫn đúng.
- **AC-K2** Bản app Ghép chữ đã phát hành trước thay đổi này chơi trọn một trận với server mới, với cả đối thủ dùng bản cũ và đối thủ dùng bản mới.
- **AC-K3** Phòng Ghép chữ và trận đang chạy được lưu trước khi triển khai vẫn khôi phục được, hoặc bị hủy đúng FEAT-024 AC8; không gây lỗi server.
- **AC-K4** Client cũ nhập mã phòng Lật thẻ hoặc Tìm từ: nhận thông báo không tìm thấy phòng; phòng đó vẫn còn chỗ; phòng cũ của người nhập không đổi. Gọi trực tiếp socket của phòng đó cũng bị từ chối.
- **AC-K5** Client mới nhập mã tại lối vào game khác thì vào đúng game của phòng.
- **AC-K6** Đang trong trận một game thì không tạo, không vào được phòng game khác; đang ở phòng chờ thì rời phòng chờ cũ khi tạo hoặc vào phòng mới.
- **AC-K7** Người bị chặn từ game này không vào được phòng nhau ở mọi game. Giới hạn 10 mã sai mỗi phút tính chung theo tài khoản.
- **AC-K8** Tổng XP game trong ngày (một người và đấu, mọi game) không vượt 20, ngày tính theo giờ Việt Nam như hiện nay.
- **AC-K9** Tắt công tắc riêng của một game mới: giao diện ẩn lối vào game đó, gọi API trực tiếp bị từ chối, game khác không đổi. Tắt `DUEL_ENABLED`: mọi đấu online tắt như FEAT-024 AC12.
- **AC-K10** `/privacy` đã cập nhật trước khi bật công tắc game mới.

## Phần B: Lật thẻ đấu

### B1. Luồng
1. Tạo phòng (chủ đề hoặc trộn tất cả) hoặc nhập mã.
2. Phòng chờ: mã, link mời, sẵn sàng, chủ phòng bắt đầu.
3. Đếm ngược 3 giây.
4. Đấu theo lượt trên bàn 16 thẻ úp.
5. Kết quả: thắng/thua/hòa, số cặp mỗi người, danh sách 8 từ và ai lấy, XP, đấu lại, báo cáo, chặn.

### B2. Luật
| Luật | Giá trị |
|---|---|
| Bàn | 1 bàn, 8 cặp (từ tiếng Anh và nghĩa tiếng Việt), 4 cột, không xem trước. Hai người thấy cùng vị trí thẻ |
| Chọn từ | Server chọn theo chủ đề, cấp của người có cấp thấp hơn, tránh từ gần đây của cả hai nếu đủ từ; giới hạn độ dài như Lật thẻ một người. 8 từ và 8 nghĩa trong bàn không trùng nhau |
| Đi trước | Server chọn ngẫu nhiên mỗi trận, kể cả đấu lại |
| Lượt | 15 giây cho một lần lật 2 thẻ; chấp nhận trễ mạng 1 giây |
| Trúng cặp | Người đó lấy cặp (thẻ ngửa, đánh dấu màu người lấy), lật tiếp với 15 giây mới |
| Sai cặp | Hai thẻ ngửa **2 giây** cho cả hai xem rồi úp, đổi lượt; đồng hồ dừng trong 2 giây này **[MĐ]** |
| Hết giờ | Mất lượt. Thẻ đang mở dở thì úp lại |
| Đã lật | Không rút lại được |
| Kết thúc | Đủ 8 cặp được lấy (chơi hết bàn dù một bên đã hơn 4 cặp **[MĐ]**) |
| Thắng | Nhiều cặp hơn thắng; bằng nhau thì hòa |
| Cả hai bỏ máy | 6 lượt liên tiếp không ai lật thẻ nào thì trận kết thúc: chưa ai lấy cặp nào thì hủy, có rồi thì tính theo số cặp hiện có **[MĐ]** |
| Mất kết nối | Giữ chỗ 30 giây, đồng hồ lượt vẫn chạy. Quá hạn thì người còn lại thắng |
| Rời trận | Bấm thoát là thua ngay |
| Hủy trận | Chưa lật thẻ nào mà có người rời **[MĐ]**; các trường hợp còn lại như FEAT-024. Không ai thắng, không XP |
| XP | 1 XP mỗi cặp lấy được, cả người thua, chung trần 20 XP mỗi ngày. Người bỏ trận và trận bị hủy không có XP |
| Từ đã gặp | Ghi cho cả hai các từ có ít nhất một thẻ đã lật **[MĐ]**. Không tính là "đã tự ghép" |
| Kiểu thẻ | Kiểu admin chọn tại lúc bắt đầu trận, giữ nguyên tới hết trận; đấu lại lấy kiểu hiện hành |
| Đấu lại | Cần cả hai đồng ý, giữ chủ đề, chia bàn mới |

**Dữ liệu được phép gửi xuống máy:** mặt thẻ (chữ và loại từ/nghĩa) chỉ của thẻ đang ngửa hoặc đã được lấy. Thẻ úp chỉ có vị trí; mã thẻ không cho suy ra cặp. Sau khi trận kết thúc được gửi đủ 8 cặp.

### B3. Tiêu chí chấp nhận
- **AC1** Đạt FEAT-024 AC1, AC2 (tạo, vào, từ chối, bắt đầu) với phòng Lật thẻ.
- **AC2** Hai người nhận cùng bàn 16 thẻ, cùng người đi trước, cùng hạn lượt. Qua nhiều trận, cả hai ghế đều có lúc đi trước.
- **AC3** Kiểm trên dữ liệu thô (HTTP và socket): trước và trong trận không tin nhắn nào chứa chữ, loại, hoặc mã cặp của thẻ chưa từng được lật; thẻ đã úp lại không còn mặt thẻ trong trạng thái gửi sau đó.
- **AC4** Không phải lượt mình, quá hạn (sau 1 giây ân hạn), lật thẻ đang ngửa hoặc đã lấy, lật thẻ thứ ba, gửi lại cùng `actionId`: bàn, điểm và lượt không đổi.
- **AC5** Trúng cặp thì cộng 1 cặp, giữ lượt, đồng hồ về 15 giây. Sai thì cả hai thấy hai thẻ 2 giây rồi úp và đổi lượt. Hết giờ thì đổi lượt và không còn thẻ mở dở.
- **AC6** Lấy đủ 8 cặp thì trận kết thúc với đúng thắng/thua/hòa (gồm 4-4 là hòa).
- **AC7** 6 lượt liên tiếp không lật thẻ cho đúng kết quả ở B2.
- **AC8** Kết nối lại trong 30 giây thấy đúng bàn, lượt, thời gian còn lại; quá hạn, thoát chủ động, cả hai rớt cho đúng kết quả; FEAT-024 AC8 (khởi động lại API) đúng.
- **AC9** XP đúng B2 và AC-K8.
- **AC10** Một người web và một người app chơi trọn một trận; app chạy được trên iOS và Android.
- **AC11** Cả 4 kiểu thẻ hiển thị được ở bản đấu trên web và app, bàn vừa màn hình điện thoại.
- **AC12** Luôn thấy đang là lượt ai, giờ còn lại, số cặp hai bên; phân biệt người lấy cặp không chỉ bằng màu (có chữ hoặc ký hiệu). Web chơi được bằng bàn phím; bật giảm chuyển động thì không có hiệu ứng lật; VoiceOver/TalkBack đọc được thẻ và lượt.
- **AC13** Đối thủ chỉ thấy biệt danh; chặn và báo cáo ở màn kết quả hoạt động.
- **AC14** Lật thẻ một người không đổi.

## 5. Bên bị ảnh hưởng
| Bên | Thay đổi |
|---|---|
| api | Phòng có loại game, luật Lật thẻ đấu, chia bàn, lịch sử và XP, công tắc theo game, tương thích client cũ |
| web | Tách màn dùng chung, lối vào đấu ở trang Lật thẻ, màn bàn và kết quả, `/privacy` |
| mobile | Như web; cần build và phát hành app mới |
| content | Không. Chủ đề cần tối thiểu 8 từ đã xuất bản mới đấu được |

`packages/shared` (kiểu, luật) do api, web, mobile cùng dùng.

## 6. Trạng thái màn hình
| Màn | Đang tải | Rỗng | Lỗi | Chưa đăng nhập |
|---|---|---|---|---|
| Lối vào | Đang kiểm tra đấu online | Không tải được danh sách chủ đề: vẫn tạo được với trộn tất cả | Công tắc tắt; mã sai; phòng đầy; chủ đề dưới 8 từ; đang trong trận khác; nhập sai quá nhiều; mất mạng (có "Thử lại") | Mời đăng nhập |
| Phòng chờ | "Đang vào phòng" | Chưa có người thứ hai: hiện mã và link mời | Chưa kết nối được; phòng hết hạn; bị thiết bị khác thay | Không vào được |
| Trận | Chờ trạng thái đầu tiên | Không áp dụng | Mất kết nối (thử lại, nhắc 30 giây); đối thủ rớt mạng (đếm ngược giữ chỗ); thao tác bị từ chối | Không vào được |
| Kết quả | Chờ XP | Trận bị hủy: nói rõ không ai thua, không XP | Đối thủ đã rời nên không đấu lại được; gửi báo cáo lỗi | Không vào được |

## 7. Phụ thuộc, rủi ro, câu hỏi mở
- Thứ tự: Phần A, rồi Lật thẻ, rồi Tìm từ.
- Q6 của bản phân tích (đề xuất đã duyệt): chơi thử Ghép chữ đấu trên điện thoại và web trước khi bật công tắc game mới.
- Rủi ro: hạn mức Neon gói miễn phí (mỗi lần lật là một hành động ghi vào database); một instance, deploy giữa trận ngắt kết nối; người chơi có thể ghi lại mặt thẻ bên ngoài (chấp nhận).
- Câu hỏi chặn: không có. Các mặc định [MĐ] chờ grace xác nhận khi chốt kế hoạch.
