# FEAT-022: Ghép chữ bản mới (web và mobile)

Nguồn: [00-yeu-cau.md](00-yeu-cau.md), bản mock chơi được [mock/ghep-chu.html](mock/ghep-chu.html). Thay phần V2 của [FEAT-019](../FEAT-019-tro-choi/spec.md). Trạng thái: **chờ grace chốt**.

## 1. Mục tiêu
Người học trình độ thấp ôn chính tả từ vựng trong một game có cảm giác là game thật: chọn chủ đề trên bản đồ, mỗi từ đúng nở một bông hoa, bí thì có gợi ý nhưng không được dựa hẳn vào gợi ý.

Không làm: mua gợi ý bằng tiền, quảng cáo, đổi XP lấy gợi ý, bảng xếp hạng, chơi nhiều người, chơi offline, tab quản lý từ ở `/admin`.

## 2. Cách xây (đã cân nhắc)
| Cách | Được | Mất | Chọn |
|---|---|---|---|
| Server giữ trạng thái ván và kho gợi ý | Kho gợi ý đúng trên mọi thiết bị, không sửa được từ client | Thêm bảng và endpoint; mỗi từ tốn 1 lần gọi mạng | **Chọn** |
| Client tự tính, server chỉ lưu số dư | Nhanh, ít code | Sửa số dư tùy ý; web và mobile phải lặp luật | Không |
| Lưu cục bộ như mock | Rẻ nhất | Đổi máy mất hết | Không |

Ván gửi xuống client **có cả từ tiếng Anh** (cần cho phát âm và câu ví dụ, giống Tìm từ bản mới). Vì vậy đọc trước đáp án là được; chống gian lận XP không phải mục tiêu (trần 20 XP/ngày đã giới hạn), mục tiêu là kho gợi ý nhất quán.

## 3. Luồng
Bản đồ chủ đề → chọn số từ (10, 15, 20; mặc định 10) → chơi từng từ → màn kết thúc (sao, từ cần ôn) → ôn lại hoặc ván mới hoặc về bản đồ. Chưa đăng nhập thì thấy lời mời đăng nhập như hiện nay.

## 4. Luật (số nằm ở `GHEPCHU_RULES`, không viết rải rác)
| Luật | Giá trị |
|---|---|
| Gợi ý ban đầu / tối đa trong kho | 5 / 10 |
| Gợi ý "Mở 1 chữ" tối đa mỗi từ | 2, và người chơi luôn tự ghép ít nhất 1 chữ |
| Nghe, Câu ví dụ | Miễn phí, không giới hạn, không tính là nhờ giúp |
| Được xem đáp án | Sau 2 lần ghép sai |
| Đúng ngay 3 từ liên tiếp | +1 |
| Xong ván, tự ghép được ≥ 50% số từ | +1 |
| Đạt 3 sao | +2 |
| Ván ôn từ 3 từ trở lên, tự ghép đúng hết | +2, một lần cho mỗi ván gốc |
| Quà mỗi ngày (bấm nhận) | +3 |
| XP | 1 mỗi từ tự ghép được (xem đáp án: 0), trần game 20/ngày như cũ |

- **Đúng ngay** = đúng, không lần sai, không dùng "Mở 1 chữ".
- **Sao**: đúng ngay ≥ 90% số từ: 3; ≥ 60%: 2; tự ghép được ≥ 50%: 1; còn lại 0. Mỗi chủ đề giữ số sao cao nhất.
- **Ván ôn** gồm các từ không đúng ngay của ván trước; không cộng thưởng xong ván, không cộng thưởng 3 sao, không đổi sao chủ đề.
- **Đã học** = đã từng tự ghép được. Ván mới ưu tiên từ chưa gặp gần đây (`pickWords`).
- Từ dài 3 đến 10 chữ; lộ sẵn khoảng 20% (ít nhất 1 chữ); khay có thêm 2 chữ nhiễu.
- Chủ đề ít từ hơn số đã chọn thì ván ngắn lại; dưới 4 từ thì báo chưa đủ từ.
- Bỏ ván giữa chừng: gợi ý đã dùng vẫn mất, thưởng chuỗi đã nhận vẫn giữ, không XP.
- Nộp ván nhanh hơn 1 giây mỗi từ: không XP, không thưởng cuối ván.
- Quà ngày: ngày địa phương sau ngày đã nhận lần trước **và** cách lần trước ít nhất 6 giờ. Server lưu ngày đã nhận, nên đổi múi giờ không nhận thêm được.
- Kho đầy: phần thưởng vượt 10 bị bỏ, giao diện báo "Kho gợi ý đã đầy".
- Hết gợi ý: nút đổi thành "Hết gợi ý", bấm mở bảng cách lấy thêm. Vẫn chơi tiếp được.

