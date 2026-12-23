# Chạy thử app mobile (Expo) từ máy trắng

App nằm ở `apps/mobile` (Expo SDK 58, Expo Router). Lý do chọn và giới hạn: `docs/adr/0002-mobile-expo-metro-navigation.md`. Mọi lệnh chạy từ thư mục gốc repo.

**Phạm vi MVP: KHÔNG phát hành lên App Store hay Google Play.** Chỉ chạy thử trên simulator/emulator, Expo Go, và bản build thử nghiệm phát cho người thử (xem phần 7).

Đưa app lên TestFlight (cần tài khoản Apple Developer): xem [testflight.md](testflight.md).

## 1. Cài công cụ
- Node 22 (Node 22 là bản `docs/setup-local.md` yêu cầu).
- pnpm 10 (repo ghi `packageManager: pnpm@10.28.0`; dùng `corepack enable` hoặc cài pnpm theo trang chủ).
- Git.
- Tùy chọn: Android Studio (có emulator), hoặc Xcode (chỉ macOS, có iOS simulator). Hoặc điện thoại thật cài app **Expo Go**.

## 2. Cài thư viện
```
pnpm install
pnpm --filter @ielts/shared build
```

## 3. Chạy API local
Làm theo `docs/setup-local.md` (PostgreSQL, `.env`, `db:migrate`, `build`, `start`). API mặc định ở `http://localhost:3001`.

Muốn đăng nhập thử không cần Google: trong `.env` ở gốc repo đặt `AUTH_MOCK=true` và chạy API với `NODE_ENV=development`.

## 4. Cấu hình app
Expo đọc file `.env` nằm **trong `apps/mobile`** (không đọc `.env` ở gốc repo). Tạo `apps/mobile/.env` (đã bị git bỏ qua, không commit):

```
cp .env.example apps/mobile/.env
```
rồi giữ lại các biến `EXPO_PUBLIC_*` (các biến khác dành cho API/web, app không dùng). Hoặc đặt biến ngay trước lệnh chạy. Biến `EXPO_PUBLIC_*` được nhúng vào bundle lúc chạy `start`, nên sửa xong phải chạy lại (thêm `--clear` nếu vẫn thấy giá trị cũ).

| Biến | Ý nghĩa |
|---|---|
| `EXPO_PUBLIC_API_URL` | Địa chỉ API. Mặc định `http://localhost:3001` |
| `EXPO_PUBLIC_AUTH_MOCK` | `true` để hiện nút đăng nhập thử. Chỉ có tác dụng khi chạy bản dev (`__DEV__`) và API có `AUTH_MOCK=true`; bản phát hành luôn bỏ qua |
| `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` | Client id Google loại Android |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | Client id Google loại iOS |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Client id Google loại Web |

Các client id là công khai, không phải bí mật. Không đặt bí mật nào (JWT_SECRET, client secret) vào biến `EXPO_PUBLIC_*`.

### Địa chỉ API theo nơi chạy
- iOS simulator: `http://localhost:3001` dùng được.
- Android emulator: `localhost` là chính emulator; dùng `http://10.0.2.2:3001` (địa chỉ đặc biệt của Android emulator trỏ về máy tính).
- Điện thoại thật: dùng IP máy tính trong cùng mạng Wi-Fi, ví dụ `http://192.168.1.10:3001` (xem IP bằng `ip addr` trên Linux, `ipconfig getifaddr en0` trên macOS, `ipconfig` trên Windows). API phải nghe trên mọi địa chỉ và tường lửa phải cho cổng 3001; nếu điện thoại không kết nối được thì kiểm hai điều này trước.
- Địa chỉ `http://` (không phải `https`) có thể bị chặn trên một số bản Android/iOS khi chạy build thật; với Expo Go và dev client thì dùng được trong dev. Chưa kiểm với bản `preview`: nếu bị chặn, cho API chạy qua HTTPS.

## 5. Chạy app
```
pnpm --filter @ielts/mobile start
```
Lệnh này chạy `expo start`. Trong cửa sổ dòng lệnh: nhấn `a` mở Android emulator, `i` mở iOS simulator, hoặc quét mã QR bằng Expo Go trên điện thoại (điện thoại và máy tính cùng Wi-Fi). Cũng có `pnpm --filter @ielts/mobile android` và `... ios`.

Kiểm Metro bundle được: `pnpm --filter @ielts/mobile export` (thư mục `apps/mobile/dist` sinh ra bị git bỏ qua, không commit).

### Expo Go hay development build?
Theo ADR 0002 (kết luận **dự kiến**, chưa thử thật):
- **Expo Go**: đủ để xem giao diện, bài học, luyện tập, và đăng nhập thử bằng mock (phần 6).
- **Development build**: **cần cho đăng nhập Google thật** trên client Android/iOS, vì redirect dùng package/bundle id của chính app mà Expo Go không có. Android build miễn phí; iOS simulator không cần tài khoản trả phí; build iOS cho máy thật cần Apple Developer (99 USD/năm).

