# Đưa app mobile lên TestFlight

Dành cho người có tài khoản Apple Developer. Không cần máy Mac: EAS build và nộp app trên máy chủ của Expo, chạy lệnh từ Linux được.

**Trạng thái:** hướng dẫn soạn từ tài liệu Expo, Apple và cấu hình hiện có của repo (2026-12-23). **Chưa ai chạy thử** các bước này với app này, nên lần đầu có thể gặp lỗi chưa ghi ở đây. Đang thử giao diện hằng ngày thì dùng Expo Go theo [setup-mobile.md](setup-mobile.md), chưa cần làm theo file này.

## 0. Khác nhau giữa Expo Go và TestFlight
| | Expo Go | TestFlight |
|---|---|---|
| Cần tài khoản Apple Developer | Không | Có |
| Đăng nhập Google | Không chạy được (ADR 0002) | Chạy được nếu cấu hình đúng (mục 3) |
| Đăng nhập thử (mock) | Chạy khi API ở máy có `AUTH_MOCK=true` | **Không có**: bản phát hành luôn bỏ qua |
| API dùng được | API ở máy trong cùng Wi-Fi | API đã triển khai, địa chỉ `https` |

## 1. Chuẩn bị một lần
- [ ] Tài khoản Apple Developer còn hạn. Vào <https://appstoreconnect.apple.com> và chấp nhận hết thỏa thuận đang chờ.
- [ ] Tài khoản Expo miễn phí (<https://expo.dev/signup>).
- [ ] iPhone cài app **TestFlight**.
- [ ] Địa chỉ API production (dạng `https://....onrender.com`, xem [deploy.md](deploy.md)). Mở `<địa chỉ>/health` thấy trả lời là được.
- [ ] Chọn **bundle identifier**, ví dụ `com.tencuaban.ielts`. Gần như không đổi được sau khi đã nộp.
- [ ] Ảnh icon **1024x1024 PNG, không trong suốt**. Repo **chưa có icon**; thiếu nó thì Apple có thể từ chối bản nộp. Đặt tại `apps/mobile/assets/icon.png`.

## 2. Sửa cấu hình trong repo (làm qua một PR)

### 2.1 `apps/mobile/app.json`
Thêm vào trong `expo` (giữ các mục đang có), và đổi `version` từ `0.0.0` thành `1.0.0`:

```json
"version": "1.0.0",
"icon": "./assets/icon.png",
"ios": {
  "bundleIdentifier": "com.tencuaban.ielts",
  "config": { "usesNonExemptEncryption": false }
}
```

`usesNonExemptEncryption: false` khai rằng app chỉ dùng mã hoá thông thường (HTTPS), nhờ đó TestFlight không hỏi "Missing Compliance" mỗi lần. Nếu sau này thêm thư viện mã hoá riêng thì phải xem lại.

### 2.2 `apps/mobile/eas.json`
Thêm profile `production` vào `build`, và thêm mục `submit`:

```json
{
  "build": {
    "production": {
      "environment": "production",
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {}
  }
}
```

`autoIncrement` tự tăng số build mỗi lần, vì Apple không nhận hai bản trùng số.

## 3. Đăng nhập Google trên iOS
Không có bước này thì người thử cài được app nhưng **không đăng nhập được**, nên không chơi game được.

1. Vào Google Cloud Console, tạo OAuth client loại **iOS** với đúng bundle identifier ở mục 2.1 (xem [setup-google-oauth.md](setup-google-oauth.md) mục 4).
2. Thêm client id đó vào biến `GOOGLE_CLIENT_ID` của API trên Render (nhiều giá trị cách nhau dấu phẩy) rồi triển khai lại API.
3. Nếu màn hình đồng ý của Google đang ở chế độ **Testing**, thêm email từng người thử vào danh sách test users.

Đăng nhập Google của app này chưa từng được thử trên iPhone thật. Lỗi ở bước đăng nhập là khả năng cao nhất trong cả quy trình.

## 4. Gắn dự án với EAS (một lần)
```bash
cd apps/mobile
npx eas-cli@latest login
npx eas-cli@latest init        # tạo projectId, ghi vào app.json; commit thay đổi này
```

Khai biến môi trường cho bản production. File `.env` ở máy bị git bỏ qua nên **không** được gửi lên EAS.
```bash
npx eas-cli@latest env:create --environment production --visibility plaintext \
  --name EXPO_PUBLIC_API_URL --value https://DIA-CHI-API-CUA-BAN
npx eas-cli@latest env:create --environment production --visibility plaintext \
  --name EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID --value CLIENT-ID-IOS
```
Chỉ đặt giá trị công khai vào biến `EXPO_PUBLIC_*` vì chúng nằm trong app. Không đặt `JWT_SECRET` hay client secret.

## 5. Build và nộp
Kiểm trước ở gốc repo:
```bash
pnpm install
pnpm --filter @ielts/mobile typecheck
pnpm --filter @ielts/mobile test
pnpm --filter @ielts/mobile export
```

Rồi build và nộp:
```bash
cd apps/mobile
npx eas-cli@latest build --platform ios --profile production --auto-submit
```

Lần đầu lệnh sẽ hỏi:
- **Apple ID và mã xác thực hai lớp.** Tự gõ trong terminal; không đưa cho ai và không ghi vào file.
- **Chứng chỉ và provisioning profile:** chọn để EAS tự tạo và quản lý.
- **Tạo app trên App Store Connect:** đồng ý. Tên app phải chưa ai dùng trên App Store.
- **App Store Connect API key:** đồng ý để EAS tạo, lần sau nộp không phải đăng nhập lại.

Build mất vài phút đến vài chục phút tuỳ hàng đợi. Sau khi nộp, Apple xử lý thêm khoảng 5 đến 15 phút rồi gửi email.

Muốn tách hai bước: `build --platform ios --profile production` rồi `submit --platform ios`.

## 6. Mời người thử (App Store Connect, tab TestFlight)

### Người thử nội bộ (làm trước)
Tối đa 100 người, phải là thành viên trong tài khoản App Store Connect của bạn. **Không cần Apple duyệt**, dùng được ngay sau khi xử lý xong.
1. Bấm `+` cạnh **Internal Testing**, đặt tên nhóm.
2. Thêm tester (chính bạn trước). Người khác thì mời vào ở mục Users and Access trước.
3. Mở email mời trên iPhone, chấp nhận trong app TestFlight, bấm **Install**.

### Người thử bên ngoài (khi cần)
Tối đa 10.000 người, mời qua email hoặc link công khai. Bản đầu của mỗi phiên bản phải qua **Beta App Review**.
1. Tạo nhóm **External Testing** (phải có nhóm nội bộ trước).
2. Thêm build, điền mô tả beta và email nhận phản hồi.
3. Bật **Sign-in information** và cấp một tài khoản thử, vì app yêu cầu đăng nhập. Với đăng nhập Google, người duyệt có thể không vào được; cần tính trước, ví dụ một tài khoản Google riêng cho việc duyệt.
4. Gửi duyệt.

Apple có thể yêu cầu thêm "Sign in with Apple" và chức năng xoá tài khoản khi app chỉ đăng nhập bằng Google, nhất là lúc phát hành lên App Store (chưa kiểm cho app này).

## 7. Cập nhật bản mới
Chạy lại lệnh ở mục 5. Số build tự tăng. Đổi `version` trong `app.json` khi là bản phát hành mới. Mỗi bản TestFlight **hết hạn sau 90 ngày**.

## 8. Lỗi hay gặp
| Triệu chứng | Kiểm tra |
|---|---|
| Build lỗi ở bước cài thư viện | Chạy `eas` trong `apps/mobile`, không ở gốc; `pnpm-lock.yaml` đã commit và khớp |
| "No suitable application records" hoặc lỗi bundle id | Bundle id trong `app.json` trùng với app trên App Store Connect |
| Nộp bị từ chối vì icon | Icon 1024x1024, PNG, không có kênh trong suốt |
| "Missing Compliance" | Thiếu `usesNonExemptEncryption` (mục 2.1) |
| App mở được nhưng không tải dữ liệu | `EXPO_PUBLIC_API_URL` của môi trường production; phải là `https`. API Render gói miễn phí ngủ nên lần gọi đầu chậm |
| Nút Google báo chưa cấu hình | Thiếu `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` lúc build; khai xong phải build lại |
| Đăng nhập Google xong API trả lỗi | `GOOGLE_CLIENT_ID` của API chưa có client id iOS |
| Không thấy email mời | Kiểm đúng Apple ID của tester; người thử bên ngoài chỉ nhận sau khi build được duyệt |

## Nguồn
- <https://docs.expo.dev/build/setup/>
- <https://docs.expo.dev/submit/ios/>
- <https://docs.expo.dev/submit/testflight/>
- <https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/>
