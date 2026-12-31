# FEAT-037: Thêm và sửa khoá từ vựng bằng tay (web admin)

## Vấn đề
Admin chỉ nhập được khoá từ vựng bằng file JSON. Muốn thêm một bài hay sửa một thẻ phải tải JSON, sửa tay rồi nhập lại.

## Phạm vi
Chỉ web admin (`/admin/course`). Không đổi giao diện người học, không đổi app mobile, không thêm endpoint hay bảng.

## Yêu cầu
- R1: Thêm bộ mới (mã, tên, cấp, thứ tự) cùng bài đầu tiên.
- R2: Thêm bài vào bộ đã có; số bài lấy số lớn nhất cộng 1.
- R3: Sửa tên bài; thêm, sửa, xoá, đổi thứ tự thẻ; 1 đến 3 ví dụ mỗi thẻ.
- R4: Lưu luôn tạo bản nháp; xuất bản bằng nút đã có.
- R5: Cần quyền `vocab.edit`.

## Tiêu chí chấp nhận
- AC1: Bộ có mã đã tồn tại thì không lưu được, bộ cũ giữ nguyên.
- AC2: Bài mới không ghi đè bài đã có, kể cả khi danh sách trên màn hình đã cũ.
- AC3: Sai ràng buộc (dưới 4 hay trên 40 thẻ, trùng từ cùng loại, IPA sai ký tự, ô trống) thì báo tiếng Việt ngay ô đó, không gửi.
- AC4: IPA gõ kèm dấu `/` ở hai đầu được bỏ dấu.
- AC5: Bài bị người khác sửa sau khi mở thì không lưu đè, báo tải lại.
- AC6: Lưu lỗi thì nội dung đã gõ còn nguyên.
- AC7: Rời trang khi chưa lưu (đóng tab, bấm liên kết, nút quay lại) thì được hỏi lại.
- AC9: Bấm lưu lại sau khi mất phản hồi không sinh bài trùng.
- AC8: File nhập nhận tối đa 200 bài (trước là 100). File vẫn phải dưới 2 MB: khoảng 3.500 thẻ.

## Cách làm
Gửi qua `POST /admin/course/import` đang có: API chỉ ghi những bài được gửi lên.

Đã cân nhắc API riêng cho từng thẻ: hợp khi nhiều người cùng sửa một bài, nhưng thêm endpoint, khoá phiên bản và test cho một nhu cầu chưa có.

## Giới hạn biết trước
- AC2 và AC5 kiểm ở trình duyệt ngay trước khi gửi; hai người bấm lưu cùng lúc vẫn có thể đè nhau.
- Nhập lại file cũ vẫn ghi đè phần sửa tay ở bài trùng số.
- Không xoá được bài (chỉ ẩn), không đổi tên bộ từ form này.
