# ADR 0005: Vẽ game trên mobile bằng Reanimated và Skia

## Trạng thái
Proposed (chờ grace duyệt). 2026-12-24.

## Bối cảnh
Bắn chữ (FEAT-021) là game đầu tiên trên mobile cần hoạt ảnh liên tục: trần trôi, đạn bay, bóng nổ và hạt. grace đã thử bản spike trên iPhone qua Expo Go và thấy dùng được.

## Các lựa chọn
| Lựa chọn | Được | Mất |
|---|---|---|
| Chỉ `Animated` của React Native | Không thêm thư viện | Nhiều hạt và đạn bay chạy trên luồng JS, dễ giật |
| Reanimated cho chuyển động, Skia `Atlas` cho hạt | Chạy trên luồng UI; 200 hạt vẽ một lần; đã thử trên máy | Thêm ba thư viện native, app nặng hơn |
| Vẽ cả sân bằng Skia | Một mô hình vẽ duy nhất | Phải tự dựng chữ, chạm và trợ năng; web và mobile khác nhau nhiều hơn |

## Quyết định
Dùng `react-native-reanimated` (kèm `react-native-worklets`) cho chuyển động và `@shopify/react-native-skia` cho hạt, tim và nút vẽ. Bóng là `View` thường. Ngắm bắn dùng `PanResponder` có sẵn, không thêm `react-native-gesture-handler`.

## Hệ quả
- Phiên bản đang dùng: Reanimated 4.7.1, worklets 0.13.3, Skia 2.14.0 (chạy được trong Expo Go).
- Bản app đã phát hành trước đây không có phần native này: cần build mới khi lên TestFlight.
- Jest không chạy được phần native, `apps/mobile/jest.setup.ts` thay bằng mock.
- Android chưa thử trên máy thật.

## Cách đảo ngược
Gỡ ba thư viện và viết lại `apps/mobile/components/games/ban-chu/` bằng `Animated`. Luật chơi nằm ở `packages/shared` nên không đổi.
