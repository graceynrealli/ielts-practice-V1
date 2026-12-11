# FEAT-010: Ôn tập lỗi sai

Trạng thái: đề xuất. Giai đoạn 2 (sau MVP). Áp dụng cho **web và mobile**. Chi tiết kỹ thuật chốt lại khi bắt đầu thực thi (hợp đồng là bản nháp).

## 1. Mục tiêu
Người học học lại đúng những câu đã làm sai, đúng lúc sắp quên, thay vì làm lại cả bài. Đây là tính năng giữ chân người học chính của giai đoạn 2.

## 2. Người dùng và quyền
Chỉ người **đã đăng nhập** (cần dữ liệu trên server). Khách thấy lời mời đăng nhập. Mặc định (Q8): không làm bản dùng trên máy cho khách ở giai đoạn này.

## 3. Phạm vi
Trong phạm vi:
- "Sổ lỗi sai": mọi câu chấm được trả lời sai trong một lần làm bài được thêm vào.
- Phiên ôn tập tối đa 10 câu đến hạn, dùng lại giao diện làm câu của FEAT-004.
- Lịch ôn theo 4 hộp (kiểu Leitner): sai thì về hộp 1 (ôn lại sau 1 ngày); đúng thì lên hộp kế (3 ngày, 7 ngày, 14 ngày); đúng ở hộp 4 thì coi là "đã nhớ".
- Hiện số câu cần ôn hôm nay ở màn Của tôi.

Ngoài phạm vi:
- Nhắc học/thông báo đẩy.
- Ôn tập cho khách chưa đăng nhập.
- Thuật toán ôn tập nâng cao (SM-2 và tương tự).
- Ôn câu `open` (không chấm).
- Tự động ẩn câu của bài đã bị sửa nội dung (xem AC7: chỉ bỏ qua).

## 4. Quy tắc
- Định danh một câu: `lessonId` + `exerciseIndex` + `itemIndex` + `version` của bài tại thời điểm làm.
- Chỉ câu có `correct = false` vào sổ. Câu `translate` tự đánh giá "chưa đúng ý" cũng vào sổ.
- Câu đã có trong sổ mà trả lời sai lại ở lần làm bài khác: về hộp 1.
- Phiên ôn tập lấy câu đến hạn (hộp thấp trước, rồi cũ nhất trước), tối đa 10.

## 5. Tiêu chí chấp nhận
- AC1: Sau khi người đã đăng nhập hoàn thành một lần làm bài, mỗi câu sai xuất hiện trong sổ với hộp 1, đến hạn sau 1 ngày. Làm lại cùng bài không tạo bản trùng.
- AC2: Màn Của tôi hiện "Có n câu cần ôn hôm nay" (n = số câu đến hạn) và nút "Ôn ngay"; n = 0 thì hiện "Hôm nay bạn đã ôn xong. Hẹn ngày mai!".
- AC3: Phiên ôn tập đưa tối đa 10 câu, mỗi lần một câu, có phản hồi và giải thích như FEAT-004 AC3; cuối phiên hiện "đúng x/y" và số câu "đã nhớ" thêm.
- AC4: Trả lời đúng một câu lên một hộp (hạn mới theo hộp); trả lời sai về hộp 1 (hạn sau 1 ngày). Đúng ở hộp 4 thì đánh dấu "đã nhớ" và không xuất hiện nữa.
- AC5: Kết quả phiên chỉ ghi sau khi gửi lên server; mất mạng giữa phiên: giữ đáp án trên máy, gửi lại khi có mạng, không áp dụng hai lần.
- AC6: Không có câu đến hạn thì nút "Ôn ngay" bị khóa và giải thích lý do.
- AC7: Câu thuộc bài đã đổi `version` hoặc đã bị xóa bị bỏ qua trong phiên (không lỗi, không hiện).
- AC8: Người dùng đăng nhập thấy cùng sổ trên web và mobile.
- AC9: Khách bấm vào "Ôn tập" thấy lời mời đăng nhập, không lỗi.
- AC10 (API): `GET /me/review/summary`, `GET /me/review`, `POST /me/review/results` hoạt động theo `api-contract.yaml`; không lộ sổ của người khác; không có token: 401.
- AC11: Quy tắc chuyển hộp là hàm thuần trong `packages/shared`, có test (đúng/sai tại từng hộp, đủ hạn/chưa đủ hạn, nửa đêm).

## 6. Trạng thái màn hình
| Trạng thái | Hiển thị |
|---|---|
| Đang tải | Khung chờ |
| Sổ trống | "Chưa có câu nào cần ôn. Làm vài bài tập nhé." |
| Hết câu hôm nay | AC2 |
| Lỗi tải/gửi | "Không tải được phần ôn tập." + "Thử lại" |
| Chưa đăng nhập | AC9 |

## 7. Bên bị ảnh hưởng
| Nơi | Thay đổi |
|---|---|
| apps/api | Bảng `review_items`; xử lý trong `POST /me/attempts`; 3 endpoint mới |
| packages/shared | Kiểu, hàm chuyển hộp, `ReviewItem` |
| apps/web | Trang ôn tập, thẻ ở Của tôi |
| apps/mobile | Tab hoặc màn ôn tập, thẻ ở Của tôi |

## 8. Câu hỏi mở
- Q8: làm ôn tập cho khách (dùng dữ liệu trên máy) hay chỉ người đăng nhập? Mặc định: chỉ đăng nhập.
- Giờ "đến hạn" tính theo giờ Việt Nam hay UTC? Mặc định: UTC+7 cố định (người dùng mục tiêu ở Việt Nam), dùng `tzOffsetMinutes` như FEAT-007 nếu cần mở rộng.
