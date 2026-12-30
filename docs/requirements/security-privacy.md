# Bảo mật và quyền riêng tư

Phiên bản 1.0, 2026-12-21. Đánh giá dựa trên code hiện có; **không phải kiểm thử xâm nhập**. Mục "Việc cần làm" liệt kê khoảng trống.

## 1. Tài sản cần bảo vệ
| Tài sản | Mức nhạy cảm | Nơi lưu |
|---|---|---|
| Email, tên, mã Google của học viên | Trung bình (thông tin cá nhân) | `users` |
| Tiến độ, lịch sử làm bài | Thấp đến trung bình | `progress`, `attempts`, `level_progress` |
| Hash mật khẩu admin | Cao | `password_credentials` |
| Token (access, refresh) | Cao | cookie httpOnly (web), `expo-secure-store` (mobile); refresh lưu băm trong DB |
| Bí mật hạ tầng (`JWT_SECRET`, `DATABASE_URL`, token Vercel/Fly) | Rất cao | biến môi trường nhà cung cấp |
| Nội dung bài | Thấp | DB, JSON |

## 2. Xác thực và phiên
- Google: server xác minh ID token với danh sách Client ID cấu hình; tài khoản khớp theo `google_sub`.
- Quản trị: tên + mật khẩu, băm bằng scrypt (`password-hash.ts`), khóa 15 phút sau 5 lần sai, vẫn xác minh khi đang khóa để không lộ thời gian, thông báo lỗi chung.
- JWT access 15 phút; refresh 30 ngày, xoay vòng, thu hồi khi logout; lưu băm.
- Web: cookie `httpOnly`, `SameSite=Lax`, `Secure` ở production; không có token trong `localStorage` hay JavaScript.
- Mock login chỉ khi `AUTH_MOCK=true` và NODE_ENV là development/test; config từ chối cấu hình sai.

## 3. Phân quyền
RBAC theo quyền (9 quyền). Mọi `/admin/*` qua `JwtAuthGuard` + `PermissionGuard`; có e2e kiểm từng điểm cuối. Quản trị luôn đủ quyền; không xóa được quản trị cuối cùng. Giới hạn đã biết: `user.manage` và `role.manage` gần tương đương quyền quản trị (leo thang quyền nếu giao cho người không tin cậy).

## 4. Bảo vệ API
| Biện pháp | Trạng thái |
|---|---|
| Kiểm đầu vào bằng zod ở mọi biên | Có |
| Giới hạn tần suất toàn cục; `/auth/*` 10/phút/IP | Có |
| Giới hạn thân JSON 512 KB (2 MB riêng cho `/admin`), `answers` 64 KB | Có |
| CORS chỉ cho `WEB_ORIGIN` | Có |
| Server tự kiểm lại "đạt" và XP, không tin client | Có |
| Idempotency `clientAttemptId` | Có |
| Prisma (truy vấn tham số hóa, chống SQL injection) | Có |
| Chống XSS: React thoát nội dung; nội dung bài do người có quyền soạn | **[Giả định]** `inline-text.tsx` hiển thị `**đậm**`; cần rà soát không dùng `dangerouslySetInnerHTML` với nội dung bài |
| Tiêu đề bảo mật HTTP (CSP, HSTS...) | Chưa rõ; cần kiểm cấu hình `next.config.mjs` và Vercel |
| Quét phụ thuộc (`pnpm audit`, Dependabot) | Chưa có trong CI |
| Quét bí mật tự động | Chưa; hiện có hook chặn ghi file bí mật và bước kiểm `git diff` trước PR |

## 5. Mô hình mối đe dọa rút gọn
| Mối đe dọa | Khả năng | Biện pháp hiện có | Còn thiếu |
|---|---|---|---|
| Đoán mật khẩu admin | Trung bình | khóa tài khoản, throttle, scrypt | mật khẩu mạnh do grace chọn; đổi mật khẩu đã lộ trong chat (ghi nhận từ ghi chú dự án) |
| Gian lận XP (gửi `passed: true`, lặp lại bài) | Trung bình | server kiểm lại, XP một lần mỗi (bài, mức) | `PUT /me/progress` với `levels` (gộp khách) cộng XP không chấm lại; giới hạn bởi trần, đã chấp nhận |
| Lộ token qua XSS | Thấp | cookie httpOnly | CSP |
| CSRF trên BFF | Thấp | `SameSite=Lax`; thao tác ghi dùng POST/PUT | kiểm token CSRF/Origin ở BFF **[Giả định]** chưa kiểm |
| Lộ bí mật hạ tầng | Trung bình | biến môi trường, hook, `.gitignore` | quét bí mật trong CI, quay vòng bí mật định kỳ |
| Người soạn xuất bản nội dung sai/độc hại | Thấp | tách quyền soạn/xuất bản, nhật ký | nhật ký chi tiết thay đổi |
| Từ chối dịch vụ | Trung bình | throttle | tường lửa/WAF; gói free dễ quá tải |
| Mất dữ liệu | Trung bình | sao lưu nhà cung cấp, `content:export` | kiểm thử khôi phục, lịch sao lưu |

## 6. Quyền riêng tư
- **Dữ liệu thu thập:** mã Google, email, tên, tiến độ, lịch sử làm bài. Khách (chưa đăng nhập) không gửi gì lên server.
- **Mục đích:** lưu và đồng bộ tiến độ.
- **Không làm:** không bán, không chia sẻ cho quảng cáo, không dùng công cụ phân tích bên thứ ba.
- **Xóa dữ liệu:** theo yêu cầu qua email ghi ở `/privacy` (email liên hệ **chưa điền**, grace cần điền). Chưa có nút tự xóa.
- **Cookie:** cookie phiên và cookie đánh dấu (cần thiết cho hoạt động, không dùng theo dõi) **[Giả định]** chưa cần banner đồng ý ở Việt Nam; nếu mở ra EU/GDPR cần xem lại.
- **Trẻ em:** **[Giả định]** đối tượng 18+; chưa có cơ chế xác minh tuổi.
- **Quy định:** Việt Nam: Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân có thể áp dụng khi xử lý dữ liệu cá nhân của người dùng; **chưa được tư vấn pháp lý**, grace nên hỏi chuyên gia trước khi công bố rộng.
- Trang `/privacy` đang là **bản nháp chờ duyệt**.

## 7. Việc cần làm (ưu tiên)
1. Điền email liên hệ ở `/privacy`, duyệt nội dung, bỏ nhãn "bản nháp".
2. Đổi mật khẩu quản trị đã từng gõ trong chat; dùng `admin:hash`.
3. Thêm quét phụ thuộc và quét bí mật vào CI.
4. Kiểm và thêm tiêu đề bảo mật (CSP, HSTS, X-Content-Type-Options) và kiểm CSRF ở BFF.
5. Rà soát hiển thị nội dung bài chống XSS.
6. Thêm chức năng tự xóa tài khoản (bắt buộc trước khi lên store).
7. Kiểm thử khôi phục DB và lịch sao lưu nội dung.
8. Cân nhắc tách `user.manage` và `role.manage` khỏi quyền quản trị đầy đủ.
