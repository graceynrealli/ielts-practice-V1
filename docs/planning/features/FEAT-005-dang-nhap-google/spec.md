# FEAT-005: Đăng nhập Google (web và mobile) và gộp tiến độ khách

Trạng thái: đề xuất. Giai đoạn: MVP. Thay thế đăng nhập mock của PR #7 bằng đăng nhập thật; mock vẫn dùng được trong dev.

## 1. Mục tiêu
Người học bấm một nút, đăng nhập bằng Google, và tiến độ của họ theo họ sang thiết bị khác. Người chưa đăng nhập không bị chặn; khi đăng nhập, những gì đã học trên máy không bị mất.

## 2. Người dùng và quyền
| Vai trò | Thấy | Làm được |
|---|---|---|
| Khách | Nút "Đăng nhập" | Mọi thứ trừ đồng bộ nhiều thiết bị |
| Đã đăng nhập | Tên, nút "Đăng xuất" | Đồng bộ tiến độ và lịch sử làm bài |

## 3. Phạm vi
Trong phạm vi:
- Đăng nhập, đăng xuất, giữ phiên, làm mới phiên (web và mobile).
- Gộp tiến độ và lịch sử làm bài của khách lên tài khoản khi đăng nhập.
- Endpoint `GET /me` (tên hiển thị) và `POST /auth/logout` (thu hồi phiên).
- Trang Chính sách riêng tư (cần cho màn hình đồng ý OAuth của Google).

Ngoài phạm vi:
- Đăng nhập bằng email/mật khẩu, Apple, Facebook.
- Xóa tài khoản và xuất dữ liệu (cần trước khi lên store, xem FEAT-009).
- Ảnh đại diện, chỉnh sửa hồ sơ.
- Nhiều phiên và màn "thiết bị đang đăng nhập".

## 4. Tiêu chí chấp nhận
**Đăng nhập và phiên**
- AC1: Khách thấy nút "Đăng nhập với Google" ở thanh đầu (web) / màn Của tôi (mobile). Đã đăng nhập thì thấy tên và "Đăng xuất".
- AC2: Đăng nhập thành công đưa người học về đúng trang họ đang ở trước khi bấm.
- AC3: Hủy hoặc lỗi từ Google: vẫn là khách, hiện "Không đăng nhập được. Bạn thử lại nhé.", không mất dữ liệu trên máy.
- AC4: Lần đầu: tạo tài khoản; các lần sau dùng lại tài khoản cũ (khóa theo mã Google `sub`, không theo email).
- AC5: Tải lại trang hoặc mở lại app vẫn đăng nhập. Phiên tự làm mới khi hết hạn mà người học không thấy gián đoạn.
- AC6: Làm mới thất bại (token bị thu hồi hoặc hết hạn): quay về khách, hiện "Phiên đã hết hạn. Đăng nhập lại để đồng bộ.", dữ liệu trên máy giữ nguyên.
- AC7: Đăng xuất thu hồi token làm mới ở server và xóa phiên trên máy; sau đó dùng token cũ gọi `/auth/refresh` nhận 401. Gọi đăng xuất lần hai không lỗi.
- AC8 (web): Token không lưu trong `localStorage`/`sessionStorage` ở bản thật (dùng cookie `httpOnly`, `Secure`, `SameSite=Lax`). Đăng nhập mock chỉ hoạt động khi `AUTH_MOCK=true` và môi trường dev/test (đã có ở PR #7).
- AC9 (mobile): Token lưu ở kho an toàn của hệ điều hành (Keychain/Keystore qua `expo-secure-store`).

**Gộp dữ liệu khách**
- AC10: Khi đăng nhập thành công, tiến độ lưu trên máy được gộp vào tài khoản theo từng bài: `completed` thắng `in_progress`; điểm lấy giá trị lớn hơn; **không bao giờ làm giảm** tiến độ đã có trên server.
- AC11: Lịch sử làm bài của khách (tối đa 50 lần gần nhất) được gửi lên, không tạo trùng khi gửi lại (dùng `clientAttemptId` của FEAT-004).
- AC12: Gộp xong, hiện "Đã gộp tiến độ của bạn: n bài." và xóa dữ liệu khách trên máy (để người khác dùng chung máy không thấy).
- AC13: Gộp lỗi giữa chừng: dữ liệu trên máy **không bị xóa**; thử lại ở lần mở sau; người học vẫn dùng được app.
- AC14: Sau đăng xuất, máy trở về trạng thái khách trống (không còn tiến độ của người vừa đăng xuất).

**API (hợp đồng ở `api-contract.yaml`)**
- AC15: `GET /me` trả `id`, `email`, `name`; không có token: 401.
- AC16: `POST /auth/logout` nhận `refreshToken`; trả 204; idempotent; token lạ cũng 204 (không lộ token nào tồn tại).
- AC17: `POST /auth/google` và `POST /auth/refresh` giữ nguyên (đã có); ID token sai: 401. Giới hạn 10 yêu cầu/phút/IP giữ nguyên.

**Pháp lý và cấu hình**
- AC18: Có trang `/privacy` (tiếng Việt) nêu rõ chỉ lưu mã Google, email, tên, tiến độ và lịch sử làm bài; không bán dữ liệu; cách liên hệ để xóa dữ liệu. Nội dung do grace duyệt trước khi đưa lên Google.
- AC19: Làm theo `docs/setup-google-oauth.md` thì chạy được cả local và bản preview/production.

## 5. Trạng thái màn hình
| Trạng thái | Hiển thị |
|---|---|
| Đang đăng nhập | Nút "Đang đăng nhập..." khóa |
| Đang gộp | "Đang gộp tiến độ..." (không chặn xem bài) |
| Lỗi Google / mạng | AC3, có "Thử lại" |
| Phiên hết hạn | AC6 |
| Chưa cấu hình (thiếu Client ID) | Nút ẩn ở bản dev kèm gợi ý trong console; không crash |

## 6. Bên bị ảnh hưởng
| Nơi | Thay đổi |
|---|---|
| apps/api | `GET /me`, `POST /auth/logout`, thu hồi token trong store |
| packages/shared | Kiểu `Me`, schema `logoutSchema`, hàm gộp `mergeProgress` |
| apps/web | Phiên phía server (route handler), nút Google, header, gộp, `/privacy` |
| apps/mobile | FEAT-009 (T009-4) |
| Cấu hình | grace tạo OAuth client (web, Android, iOS) và điền biến môi trường/secret |

## 7. Câu hỏi mở
- Q5 (brief): khách không đẩy dữ liệu lên server; chỉ gộp khi đăng nhập. Mặc định theo AC10 đến AC12.
- Chuỗi liên hệ trong trang Chính sách riêng tư (email nào): **grace cung cấp**.
- Tên miền production chưa có: cần để khai báo "Authorized JavaScript origins" (việc của grace, T005-6).
