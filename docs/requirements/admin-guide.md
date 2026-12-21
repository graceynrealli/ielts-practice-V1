# Hướng dẫn quản trị và soạn bài

Phiên bản 1.0, 2026-12-21. Dành cho Quản trị, Biên tập, Duyệt bài. Cấu hình hạ tầng xem [release-ops.md](release-ops.md).

## 1. Vào trang quản trị
- **Bằng Google:** đăng nhập web bằng email nằm trong `ADMIN_EMAILS` của API (lần đầu tự thành Quản trị), rồi mở `/admin`.
- **Bằng tên và mật khẩu:** mở `/admin/login`. Tài khoản này tạo từ biến `ADMIN_USERNAME` và `ADMIN_PASSWORD_HASH` của API, **không có đăng ký**. Sai 5 lần bị khóa 15 phút.
- Mục menu chỉ hiện nếu bạn có quyền tương ứng.

## 2. Vai trò và quyền
| Vai trò mặc định | Quyền |
|---|---|
| Quản trị | tất cả 9 quyền, luôn đủ |
| Biên tập | xem nháp, sửa, gửi duyệt |
| Duyệt bài | xem nháp, xuất bản |
Tạo vai trò riêng ở mục **Người dùng và quyền** (cần `role.manage`), rồi gán cho người (cần `user.manage`). Quyền xuất bản tách riêng để người soạn không tự xuất bản (cấu hình được theo vai trò).

## 3. Quy trình soạn và xuất bản
1. **Tạo bài mới** hoặc mở bài có sẵn rồi **tạo phiên bản nháp** (cần `lesson.edit`).
2. Sửa: tiêu đề, trình độ, thứ tự, lộ trình (`tracks`), lý thuyết (khối `text`, `table`, `example`, `tip`), các cấp bài tập (chọn loại, nhập từng câu, đáp án, giải thích) và **mức Dễ/Vừa/Khó** của từng cấp.
3. **Lưu**: hệ thống kiểm tra; lỗi hiện ngay dưới ô sai. Hai người sửa cùng nháp: người lưu sau nhận cảnh báo xung đột, cần tải lại.
4. **Gửi duyệt** (cần `lesson.submit`).
5. Người duyệt xem lại từng câu, rồi **Xuất bản** (cần `lesson.publish`). Học viên thấy ngay (cache có thể trễ vài chục giây nếu API chạy nhiều instance). Bản cũ chuyển thành "đã thay thế".
6. **Lưu trữ** bài (cần `lesson.archive`) để ẩn khỏi học viên mà không xóa lịch sử.

### Quy tắc kiểm tra khi lưu
- Mã (`id`) và slug không trùng; `id` không đổi sau khi tạo; thứ tự (`order`) không trùng trong cùng trình độ.
- `choice`: hai lựa chọn không được giống nhau.
- `order`: đáp án (kể cả `alsoAccept`) phải dùng đúng các từ cho sẵn.
- `fix`: từ sai phải là chữ hoặc số, không phải dấu câu; đáp án sửa không trùng từ sai; `alsoWrong` không trùng nhau.
- `tap`: `answerIndex` phải là chữ hoặc số trong câu.
- Mỗi bài cần ít nhất một mức có câu mới xuất bản được.
- Chi tiết: `docs/content-schema.md`.

## 4. Cấu hình XP
Mục **XP** (`/admin/xp`, quyền `xp.manage`): sửa XP của Dễ, Vừa, Khó (số nguyên 0 đến 1000). Lưu kèm số phiên bản; nếu người khác vừa sửa, tải lại rồi sửa tiếp. Giá trị mới áp dụng cho lần đạt sau; lịch sử và tổng XP đã có giữ nguyên. Đặt 0 nghĩa là mức đó không thưởng XP.

## 5. Nhật ký
Mục **Nhật ký** (`audit.read`) liệt kê ai làm gì, trên đối tượng nào, lúc nào. Hiện chưa ghi chi tiết giá trị thay đổi.

## 6. Việc dùng dòng lệnh (người có quyền hạ tầng)
| Việc | Lệnh | Khi nào |
|---|---|---|
| Tạo hash mật khẩu admin | `pnpm --filter @ielts/api build && pnpm --filter @ielts/api admin:hash` | đổi mật khẩu, đặt `ADMIN_PASSWORD_HASH` |
| Nhập bài mới từ `content/lessons` | `pnpm --filter @ielts/api content:seed` | sau khi merge bài mới (bài đã có thì bỏ qua) |
| Cập nhật bài có phiên bản file mới hơn | `pnpm --filter @ielts/api content:update` | sau khi sửa file bài đã merge |
| Xuất sao lưu | `pnpm --filter @ielts/api content:export <thư mục>` | định kỳ |
Cần `DATABASE_URL` trỏ đúng DB. Không cần `JWT_SECRET` hay `GOOGLE_CLIENT_ID` cho lệnh nội dung.

## 7. Xử lý sự cố thường gặp
| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| Không vào được `/admin` | chưa có vai trò, email không có trong `ADMIN_EMAILS` | thêm email vào API rồi đăng nhập lại; hoặc dùng tài khoản mật khẩu |
| Bài mới merge nhưng không thấy | chưa chạy `content:seed` trên DB thật | chạy lệnh ở mục 6 |
| Bấm lưu báo xung đột | người khác vừa sửa | tải lại, sửa tiếp |
| Xuất bản bị từ chối | bài không có mức nào có câu, hoặc vi phạm quy tắc | xem thông báo, sửa |
| Quên mật khẩu admin | | tạo hash mới, đặt lại `ADMIN_PASSWORD_HASH`, deploy lại API |
| Học viên thấy nội dung cũ | cache | chờ vài chục giây |
