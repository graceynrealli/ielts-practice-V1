# ADR 0002: App mobile Expo: Metro dùng `@ielts/shared`, điều hướng, Expo Go và development build

- Trạng thái: **Accepted** (grace duyệt 2026-12-12)
- Ngày: 2026-12-11

## Bối cảnh
FEAT-009 dựng `apps/mobile` song song với web (ADR 0001 đã chọn Expo). T009-1 phải chọn phiên bản, cách Metro dùng `packages/shared`, cách điều hướng, và kiểm đăng nhập Google có chạy trong Expo Go không.

Ghi chú nguồn: lúc làm, `docs.expo.dev` và `api.expo.dev` bị chặn trong môi trường làm việc nên **không đọc được tài liệu chính thức trên web**. Số phiên bản lấy từ npm (`expo@58.1.2` là `latest`, kèm `bundledNativeModules.json`), kết luận về Google lấy từ mã nguồn và chú thích kiểu của `expo-auth-session@58.0.20`. Chưa chạy trên thiết bị hay giả lập.

## Các lựa chọn
Phiên bản: Expo SDK 58 (`latest` lúc làm) với React Native 0.88.2, React 19.3.0, Expo Router ~58.0.35, ghim theo `bundledNativeModules.json` của SDK (vì `expo install --fix` không chạy được khi không vào được api.expo.dev). SDK 57 và cũ hơn chỉ có thêm lý do khi cần Expo Go cũ.

Metro dùng `@ielts/shared`:
| Lựa chọn | Nhận xét |
|---|---|
| A. Trỏ `@ielts/shared` tới `packages/shared/src/index.ts` bằng `resolveRequest` trong `metro.config.js` | Không cần build trước, giống `apps/web` (alias webpack). Metro tự biên dịch TS. **Chọn.** |
| B. Dùng `dist/` (CommonJS) qua `main` | Phải `pnpm build` trước mỗi lần chạy, dễ dùng bản cũ. |
| C. Sửa `packages/shared` để xuất ESM/`react-native` condition | Ngoài phạm vi T009-1, ảnh hưởng web và api. |

Điều hướng: Expo Router (file-based, tab `app/(tabs)`), thay vì React Navigation tự cấu hình. Router đã là tiêu chuẩn của template Expo, hỗ trợ kiểu route (`typedRoutes`) và vẫn dùng React Navigation bên dưới.

Test: `jest-expo` + `@testing-library/react-native` (hệ test của React Native), không dùng vitest như các gói khác vì cần preset RN. File test đặt ở `apps/mobile/tests/`, không đặt trong `app/` để Expo Router không coi là màn.

## Kết quả kiểm chứng
- `expo export --platform android --platform ios` thành công (Android 1146 module, iOS 1152 module); bundle chứa mã chấm bài của `@ielts/shared` (`isTextAnswerCorrect`) và màn Lộ trình gọi hàm này. Test jest cũng gọi hàm thật.
- Thử bỏ cấu hình riêng, chỉ dùng `getDefaultConfig`: Metro (tự cấu hình monorepo từ SDK 52) vẫn bundle được, kể cả khi chưa và đã build `dist/`, với bundle trùng hash. Tức alias ở lựa chọn A **không chứng minh là bắt buộc**; giữ lại để kết quả không phụ thuộc vào việc `dist/` có hay không hay đã cũ. Nếu `packages/shared` đổi cách xuất, xóa alias và chạy lại `expo export` để kiểm.
- Chưa chạy trên thiết bị hay giả lập: chưa kiểm thực tế màn hiển thị, chỉ kiểm bundle và test.

## Đăng nhập Google: Expo Go hay development build
Kết luận **dự kiến**, dựa trên mã nguồn gói, chưa thử thực tế: cần development build (EAS hoặc `expo run`), không dùng Expo Go cho đăng nhập Google bản thật. T009-4 phải xác nhận lại bằng hướng dẫn Google của Expo và một lần thử thật trước khi dựa vào kết luận này.
Căn cứ trong `expo-auth-session@58.0.20`:
- Provider Google nhận `webClientId`, `iosClientId`, `androidClientId`; chú thích kiểu ghi client native dành cho "production builds, existing React Native projects, và development builds".
- Redirect native mặc định là `${Application.applicationId}:/oauthredirect`. Trong Expo Go `applicationId` là của Expo Go, không khớp package/bundle id đã đăng ký cho client Android/iOS, nên nhiều khả năng Google sẽ từ chối.
- Proxy `auth.expo.io` đã bị gỡ khỏi `expo-auth-session` (CHANGELOG), nên không còn đường vòng qua Expo Go bằng proxy. Theo suy luận từ cách Google quy định client Web (chưa kiểm), client này chỉ nhận redirect `https` có domain, không nhận scheme `exp://`.
- Provider `Google` của `expo-auth-session` đã đánh dấu `@deprecated`, trỏ sang hướng dẫn "Google authentication" của Expo mà **chưa đọc được**. T009-4 phải đọc hướng dẫn này trước khi chọn giữa `expo-auth-session` và thư viện Google Sign-In native (cũng cần development build). Cả hai cho ID token nên API (xác minh bằng `GOOGLE_CLIENT_ID`) không đổi.
Chưa thử thực tế (chưa có package/bundle id, chưa có client OAuth).
Tài khoản trả phí: development build cho Android tạo được miễn phí (EAS free hoặc build local). Build cho iOS thật trên máy thật cần Apple Developer (99 USD/năm); iOS simulator thì không cần. Việc này cần grace biết trước T009-4.

## Quyết định
Expo SDK 58 + Expo Router + Metro alias tới source của shared + jest-expo. Dùng Expo Go cho phát triển giao diện và luyện tập; đăng nhập Google làm trên development build (T009-4, T009-11).

## Hệ quả
- Người làm phải có development build để thử đăng nhập; giao diện khác vẫn thử nhanh trên Expo Go.
- `packages/shared` phải giữ import không phụ thuộc Node (Metro không có module Node). Hiện kiểm tra bằng `expo export`.
- Phiên bản SDK đổi nhanh; nâng cấp bằng `expo install --fix` khi vào được api.expo.dev.

## Cách đảo ngược
Đổi điều hướng sang React Navigation thuần hoặc bỏ alias Metro đều chỉ nằm trong `apps/mobile`. Hạ SDK: đặt lại phiên bản theo `bundledNativeModules.json` của SDK đó.
