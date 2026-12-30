# FEAT-030: Tìm từ đấu online (2 người)

Trạng thái: **bản spec để lập kế hoạch**. Yêu cầu đã duyệt: [00-yeu-cau.md](00-yeu-cau.md) (không mở lại). Các điểm đánh dấu **[MĐ]** là mặc định PM tự chọn, grace đổi được.

Căn cứ: [phân tích](../../../research/multiplayer-other-games.md) · [luật đấu v1.2](../../../research/multiplayer-rules-v1.2.md) · [ADR 0006](../../../adr/0006-realtime-multiplayer.md) · [FEAT-024](../FEAT-024-ghep-chu-dau-online/spec.md) · [Tìm từ một người](../FEAT-019-tro-choi/tim-tu-spec.md). Game gốc: word search, bản nhiều người là tìm đua trên cùng bảng.

Mock đã duyệt: https://claude.ai/artifact/7kU4AR6XGcLStSZBKXJYoU (trang "Đấu Tìm từ thời gian thực"). PM chưa mở được mock khi viết spec; mock khác spec về bố cục hoặc câu chữ thì theo mock, khác về luật thì báo lại.

**Phụ thuộc:** khung đấu dùng chung ở [FEAT-029 Phần A](../FEAT-029-lat-the-dau-online/spec.md) (AC-K1 đến AC-K10, gồm công tắc riêng theo game và tương thích app cũ). Áp dụng nguyên cho Tìm từ, không lặp lại ở đây.

## 1. Mục tiêu
Hai người đã đăng nhập, ở web hoặc app, cùng tìm từ tiếng Anh trên một bảng chữ; ai tìm trước lấy từ đó.

## 2. Người dùng và quyền
| Người dùng | Được làm |
|---|---|
| Khách (chưa đăng nhập) | Không tạo, không vào phòng, không nhận dữ liệu trận |
| Đã đăng nhập | Tạo phòng, vào bằng mã hoặc link, chơi, đấu lại, chặn, báo cáo |
| Người ngoài phòng | Không đọc, không gửi được gì vào phòng |

## 3. Phạm vi

**Trong:** Tìm từ đấu trên web và app (iOS và Android), dùng khung chung.

**Ngoài:** mức Khó, gợi ý **[MĐ]**, chọn mức hoặc thời lượng bằng tay **[MĐ]**, thấy vệt đang kéo của đối thủ **[MĐ]**, ghép trận người lạ, quá 2 người, chat, bảng xếp hạng, xem trận, mở link thẳng vào app, đổi luật Tìm từ một người.

## Luồng
1. Tạo phòng (chủ đề hoặc trộn tất cả) hoặc nhập mã.
2. Phòng chờ: mã, link mời, sẵn sàng, chủ phòng bắt đầu.
3. Đếm ngược 3 giây.
4. Đua 120 giây trên cùng bảng.
5. Kết quả: thắng/thua/hòa, từng từ và ai lấy, vị trí các từ còn sót, XP, đấu lại, báo cáo, chặn.

## Luật
| Luật | Giá trị |
|---|---|
| Mức | Theo người có cấp thấp hơn: cấp A1 chơi Dễ, từ A2 trở lên chơi Vừa **[MĐ]** |
| Bảng | Như bản một người: Dễ 8x8, 5 từ, ngang và dọc; Vừa 9x9, 6 từ, thêm hai chéo xuôi. Không từ nào nằm trong từ khác; không đọc ra chữ tục (AC7, AC10 của bản một người) |
| Chọn từ | Server chọn theo chủ đề, cấp của người thấp hơn, tránh từ gần đây của cả hai nếu đủ từ. Chủ đề thiếu từ thì ít từ hơn, tối thiểu 3 |
| Danh sách từ | Dễ: từ tiếng Anh và nghĩa. Vừa: nghĩa, chữ đầu, số chữ |
| Thời gian | 120 giây; còn 10 giây đổi màu cảnh báo; không tạm dừng; chấp nhận trễ mạng 1 giây |
| Khoanh | Kéo, hoặc chạm chữ đầu rồi chữ cuối; đọc ngược vẫn tính (AC3, AC11 của bản một người). Đoạn thẳng đọc ra một từ chưa ai lấy thì được tính |
| Tranh từ | Đoạn khoanh đến server trước được tính; người sau được báo từ đã bị lấy |
| Từ đã lấy | Khóa, tô màu người lấy trên cả hai máy, hiện từ tiếng Anh và nghĩa cho cả hai |
| Phát âm | Đọc cho người vừa lấy từ; cả hai chạm thẻ từ đã lấy để nghe lại **[MĐ]** |
| Khoanh sai | Không trừ điểm. Tối đa 2 lần gửi mỗi giây mỗi người để chặn dò bảng **[MĐ]** |
| Kết thúc | Hết 120 giây, hoặc mọi từ đã được lấy |
| Thắng | Nhiều từ hơn thắng. Bằng nhau thì người đạt số đó trước (theo giờ server) thắng. 0-0 là hòa **[MĐ]** |
| Mất kết nối | Giữ chỗ 30 giây, đồng hồ vẫn chạy. Quá hạn thì người còn lại thắng. Hết 120 giây khi còn trong hạn giữ chỗ thì tính kết quả bình thường |
| Rời trận | Bấm thoát là thua ngay |
| Hủy trận | Chưa ai lấy được từ nào mà có người rời; các trường hợp còn lại như FEAT-024. Không ai thắng, không XP |
| XP | 1 XP mỗi từ lấy được, cả người thua, chung trần 20 XP mỗi ngày. Người bỏ trận và trận bị hủy không có XP |
| Từ đã gặp | Ghi cho cả hai mọi từ trên bảng khi trận đã vào giai đoạn chơi **[MĐ]** |
| Đấu lại | Cần cả hai đồng ý, giữ chủ đề, tính lại mức, chia bảng mới |

