# Tạo GOOGLE_CLIENT_ID (đăng nhập Google)

API nhận **ID token** từ Google rồi xác minh bằng `GOOGLE_CLIENT_ID` (xem `apps/api/src/auth`). Tên menu trên Google Cloud Console có thể đổi chút theo thời gian; ý chính giữ nguyên. Việc này miễn phí, chỉ cần tài khoản Google.

## 1. Tạo project
1. Vào https://console.cloud.google.com và đăng nhập.
2. Thanh trên cùng, bấm ô chọn project, chọn **New project**.
3. Đặt tên (vd `ielts-practice`), bấm **Create**, rồi chọn project vừa tạo.

## 2. Cấu hình màn hình đồng ý (OAuth consent screen)
Menu **APIs & Services** (hoặc **Google Auth Platform**) -> **OAuth consent screen** -> **Get started**:
1. App name: `IELTS Practice`. User support email: email của bạn.
2. Audience / User type: chọn **External**.
3. Contact information: email của bạn. Đồng ý điều khoản, bấm **Create**.
4. Phạm vi (Scopes / Data access): chỉ cần `openid`, `email`, `profile` (mặc định, không cần xin duyệt).
5. Khi còn ở trạng thái **Testing**, chỉ các email trong **Test users** mới đăng nhập được: bấm **Add users** và thêm email của bạn và người thử. Khi ra thật, bấm **Publish app** (với scope cơ bản không cần Google duyệt).

## 3. Tạo OAuth client cho Web
Menu **Credentials** (hoặc **Clients**) -> **Create credentials** -> **OAuth client ID** -> loại **Web application**:
1. Name: `ielts-web`.
2. **Authorized JavaScript origins** (bắt buộc cho nút "Đăng nhập với Google"):
   - Local: `http://localhost:3000`
   - Production: `https://<domain-web-của-bạn>` (thêm khi có domain; bản preview Vercel có domain riêng nên thêm từng cái cần thử).
3. **Authorized redirect URIs**: chỉ cần nếu dùng luồng chuyển hướng (Authorization Code). Với nút Google Identity Services thì có thể để trống. Nếu cần: `http://localhost:3000/auth/callback` và bản production tương ứng.
4. Bấm **Create**. Sao chép **Client ID** (dạng `1234-abc.apps.googleusercontent.com`). **Client secret** không cần cho API này; nếu thấy thì đừng commit.

## 4. Client cho mobile (khi làm app Expo)
Tạo thêm hai client trong **Credentials**:
- **Android**: Package name (vd `com.example.ielts`) và **SHA-1** của khóa ký (lấy bằng `eas credentials` hoặc `keytool`; mỗi khóa debug/release có SHA-1 riêng).
- **iOS**: Bundle ID (vd `com.example.ielts`).
Expo (`expo-auth-session`) dùng client Web kèm client Android/iOS. API chấp nhận nhiều client id (xem bước 5), nên thêm cả ba.

## 5. Điền vào cấu hình
- Local: sao chép `.env.example` thành `.env` (không commit) và điền:
  ```
  GOOGLE_CLIENT_ID=<web-client-id>[,<android-client-id>,<ios-client-id>]
  JWT_SECRET=<chuỗi ngẫu nhiên dài, vd: openssl rand -base64 48>
  ```
  Nhiều client id thì cách nhau bằng dấu phẩy.
- Production: đặt cùng các biến này thành secret trên Fly.io (`fly secrets set ...`), xem `.claude/skills/deploy/SKILL.md`. Web cần cùng Client ID web (biến công khai `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, sẽ thêm khi làm màn đăng nhập).

## 6. Kiểm tra
Đăng nhập thử bằng email trong Test users. Lỗi hay gặp:
- `Error 400: origin_mismatch`: origin của trang chưa có trong Authorized JavaScript origins (đúng cả giao thức và cổng).
- `Access blocked: app has not completed verification` / không đăng nhập được: email chưa nằm trong Test users.
- API trả 401 "Invalid Google token": Client ID trong API khác Client ID dùng ở client.
