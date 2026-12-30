# FEAT-032. Cấu hình thưởng XP game và thưởng ván đầu ngày

Trạng thái: grace đã chốt kế hoạch (2026-12-31), gồm cả Q1–Q4 (mục 7) và bốn điểm tech-lead nêu ở tasks.md.

## 1. Mục tiêu

1. Ván game đầu tiên hoàn thành trong ngày được cộng thêm XP, không có nút nhận. Mặc định 5 XP.
2. Admin chỉnh được XP của mọi game, kể cả cách tính (theo ván hay theo mốc), không cần phát hành lại web hay app.
3. Admin chọn XP thưởng có tính vào trần ngày hay không. Mặc định: cộng thêm ngoài trần.
4. XP game (XP ván và thưởng) được cộng vào tổng XP của người học.

Ghép chữ giữ quà +3 💡 như hiện nay.

### Hiện trạng (đã đọc code)

| Game | XP hiện nay | "Level" hiện có |
|---|---|---|
| Ghép chữ | 1 mỗi từ tự ghép được, khi xong cả ván | Không (chỉ có chủ đề, sao, độ dài ván) |
| Lật thẻ | 1 mỗi 3 cặp, tối đa 6, từ 4 cặp trở lên | Tối đa 5 bàn trong một ván (4, 6, 8, 8, 8 cặp) |
| Tìm từ | 1 mỗi từ, chỉ khi tìm đủ | Độ khó easy, mid, hard do người chơi chọn |
| Bắn chữ | 1 mỗi từ đúng, tối đa 8, thua vẫn được | Không (chơi liên tục, nhanh dần) |
| Đấu (Ghép chữ, Lật thẻ, Tìm từ) | 1 mỗi điểm; trận hủy hoặc người bỏ trận được 0 | Riêng đấu Tìm từ có độ khó |

- Trần 20 XP/ngày dùng chung mọi game, là hằng số trong code. Ngày tính theo múi giờ client gửi; đấu cố định giờ Việt Nam.
- XP game **không** vào tổng XP (chip đầu trang, trang của tôi chỉ cộng XP bài học). Nó chỉ hiện ở màn kết quả và thanh "XP game hôm nay". Việc này đổi: xem AC27–AC30.
- `/admin/xp` hiện chỉ có XP bài học. `/admin/games` chỉ có kiểu thẻ Lật thẻ.

## 2. Người dùng và quyền

| Người dùng | Quyền |
|---|---|
| Khách | Không chơi được game như hiện nay, nên không có XP game và thưởng |
| Đã đăng nhập | Chơi, nhận XP và thưởng cho tài khoản của mình |
| Admin có `xp.manage` | Xem và sửa cấu hình XP game **[Đề xuất: dùng lại quyền này]** |
| Admin không có `xp.manage` | Không xem, không sửa được |

## 3. Phạm vi

### Quy tắc XP theo ván

Admin đặt cho từng game, chơi một mình và đấu đặt riêng. Ba cách tính:

| Cách tính | Ý nghĩa | Áp dụng cho |
|---|---|---|
| Theo từ/cặp | X XP mỗi N từ/cặp đúng, có mức tối đa một ván (để trống = không giới hạn) | Mọi game, mọi trận đấu |
| Một lần mỗi ván | X XP cố định khi ván đủ điều kiện, không phụ thuộc số từ | Mọi game, mọi trận đấu |
| Theo level | Lật thẻ: XP cho từng bàn vượt qua (5 ô, cộng dồn). Tìm từ: XP cố định theo easy/mid/hard khi tìm đủ | Chỉ Lật thẻ và Tìm từ chơi một mình |

Mặc định giữ đúng hành vi hiện nay: mọi mục "Theo từ/cặp", X = 1; N = 1 (Lật thẻ chơi một mình N = 3, tối đa 6; Bắn chữ tối đa 8). Phát hành xong, thay đổi duy nhất người học thấy là thưởng ván đầu ngày.

XP theo ván (mọi cách tính) vẫn nằm trong trần ngày. Trần ngày cũng chỉnh được, mặc định 20.

### Thưởng ván đầu ngày

- Một lần mỗi ngày cho mỗi tài khoản, chung mọi game, gồm cả Ghép chữ và trận đấu.
- **[Đề xuất]** "Ngày" của thưởng là ngày theo giờ Việt Nam (UTC+7), không theo múi giờ client gửi. Lý do: nếu theo client, đổi múi giờ là nhận được nhiều lần trong một ngày. Trần ngày giữ cách tính ngày như hiện nay (ngoài phạm vi sửa).
- **[Đề xuất]** Ván đủ điều kiện nhận thưởng (độc lập với số XP admin đặt):

| Game | Điều kiện |
|---|---|
| Ghép chữ | Đi hết ván, không quá nhanh, tự ghép được ít nhất 1 từ |
| Lật thẻ | Xong ít nhất bàn đầu (4 cặp), không quá nhanh |
| Tìm từ | Tìm đủ từ, không quá nhanh |
| Bắn chữ | Server tính được ít nhất 5 từ đúng; thua vẫn tính |
| Đấu | Trận không bị hủy, người chơi không bỏ trận, có ít nhất 1 điểm |

