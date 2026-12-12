# apps/mobile

App Expo (SDK 58) + Expo Router, TypeScript strict. Dùng `@ielts/shared`. Xem `docs/adr/0002-mobile-expo-metro-navigation.md`.

Chạy thử (từ gốc repo, sau `pnpm install`):

```
cp .env.example .env            # EXPO_PUBLIC_API_URL: dùng IP máy tính trong LAN khi chạy trên điện thoại thật, không dùng localhost
pnpm --filter @ielts/mobile start   # quét mã QR bằng Expo Go
pnpm --filter @ielts/mobile export  # kiểm Metro bundle được cho Android và iOS
```
Đăng nhập Google sẽ cần development build, không chạy trong Expo Go (xem ADR 0002).