## 5. Kho từ
Từ 210 lên **ít nhất 800**: A1 ≥ 300, A2 ≥ 300, B1 ≥ 200. Giữ 15 chủ đề, mỗi chủ đề ≥ 20 từ. Từ tự soạn, không chép danh sách có bản quyền (ADR 0004). API tự nạp và **xuất bản** khi khởi động, nên grace duyệt nghĩa **trước khi merge** PR nội dung.

## 6. Giao diện
Theo mock: bản đồ đường đi có sao và "đã học / tổng"; màn chơi từ trên xuống: thanh trên cùng, khối ghép chữ (loại từ, ô chữ, khay chữ) ở giữa khoảng trống, hàng cây (mỗi từ một ô: hoa = đúng ngay, lá = nhờ giúp, cây khô = xem đáp án), Mầm đọc nghĩa (nhỏ, ngang hàng với bong bóng), các nút trợ giúp ở đáy. Trên màn hình rộng, màn chơi nằm trong khung cỡ điện thoại. Luôn dùng trời sáng, không có bản tối (PO chốt 2026-12-24, khác mock HTML). Chữ bay vào ô, pháo giấy, âm thanh tắt được (theo cài đặt âm thanh sẵn có của app), tôn trọng giảm chuyển động. Vùng chạm ≥ 44px trừ ô chữ khi từ dài hơn 7 chữ; không tràn ngang ở 360px.

Mobile cùng luật và luồng; phát âm bằng `expo-speech`; hình vẽ bằng `View`, không thêm thư viện vẽ; không thêm thư viện âm thanh nếu app chưa có.

## 7. Tiêu chí chấp nhận
- AC1. Bản đồ hiện mọi chủ đề có từ xuất bản, kèm số sao và "đã học / tổng".
- AC2. Chọn chủ đề và 10/15/20 thì ván chỉ có từ của chủ đề đó (hoặc trộn), số từ đúng hoặc ít hơn khi chủ đề thiếu từ; dưới 4 từ báo lỗi.
- AC3. Ghép sai: giữ chữ đúng vị trí, trả chữ sai về khay, đánh dấu chữ sai.
- AC4. Xem đáp án chỉ được sau 2 lần sai; từ đó không cho XP.
- AC5. "Mở 1 chữ" trừ đúng 1, không quá 2 lần mỗi từ, không mở chữ trống cuối cùng; kho 0 thì không mở và chỉ cách lấy thêm.
- AC6. Mỗi dòng thưởng ở mục 4 cộng đúng một lần; kho không quá 10, không âm, kể cả khi gửi trùng yêu cầu.
- AC7. Quà ngày chỉ nhận một lần theo luật mục 4.
- AC8. Số dư, sao, từ đã học giống nhau giữa web và mobile cùng tài khoản.
- AC9. Màn kết thúc có sao, XP, gợi ý nhận thêm, danh sách từ (cần ôn lên đầu) có nút nghe, và nút ôn.
- AC10. Kho từ đạt mục 5, không trùng từ.
- AC11. Web ở 360x640 và mobile: không tràn ngang, không phải cuộn trong màn chơi khi từ dài 10 chữ.
- AC12. Bật giảm chuyển động thì không còn chữ bay, pháo giấy, nảy.
- AC13. Mất mạng khi kiểm, mở chữ hoặc nộp: báo lỗi, bấm thử lại được, không trừ gợi ý hai lần, không mất ván.

## 8. Phụ thuộc
Làm sau khi `feature/feat-019-latthe-stages` (tab Game trên mobile, đổi `classic-api.ts`, `games.service.ts`) và `feature/feat-019-timtu` (`GET /games/topics`, `topic` khi chia ván, `exampleEn`, `expo-speech`) vào main. Nhánh cũ `feature/feat-019-ghepchu-longer-round` (ván 10 từ) được thay bởi spec này, không merge.

## 9. Giả định cần grace xác nhận
1. Mọi chủ đề mở sẵn, không khóa theo thứ tự trên bản đồ.
2. Các con số ở mục 4.
3. Trần 20 XP/ngày giữ nguyên, dù một ván 20 từ đã chạm trần.
4. Phải đăng nhập mới chơi (như hiện nay).