- Cấu hình: số XP (mặc định 5, 0 = tắt) và "tính vào trần ngày" (mặc định tắt).

### Ngoài phạm vi

- Tính XP game vào mục tiêu ngày, streak (chỉ cộng vào tổng XP).
- XP bài học (ba mức dễ/vừa/khó) và quà 💡 của Ghép chữ.
- Tạo level mới cho Ghép chữ, Bắn chữ.
- Tính lại XP các ván đã chơi.
- Đổi luật chơi, điểm, sao; thêm chống gian lận ngoài các điều kiện trên; thông báo đẩy.
- Bắn chữ trên nền tảng app chưa mở (hiện chỉ iOS) giữ nguyên.

## 4. Tiêu chí chấp nhận

### Thưởng ván đầu ngày

- **AC1.** Với cấu hình mặc định, ván đủ điều kiện đầu tiên trong ngày được XP của ván cộng thêm 5 XP thưởng. Ván đủ điều kiện thứ hai cùng ngày, ở cùng game hay game khác, không có thưởng.
- **AC2.** Ván không đủ điều kiện (bỏ dở, quá nhanh, chưa đạt ngưỡng, trận hủy, người bỏ trận) không có thưởng và không làm mất lượt thưởng của ngày.
- **AC3.** Gửi lại kết quả của một ván (cả trận đấu được ghi lại sau khi server khởi động lại) không cộng XP thêm lần nào và trả cùng số XP thưởng như lần đầu.
- **AC4.** Hai ván của một tài khoản kết thúc cùng lúc (hai thiết bị): đúng một ván có thưởng.
- **AC5.** Server tự quyết điều kiện và số XP. Client gửi số XP, cờ thưởng hay điểm tự khai đều không đổi kết quả.
- **AC6.** Đã nhận thưởng trong ngày Việt Nam, gửi `tzOffsetMinutes` khác không nhận thêm được. Qua 00:00 giờ Việt Nam thì nhận lại được.
- **AC7.** "Không tính vào trần" (mặc định): người đã đủ 20 XP vẫn nhận đủ 5 XP thưởng nếu chưa nhận trong ngày, và XP thưởng không làm giảm phần XP ván còn được nhận.
- **AC8.** "Tính vào trần": XP ván cộng trước, thưởng sau; tổng XP game trong ngày không vượt trần; phần vượt bị cắt. Thưởng bị cắt còn 0 vẫn coi là đã dùng lượt của ngày.
- **AC9.** Thưởng đặt 0: không cộng, không hiện dòng chữ thưởng nào. Bật lại trong ngày thì ván đủ điều kiện tiếp theo được thưởng nếu hôm đó chưa nhận XP thưởng nào.

### Cấu hình ở admin

- **AC10.** Người có `xp.manage` xem và sửa được: cách tính và tham số của từng game (một mình và đấu), số XP thưởng, cờ tính vào trần, trần ngày. Người không có quyền nhận 403 ở API và không thấy mục trên web.
- **AC11.** Khi chưa ai lưu cấu hình, giá trị hiển thị và XP tính ra đúng như mặc định ở mục 3 (các test XP hiện có vẫn đúng, trừ phần thưởng thêm).
- **AC12.** Chỉ nhận số nguyên: XP từ 0 đến 1000, N từ 1 đến 1000, mức tối đa một ván và trần từ 0 đến 1000. Giá trị sai bị từ chối, báo lỗi đúng ô, không lưu gì.
- **AC13.** Game không có level không chọn được "Theo level" (cả giao diện lẫn API).
- **AC14.** "Một lần mỗi ván": ván đủ điều kiện được đúng X XP; ván không đủ điều kiện được 0.
- **AC15.** "Theo từ/cặp": XP bằng `floor(số đúng / N) × X`, không quá mức tối đa. Điều kiện được tính XP của từng game giữ như hiện nay.
- **AC16.** "Theo level", Lật thẻ: qua bàn 1 và 2 (10 cặp) được tổng XP của ô bàn 1 và bàn 2; bàn đang dở không tính. Tìm từ: XP theo đúng độ khó mà server đã lưu khi chia ván, không theo client gửi.
- **AC17.** Hai người cùng sửa: người lưu sau được báo đã có thay đổi, không ghi đè âm thầm.
- **AC18.** Mỗi lần lưu có đổi giá trị ghi một dòng nhật ký (ai, giá trị cũ, mới). Lưu không đổi gì thì không ghi.
- **AC19.** Cấu hình mới áp dụng cho ván **kết thúc** sau đó, trễ tối đa 30 giây, không cần deploy. Ván đã tính không đổi.
- **AC20.** Hạ trần xuống thấp hơn XP đã nhận trong ngày: không trừ XP, các ván sau được 0 XP ván.

### Web và app

