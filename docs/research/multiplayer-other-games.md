# Phân tích: đấu 2 người cho Lật thẻ, Tìm từ, Bắn chữ

Trạng thái: **đề xuất, chờ grace chốt** (mục 7). Chưa phải yêu cầu để code.
Căn cứ: [luật đấu v1.2](multiplayer-rules-v1.2.md), [ADR 0006](../adr/0006-realtime-multiplayer.md), [FEAT-024](../planning/features/FEAT-024-ghep-chu-dau-online/spec.md) và code hiện tại trên `main`. Phần so với game gốc dựa trên luật chơi phổ biến, chưa tra cứu thêm và chưa thử với người học.

## 1. Đề xuất

| Thứ tự | Game | Kiểu đấu | Độ lớn (so tương đối) |
|---|---|---|---|
| 1 | **Lật thẻ** | Theo lượt, chung một bàn | Vừa, cộng phần tách khung đấu dùng chung |
| 2 | **Tìm từ** | Đua thời gian, chung một bảng, ai tìm trước lấy từ đó | Vừa |
| 3 | **Bắn chữ** | Mỗi người một bảng giống nhau, so điểm | Lớn |

## 2. Phần dùng lại được và phần phải tách

| Đã có từ đấu Ghép chữ, dùng chung được | Đang gắn riêng với Ghép chữ |
|---|---|
| Vé kết nối, gateway Socket.IO, kết nối lại, giữ chỗ 30 giây | Luật và trạng thái trận trong `packages/shared` (`puzzles`, `rounds`, `submit`, `hint`) |
| Phòng, mã mời, sẵn sàng, đấu lại | Cài đặt phòng chỉ có chủ đề và số từ; phòng chưa ghi là game nào |
| Biệt danh, chặn, báo cáo, XP chung trần ngày | Lịch sử trận lưu theo từng từ đúng/sai |
| | Màn phòng chờ trên web và app nằm trong thư mục `ghepchu/duel` |

Cần làm một lần trước game thứ hai: thêm loại game vào phòng, tách luật theo từng game, đưa màn phòng chờ ra chỗ chung. Đấu Ghép chữ phải giữ nguyên hành vi.

## 3. Lật thẻ (gốc: Concentration / Memory)

Game gốc vốn nhiều người: lần lượt lật 2 thẻ, trúng cặp thì được lật tiếp, sai thì úp lại và đổi lượt.

| Phương án | Cách chơi | Được | Mất |
|---|---|---|---|
| **A. Theo lượt, chung bàn (đề xuất)** | Đúng game gốc | Cả hai cùng nhìn mọi thẻ được lật nên gặp từ nhiều lần; trí nhớ quan trọng hơn tốc độ, hợp người trình độ thấp; chịu được mạng chậm | Có lúc phải ngồi chờ |
| B. Đua, mỗi người một bàn giống nhau | Ai ghép được nhiều cặp hơn thắng | Không phải chờ | Gần như chơi một mình cạnh nhau; lợi thế cho người bấm nhanh |

Đề xuất cho phương án A:
- Một bàn 8 cặp (4 cột), không xem trước, mỗi lượt 15 giây, hết giờ thì mất lượt.
- Nhiều cặp hơn thắng; bằng nhau thì hòa. 8 cặp chia đều 4-4 nên hòa sẽ khá thường; muốn tránh thì dùng 9 hoặc 7 cặp, phải vẽ lại lưới.
- Người đi trước chọn ngẫu nhiên.

Lưu ý kỹ thuật: bản một người gửi cả bộ bài xuống máy. Bản đấu **chỉ được gửi mặt thẻ khi thẻ được lật**. Kiểu thẻ admin chọn (4 kiểu) áp dụng cho cả bản đấu.

## 4. Tìm từ (gốc: word search; bản nhiều người là tìm đua trên cùng bảng)