**Dữ liệu được phép gửi xuống máy:** bảng chữ; danh sách theo mức; vị trí và từ của những từ **đã được lấy**. Không gửi vị trí của từ chưa lấy; ở mức Vừa không gửi từ tiếng Anh, câu ví dụ hay âm thanh phát âm của từ chưa lấy. Sau khi trận kết thúc được gửi đủ.

## 4. Tiêu chí chấp nhận
- **AC1** Đạt FEAT-024 AC1, AC2 (tạo, vào, từ chối, bắt đầu) với phòng Tìm từ.
- **AC2** Hai người nhận cùng bảng, cùng danh sách, cùng hạn. Cặp người chơi có một người A1 cho bảng Dễ; cả hai từ A2 trở lên cho bảng Vừa.
- **AC3** Kiểm trên dữ liệu thô (HTTP và socket): trước và trong trận không có vị trí của từ chưa lấy; mức Vừa không có từ tiếng Anh hay câu ví dụ của từ chưa lấy.
- **AC4** Server chấm: đoạn không thẳng, ra ngoài bảng, không đúng từ nào, từ đã lấy, gửi sau hạn (quá 1 giây ân hạn), gửi lại cùng `actionId` đều không đổi điểm.
- **AC5** Hai người gửi cùng một từ gần như cùng lúc: chỉ người đến server trước được 1 điểm; cả hai thấy cùng một người lấy.
- **AC6** Kết thúc đúng khi hết giờ hoặc hết từ; kết quả đúng các trường hợp hơn điểm, bằng điểm (ai đạt trước), 0-0.
- **AC7** Gửi quá 2 lần mỗi giây bị từ chối, không đổi trạng thái, báo cho người chơi.
- **AC8** Kết nối lại trong 30 giây thấy đúng bảng, từ đã lấy, thời gian còn lại; quá hạn, thoát chủ động, cả hai rớt cho đúng kết quả; FEAT-024 AC8 (khởi động lại API) đúng.
- **AC9** XP đúng bảng Luật và FEAT-029 AC-K8.
- **AC10** Một người web và một người app chơi trọn một trận; app chạy được trên iOS và Android; bảng 9x9 khoanh được trên điện thoại.
- **AC11** Luôn thấy giờ còn lại và số từ hai bên; phân biệt người lấy từ không chỉ bằng màu. Web chơi được bằng bàn phím; VoiceOver/TalkBack chọn được hai đầu từ (AC12 của bản một người); bật giảm chuyển động thì không có hiệu ứng nảy, nhấp nháy.
- **AC12** Đối thủ chỉ thấy biệt danh; chặn và báo cáo ở màn kết quả hoạt động.
- **AC13** Tìm từ một người không đổi (gồm AC14 tương thích client cũ của bản một người).

## 5. Bên bị ảnh hưởng
| Bên | Thay đổi |
|---|---|
| api | Luật Tìm từ đấu, chia bảng, chấm đoạn khoanh, giới hạn tần suất, lịch sử và XP |
| web | Lối vào đấu ở trang Tìm từ, màn bảng và kết quả |
| mobile | Như web; cần build và phát hành app mới |
| content | Không |

`packages/shared` (kiểu, luật) do api, web, mobile cùng dùng.

## 6. Trạng thái màn hình
Lối vào, phòng chờ, trận, kết quả dùng khung chung, như [FEAT-029 mục 6](../FEAT-029-lat-the-dau-online/spec.md). Phần riêng của Tìm từ:

| Màn | Đang tải | Rỗng | Lỗi | Chưa đăng nhập |
|---|---|---|---|---|
| Lối vào | Như khung chung | Như khung chung | Chủ đề dưới 3 từ: báo chưa đủ từ | Mời đăng nhập |
| Trận | Chờ bảng | Chưa ai lấy từ nào: hai điểm là 0 | Từ vừa bị đối thủ lấy; khoanh quá nhanh; mất mạng nên chưa gửi được (đoạn khoanh không được tính) | Không vào được |
| Kết quả | Chờ XP | 0-0: hòa, vẫn hiện các từ và vị trí | Như khung chung | Không vào được |

## 7. Rủi ro và câu hỏi mở
- Người giỏi hơn dễ lấy gần hết (chấp nhận theo phương án A đã duyệt). Người mạng chậm thiệt khi tranh từ.
- Máy giải bảng chữ rất dễ, không chặn được gian lận bằng công cụ; trần XP ngày giới hạn việc cày.
- Ở mức Dễ từ tiếng Anh hiển thị sẵn, nên chỉ vị trí được giấu.
- Câu hỏi chặn: không có. Các mặc định [MĐ] chờ grace xác nhận khi chốt kế hoạch.
