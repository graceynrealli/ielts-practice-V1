# FEAT-005: việc cần làm

Hợp đồng: `api-contract.yaml` cùng thư mục. Phần mobile ở FEAT-009 (T009-4).

## Đã có (kiểm chứng)
- Đổi ID token lấy token của app: `apps/api/src/auth/auth.service.ts:20-25`; làm mới (xoay vòng token): `auth.service.ts:27-31`; controller `apps/api/src/auth/auth.controller.ts`.
- Bảng `refresh_tokens` có `revokedAt`: `apps/api/prisma/schema.prisma`; `consumeRefreshToken` đánh dấu thu hồi khi dùng: `apps/api/src/store/store.ts` (hàm `consumeRefreshToken`).
- API nhận nhiều Google client id cách nhau dấu phẩy: `apps/api/src/config.ts:31`. Hướng dẫn tạo client: `docs/setup-google-oauth.md`.
- CORS chỉ cho `WEB_ORIGIN`: `apps/api/src/main.ts:9`.
- Web hiện (PR #7): token mock lưu `localStorage` (`apps/web/lib/session.ts`), ghi chú trong code nói bản thật không được làm vậy.
- Chưa có `GET /me`, chưa có đăng xuất.

## Quyết định kỹ thuật (tech-lead)
- Web dùng **BFF mỏng trong Next.js** (route handlers): trình duyệt chỉ nói chuyện với `/api/...` của Next; Next giữ token trong cookie `httpOnly` và gắn `Authorization` khi gọi API Nest, tự làm mới khi 401. Lý do: không để token trong JS (AC8) và **không đổi API Nest** (mobile vẫn dùng token trực tiếp). Phương án thay: cookie do API Nest đặt (phải đổi CORS/credentials và API), chưa chọn vì rộng hơn.
- Web lấy ID token bằng Google Identity Services (nút Google, trả `credential` là ID token); không dùng Authorization Code flow, vì API hiện chỉ nhận ID token. ADR 0001 nhắc Authorization Code; chênh lệch này ghi nhận, không cần ADR mới vì API không đổi.
- Hàm gộp `mergeProgress` là hàm thuần trong `packages/shared`, web và mobile dùng chung.

## Việc
| Mã | Nơi làm | Nhánh | Việc | File dự kiến | Phụ thuộc | AC |
|---|---|---|---|---|---|---|
| T005-1 | apps/api + shared (backend) | `feature/feat-005-t1-api-me-logout` | `GET /me` (guard JWT); `POST /auth/logout`; `Store.revokeRefreshToken` ở memory và prisma; dùng kiểu `Me`, `logoutSchema` đã thêm ở T009-2; test (gồm thu hồi rồi refresh = 401, idempotent) | `apps/api/src/me/me.controller.ts`, `auth/auth.controller.ts`, `auth.service.ts`, `store/*` | T004-2 (cùng sửa store), T009-2 (kiểu) | AC7, AC15-AC17 |
| T005-2 | packages/shared (backend) | `feature/feat-005-t2-merge-progress` | `mergeProgress(local, remote)` thuần + kiểu `GuestSnapshot`; test (completed thắng, điểm max, không giảm, bài lạ bị bỏ) | `packages/shared/src/merge.ts`, `merge.test.ts` | không | AC10 |
| T005-3 | apps/web (frontend) | `feature/feat-005-t3-web-session-bff` | Route handlers `/api/auth/login`, `/api/auth/logout`, `/api/session`, và proxy `/api/me/*` (gắn token, tự refresh); bỏ token khỏi localStorage; giữ mock sau `AUTH_MOCK` (dev); cập nhật `getAccessToken()` mà T004-5 đã tách | `apps/web/app/api/**`, `lib/session.ts`, `lib/api.ts` | T005-1, T004-5 | AC5-AC8 |
| T005-4 | apps/web (frontend) | `feature/feat-005-t4-web-google-button` | Nút Google Identity Services, header (Đăng nhập / tên / Đăng xuất), quay về trang cũ, các trạng thái lỗi, biến `NEXT_PUBLIC_GOOGLE_CLIENT_ID` trong `.env.example`, trang `/privacy` (bản nháp tiếng Việt để grace duyệt) | `apps/web/components/auth-menu.tsx`, `app/layout.tsx`, `app/privacy/page.tsx`, `.env.example` | T005-3 | AC1-AC4, AC18 |
| T005-5 | apps/web (frontend) | `feature/feat-005-t5-web-merge-guest` | Luồng gộp sau đăng nhập: đọc dữ liệu khách, `mergeProgress` với `GET /me/progress`, `PUT` phần cần nâng, gửi tối đa 50 lần làm, thông báo, xóa dữ liệu khách; xử lý lỗi giữa chừng | `apps/web/lib/merge-guest.ts`, `components/progress-provider.tsx` | T005-2, T005-4, T004-5 | AC10-AC14 |
| T005-6 | cấu hình (grace) | — | Tạo OAuth client Web (và Android/iOS cho FEAT-009) theo `docs/setup-google-oauth.md`; điền `GOOGLE_CLIENT_ID` (API) và `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (web); thêm origin của local, preview, production; cung cấp email liên hệ cho `/privacy` | secret trên Fly.io/Vercel | không (nên xong sớm, cần để thử đăng nhập thật) | AC19 |
| T005-7 | web e2e (frontend) | `feature/feat-005-t7-web-auth-e2e` | Test với mock verifier: đăng nhập, gộp, đăng xuất (không gọi Google thật) | `apps/web/e2e/*`, `apps/api/src/app.e2e.test.ts` | T005-5 | AC2, AC6, AC10-AC14 |

## Thứ tự
T005-2 và T005-6 làm sớm, song song. T005-1 sau T004-2. Sau đó T005-3 -> T005-4 -> T005-5 -> T005-7.
Mobile (T009-4) chỉ cần T005-1 và T005-2 và client OAuth của T005-6.

## Rủi ro
- Cấu hình OAuth là việc của grace, dễ thành nút thắt: T005-4 làm được với client id giả ở dev, test thật cần T005-6.
- Màn hình đồng ý OAuth ở chế độ Testing chỉ cho email trong danh sách; ra thật cần "Publish app".
- Cookie `SameSite=Lax` và bản preview Vercel (domain khác nhau): kiểm trên preview, không chỉ local.
- Gộp chạy ngay sau đăng nhập có thể trùng với việc lưu của FEAT-004: dùng `clientAttemptId` và quy tắc "chỉ đi lên" để thao tác an toàn khi lặp.
