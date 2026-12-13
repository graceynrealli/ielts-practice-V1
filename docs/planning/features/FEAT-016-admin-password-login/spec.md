# FEAT-016: Đăng nhập admin bằng tên + mật khẩu

Việc nhỏ, grace yêu cầu trực tiếp trong thread (bỏ qua bước lập kế hoạch đầy đủ).

## Mục tiêu
Vào `/admin` có thể đăng nhập bằng tên đăng nhập (hoặc email) + mật khẩu, bên cạnh nút Google. Không có đăng ký công khai.

## Quyết định
- Mật khẩu đầu tiên đặt bằng biến môi trường dưới dạng mã băm (`ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`). Grace chọn cách này.
- Băm bằng `scrypt` của Node (không thêm thư viện native). Mã băm mang theo tham số nên nâng được sau này.
- Bảng riêng `password_credentials`; `users` không đổi. Tài khoản bootstrap có `googleSub = local:<tên>`.
- Sai 5 lần liên tiếp thì khóa tài khoản 15 phút; mọi lỗi (sai tên, sai mật khẩu, đang khóa) trả cùng một thông báo. Khi tên không tồn tại vẫn tốn thời gian băm như khi sai mật khẩu.
- Giới hạn tốc độ theo IP của `/auth/*` vẫn áp dụng. Lưu ý: web gọi API từ máy chủ Vercel nên IP chung; khóa theo tài khoản là lớp bảo vệ chính. Đánh đổi: kẻ xấu có thể cố ý khóa tài khoản admin 15 phút; admin vẫn vào được bằng Google.
- Quên mật khẩu: không gửi email; tạo mã băm mới và đổi biến môi trường.
- API từ chối khởi động nếu `ADMIN_PASSWORD_HASH` không phải mã băm hợp lệ (chặn việc dán nhầm mật khẩu thô) hoặc chỉ đặt một trong hai biến.

## Tiêu chí chấp nhận
- AC1: `/admin/login` có form tên + mật khẩu và nút Google; khách chưa đăng nhập vào `/admin/*` được chuyển tới đó.
- AC2: Đăng nhập đúng cấp cùng cookie phiên như Google và vào được các trang admin theo quyền.
- AC3: Sai thông tin trả một thông báo chung, không lộ tên có tồn tại hay không.
- AC4: Khóa 15 phút sau 5 lần sai; đăng nhập đúng xóa bộ đếm.
- AC5: Không mật khẩu nào có trong code, log, test hay tài liệu; không có tài khoản mặc định.