Tạo development build bằng EAS (cần tài khoản Expo, phần 7), chạy trong `apps/mobile`:
```
eas build --profile development --platform android
eas build --profile development --platform ios   # simulator (profile đã bật simulator)
```
Sau khi cài bản build lên máy, chạy `pnpm --filter @ielts/mobile start` và mở bằng development build đó. Lệnh `eas` cần cài EAS CLI (`pnpm dlx eas-cli ...` hoặc cài toàn cục).

## 6. Đăng nhập thử bằng mock (không cần Google)
1. API: `AUTH_MOCK=true`, `NODE_ENV=development`.
2. App: `EXPO_PUBLIC_AUTH_MOCK=true`, chạy lại `start`.
3. Ở màn đăng nhập bấm nút đăng nhập thử; app gọi `POST /auth/mock` và vào tài khoản demo kèm tiến độ mẫu. Nếu API trả 404 nghĩa là chưa bật `AUTH_MOCK` ở API.

## 7. Đăng nhập Google thật và build thử nghiệm
### 7.1 Tên app, định danh
Trong `apps/mobile/app.json` hiện có: `name` "IELTS Practice", `slug` `ielts-practice`, `scheme` `ielts`. **Chưa có** `ios.bundleIdentifier` và `android.package`: grace chốt rồi thêm vào `app.json`, ví dụ:
```
"ios": { "bundleIdentifier": "<com.ten-ban.ielts>" },
"android": { "package": "<com.ten-ban.ielts>" }
```
(giá trị thật do grace quyết định, khó đổi sau khi đã tạo client OAuth và phát hành). Hai id này phải trùng với client OAuth ở bước sau.

### 7.2 Tài khoản Expo và EAS
1. Tạo tài khoản miễn phí tại expo.dev.
2. Trong `apps/mobile`: `eas login`, rồi `eas init` để gắn dự án; lệnh này tạo `projectId` và ghi vào `app.json`. **`projectId` do grace sinh bằng `eas init`; file `eas.json` trong repo cố ý không chứa nó và không chứa bí mật nào.**

### 7.3 `eas.json`
`apps/mobile/eas.json` có hai profile:
- `development`: `developmentClient: true`, phát nội bộ, iOS build cho simulator.
- `preview`: phát nội bộ (`distribution: internal`), Android ra file `.apk` để cài thẳng vào máy. iOS `preview` cho máy thật cần Apple Developer và đăng ký thiết bị (`eas device:create`); chưa cấu hình trong MVP.

Build bản thử: `eas build --profile preview --platform android`; EAS trả đường dẫn tải về để gửi người thử.

### 7.4 Client OAuth Google
Tạo client Android (package name + SHA-1) và iOS (bundle id) theo `docs/setup-google-oauth.md` mục 4, cộng client Web (mục 3). Điền client id vào `apps/mobile/.env`:
```
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=...
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=...
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=...
```
và thêm cả ba vào `GOOGLE_CLIENT_ID` của API (cách nhau dấu phẩy) để API xác minh được ID token. Lấy SHA-1 của khóa EAS bằng `eas credentials`. Với bản build EAS, biến `EXPO_PUBLIC_*` phải có lúc build (khai trong EAS environment variables của dự án trên expo.dev, hoặc `env` trong profile của `eas.json`; chỉ đặt client id công khai, không đặt bí mật). Cách đặt này chưa được kiểm ở đây.

## 8. Việc grace cần làm
1. Chốt tên app, `bundleIdentifier` và `package`, rồi thêm vào `app.json` (T009-13).
2. Tạo tài khoản Expo, chạy `eas init`.
3. Tạo client OAuth Android/iOS/Web và đưa vào cấu hình.
4. Quyết định có mua Apple Developer không (chỉ cần để chạy iOS trên máy thật).
5. Nhắc lại: không phát hành lên App Store/Play trong MVP.

## 9. Lỗi hay gặp
- Điện thoại không tải được bundle hoặc API: sai Wi-Fi, `EXPO_PUBLIC_API_URL` vẫn là `localhost`, hoặc tường lửa chặn.
- Đổi `.env` mà không thấy tác dụng: chạy lại `pnpm --filter @ielts/mobile start --clear`.
- Nút Google báo chưa cấu hình: thiếu client id đúng loại cho nền tảng đang chạy (Android cần `..._ANDROID_...`, iOS cần `..._IOS_...`, còn lại dùng `..._WEB_...`).
- Đăng nhập Google lỗi trong Expo Go: dùng development build (xem phần 5).