| Phương án | Cách chơi | Được | Mất |
|---|---|---|---|
| **A. Chung bảng, ai trước lấy (đề xuất)** | Từ đã tìm được tô màu người tìm và khóa lại | Căng thẳng, thấy đối thủ ngay | Người giỏi hơn dễ lấy gần hết |
| B. Cùng bảng nhưng tính riêng | Cả hai đều được điểm cho từ mình tìm, so thời gian | Người yếu vẫn học đủ từ | Ít tương tác |

Đề xuất cho phương án A: dùng mức Dễ hoặc Vừa theo người có cấp thấp hơn, 120 giây, nhiều từ hơn thắng, bằng nhau thì ai đạt số đó trước thắng.

Lưu ý kỹ thuật:
- Bản một người gửi vị trí chữ đầu và danh sách từ xuống máy. Bản đấu **không gửi vị trí**, và ở mức Vừa, Khó không gửi từ; server chấm đoạn người chơi khoanh.
- Hai người khoanh cùng lúc: tin đến server trước được tính. Người mạng chậm thiệt một chút.
- Gợi ý (nếu có) do server cấp, giới hạn như Ghép chữ.
- Máy giải bảng chữ rất dễ, không chặn được gian lận bằng công cụ. Trần XP ngày giới hạn việc cày.

## 5. Bắn chữ (gốc: Puzzle Bobble / Bust-a-Move)

Bản đối kháng của game gốc: hai bảng cạnh nhau, nổ chùm lớn thì đẩy bóng sang đối thủ.

| Phương án | Cách chơi | Được | Mất |
|---|---|---|---|
| **A. So điểm (đề xuất nếu làm)** | Cùng bảng khởi đầu và cùng thứ tự từ, chơi độc lập trong 90 hoặc 120 giây, thấy điểm và tim của nhau | Dùng lại engine; không cần đồng bộ từng phát bắn | Ít đối kháng |
| B. Đẩy bóng sang nhau | Như game gốc | Đúng chất nhất | Phải đồng bộ liên tục, xử lý độ trễ; khó và nhiều lỗi nhất |

Vì sao để sau:
- Đây là game liên tục. Luật v1.2 yêu cầu server quyết kết quả, nên server phải chạy lại từng phát bắn theo nhật ký. Gói Render miễn phí yếu CPU; chưa đo.
- Máy người chơi cần biết từ và nghĩa để chạy game, nên không giấu được đáp án.
- Trên app, cấu hình hiện chỉ mở Bắn chữ cho iOS (`mobilePlatforms`), nên Android chỉ đấu được qua web.
- Người trình độ thấp vừa ngắm, vừa đọc nghĩa, vừa đua với người khác dễ quá tải.

## 6. Rủi ro chung
- **Đấu Ghép chữ chưa được xác nhận với người chơi thật.** Nên bật, chơi thử trên điện thoại và web, sửa xong rồi mới nhân ra game khác.
- **Hạn mức Neon gói miễn phí** (đã hết một lần): mỗi hành động trong trận ghi vào database, và cứ 5 giây server đọc lại phòng cho mỗi người đang ngồi trong phòng. Nên đo mức dùng khi thử Ghép chữ.
- Một instance, deploy giữa trận sẽ ngắt kết nối.
- Ít người dùng thì đấu chỉ có ích khi rủ được bạn (chưa có ghép trận ngẫu nhiên).

## 7. Cần grace chốt

| # | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | Thứ tự làm | Lật thẻ → Tìm từ → Bắn chữ |
| Q2 | Lật thẻ: theo lượt hay đua | Theo lượt (A) |
| Q3 | Tìm từ: ai trước lấy hay tính riêng | Ai trước lấy (A) |
| Q4 | Bắn chữ: làm so điểm, làm đẩy bóng, hay chưa làm | Chưa làm |
| Q5 | XP trận đấu | 1 XP mỗi cặp hoặc mỗi từ lấy được, chung trần 20 XP mỗi ngày |
| Q6 | Có thử Ghép chữ đấu online trước khi làm game tiếp | Có |