- **AC21.** Màn trước ván của cả bốn game, web và app, hiện khi chưa nhận: "Ván đầu hôm nay: thưởng +N XP" (N theo cấu hình). Đã nhận: "Đã nhận thưởng ván đầu hôm nay". N = 0: chỉ còn dòng hiện nay.
- **AC22.** Không tải được trạng thái thưởng thì màn trước ván giữ dòng chữ hiện nay, vẫn bắt đầu chơi được, không hiện số đoán.
- **AC23.** Màn kết quả của bốn game và ba kiểu đấu, web và app, có dòng riêng "Thưởng ván đầu ngày +N XP" khi ván được thưởng; N là số thực cộng. Không được thưởng thì không có dòng này.
- **AC24.** Câu "Hôm nay bạn đã đạt trần XP từ game" và thanh XP hôm nay đúng ở cả hai chế độ trần: không hiện số kiểu 25/20; khi thưởng ngoài trần, thanh không tính phần thưởng.
- **AC25.** Bản app cũ chạy với API mới: chơi, đấu, nộp kết quả không lỗi; thưởng vẫn được cộng ở server dù bản cũ không hiện dòng thưởng; không có số mâu thuẫn trên màn.
- **AC26.** Không thêm việc hỏi database định kỳ: cấu hình và trạng thái thưởng chỉ đọc khi mở màn trước ván, kết thúc ván hoặc mở admin (có thể dùng bộ nhớ đệm), để không tốn thêm hạn mức Neon khi không ai chơi.

### Tổng XP

- **AC27.** Tổng XP (chip đầu trang, trang "Của tôi", web và app) bằng XP bài học cộng XP ván (một mình, Bắn chữ, đấu) cộng XP thưởng.
- **AC28.** Ván đã chơi trước khi phát hành cũng được cộng vào tổng XP (lấy XP đã lưu của từng ván, không tính lại theo cấu hình mới).
- **AC29.** Sau khi một ván được cộng XP, tổng XP trên màn cập nhật mà không cần đăng nhập lại.
- **AC30.** Chia XP theo ba mức dễ/vừa/khó vẫn chỉ gồm XP bài học; nơi nào hiện cả chia mức và tổng thì có thêm mục "Game" để các số cộng lại khớp nhau. Bản app cũ không lỗi khi nhận thêm trường này.

## 5. Bên bị ảnh hưởng

| Bên | Việc |
|---|---|
| api | Lưu cấu hình và XP thưởng tách khỏi XP ván; tính XP ba đường (một mình, Bắn chữ, đấu); điểm cuối admin; trạng thái thưởng hôm nay; migration; nhật ký. Cần `api-contract.yaml` |
| web | Mục "XP trò chơi" ở `/admin/xp`; dòng thưởng ở màn trước ván và màn kết quả |
| mobile | Dòng thưởng ở màn trước ván và màn kết quả (không có admin) |
| shared | Luật XP nhận cấu hình thay cho hằng số; schema mở rộng, tương thích bản cũ |
| content | Không |

### Rủi ro

- Client đã nhận đáp án Lật thẻ, Tìm từ, Bắn chữ nên script có thể giả ván hợp lệ. Thưởng một lần mỗi ngày nên thiệt hại tối đa là N XP/ngày/tài khoản.
- "Một lần mỗi ván" với X lớn khuyến khích chơi ván ngắn; trần ngày là chốt chặn.
- "Tính vào trần" bật lên thì thưởng gần như không tăng tổng XP của người chơi đủ trần.

## 6. Trạng thái màn hình

| Màn | Đang tải | Rỗng | Lỗi | Chưa đăng nhập |
|---|---|---|---|---|
| Trước ván | Dòng chữ hiện nay, không chặn nút chơi | Thưởng = 0: dòng chữ hiện nay | Như AC22 | Như hiện nay (mời đăng nhập), không hiện số thưởng |
| Kết quả ván | "Đang lưu XP" như hiện nay | Không được thưởng: không có dòng thưởng | Chưa gửi được: như hiện nay, không hứa XP; thử lại thành công thì hiện đúng (AC3) | Không áp dụng |
| Kết quả đấu | "Đang tính XP" như hiện nay | Như trên | Server chưa ghi được thì gửi XP sau, như hiện nay | Không áp dụng |
| Admin XP trò chơi | Khung chờ | Chưa lưu lần nào: hiện mặc định | Tải lỗi có "Thử lại"; lưu lỗi giữ nguyên giá trị đã nhập | Theo trang đăng nhập admin hiện có |

## 7. Quyết định của grace (2026-12-31)

| # | Câu hỏi | Quyết định |
|---|---|---|
| Q1 | Cách tính XP | Đúng ba cách ở mục 3; "một lần" là một lần mỗi ván; không tạo level mới cho Ghép chữ, Bắn chữ |
| Q2 | Thưởng ván đầu ngày | Một lần chung cho mọi game |
| Q3 | XP game và tổng XP | Gộp vào tổng XP ngay trong việc này |
| Q4 | Trần ngày | Admin chỉnh được, mặc định 20 |
