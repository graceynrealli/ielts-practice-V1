# FEAT-009: việc cần làm

FEAT-009 **không đổi API**; dùng lại hợp đồng của FEAT-004, 005, 007 (`api-contract.yaml` ở các thư mục đó). Không có `api-contract.yaml` riêng.

Theo quy tắc CLAUDE.md "việc không nói rõ web hay mobile thì hỏi": mọi việc dưới đây ghi rõ **mobile** (`apps/mobile`) hay **web**.

## Đã có (kiểm chứng)
- `apps/mobile` chỉ có `package.json` giả (`typecheck`/`test` chỉ `echo`) và `README.md`: `apps/mobile/package.json`.
- Workspace pnpm `apps/*`, `packages/*`: `pnpm-workspace.yaml`. CI chạy lint, typecheck, test cho toàn bộ: `.github/workflows/ci.yml`.
- `@ielts/shared` xuất `dist/` dạng CommonJS (`main`/`exports` trỏ `./dist/index.js`, kiểu từ `src`): `packages/shared/package.json`. Metro (bundler của Expo) cần được cấu hình để dùng gói này trong monorepo pnpm; **chưa kiểm chứng**, là việc của T009-1.
- Lớp gọi API nằm ở web: `apps/web/lib/api.ts`, `lib/session.ts` (PR #7); chưa có client dùng chung trong `packages/shared`, trái với `docs/architecture.md`.

## Việc
| Mã | Nơi làm | Nhánh | Việc | File dự kiến | Phụ thuộc | AC |
|---|---|---|---|---|---|---|
| T009-1 | mobile (frontend) | `feature/feat-009-t1-expo-scaffold` | Dựng Expo (bản SDK ổn định hiện hành, kiểm khi làm) + Expo Router, TypeScript strict; cấu hình Metro/pnpm dùng `@ielts/shared`; hai tab trống; `typecheck`/`lint`/`test` thật trong CI; **kiểm đăng nhập Google chạy được trong Expo Go hay cần dev build**; ghi quyết định bằng ADR 0002 (skill write-adr) nếu có đánh đổi | `apps/mobile/**`, `pnpm-lock.yaml`, `docs/adr/0002-*.md` | không (chạy ngay) | AC1, AC2, AC13 |
| T009-2 | packages/shared (backend) | `feature/feat-009-t2-shared-api-types-client` | (1) Thêm **một lần** mọi kiểu mới của hợp đồng 004/005/007 vào `api.ts`: `Me`, `logoutSchema`, `AttemptSummary`, `Stats` (chỉ kiểu và schema, không đổi hành vi API). (2) `client.ts`: hàm gọi API có kiểu và kiểm bằng zod cho mọi endpoint của 004, 005, 007; lớp lỗi; chính sách làm mới token do nơi dùng cung cấp (`getTokens`/`onTokens`); test với `fetch` giả. Web không bắt buộc đổi ngay | `packages/shared/src/api.ts`, `client.ts`, `client.test.ts` | T004-2 (cùng sửa `api.ts`), T008-1 | AC6, AC8, AC9 |
| T009-3 | mobile (frontend) | `feature/feat-009-t3-mobile-roadmap-lesson` | Màn Lộ trình (3 tab, 6 trình độ, huy hiệu, trạng thái tải/rỗng/lỗi) và đọc bài (4 loại khối, `**đậm**`, bảng cuộn ngang) | `apps/mobile/app/(tabs)/index.tsx`, `app/lessons/[slug].tsx`, `components/*` | T009-1, T009-2, T008-2 | AC3-AC5, AC10-AC12 |
| T009-4 | mobile (frontend) | `feature/feat-009-t4-mobile-google-login` | Đăng nhập Google (`expo-auth-session`), `expo-secure-store`, làm mới, đăng xuất, gộp tiến độ khách bằng `mergeProgress`, kho dữ liệu khách (AsyncStorage) | `apps/mobile/lib/auth.ts`, `lib/local-store.ts`, `app/(tabs)/me.tsx` | T009-1, T009-2, T005-1, T005-2, T005-6 (client Android/iOS) | AC8 |
| T009-5 | mobile (frontend) | `feature/feat-009-t5-mobile-practice-shell` | Vỏ luyện tập + `choice`, `fill`, `order`, tổng kết cấp; xử lý bàn phím | `apps/mobile/app/lessons/[slug]/practice.tsx`, `components/practice/*` | T004-1, T009-3 | AC6, AC7 |
| T009-6 | mobile (frontend) | `feature/feat-009-t6-mobile-practice-rest` | `fix`, `translate`, `open`, màn kết quả, lưu kết quả (API/local), hàng đợi gửi lại (`clientAttemptId`), đánh dấu `in_progress` | `components/practice/*`, `lib/sync-queue.ts` | T009-5, T004-2, T009-4 | AC6 |
| T009-7 | mobile (frontend) | `feature/feat-009-t7-mobile-tap-component` | Thành phần câu `tap` | `components/practice/tap-item.tsx` | T006-1, T009-5 | AC6 |
| T009-8 | mobile (frontend) | `feature/feat-009-t8-mobile-me-screen` | Màn Của tôi: Học tiếp, tiến độ, lịch sử, chuỗi ngày; "x/y" và nút "Học tiếp" ở Lộ trình | `app/(tabs)/me.tsx`, `components/me/*` | T007-1, T007-2, T009-4, T009-6 | AC4, AC9 |
| T009-9 | mobile (frontend) | `feature/feat-009-t9-mobile-speech-offline` | (nên có) Nút loa `expo-speech`; lưu bài đã mở để đọc/làm ngoại tuyến | `components/speak-button.tsx`, `lib/lesson-cache.ts` | T009-6 | AC15, AC16 |
| T009-10 | web (frontend) | `feature/feat-009-t10-web-speak-button` | (nên có) Nút loa Web Speech API cạnh câu ví dụ ở trang bài; ẩn nếu trình duyệt không hỗ trợ | `apps/web/components/speak-button.tsx`, `app/lessons/[slug]/page.tsx` | PR #7 | AC15 |
| T009-11 | mobile + tài liệu (frontend) | `feature/feat-009-t11-mobile-docs-eas` | `docs/setup-mobile.md` (chạy thử từ máy trắng), `eas.json` profile `preview`, cập nhật `.env.example` (`EXPO_PUBLIC_API_URL`, client id) | `docs/setup-mobile.md`, `apps/mobile/eas.json`, `.env.example` | T009-4 | AC13, AC14 |
| T009-12 | kiểm tay (reviewer) | — | Chạy toàn bộ luồng MVP trên iOS simulator và Android emulator (và máy thật nếu có): AC1 đến AC12; ghi kết quả vào PR cuối | — | T009-8 | AC1-AC12 |
| T009-13 | cấu hình (grace) | — | Đặt tên app và bundle/package id; tạo tài khoản Expo; tạo client OAuth Android/iOS (cùng T005-6) | — | không | AC8, AC14 |

## Thứ tự và song song với web
- Chạy ngay, song song web: T009-1 (dựng khung).
- Sau T008-1 và T004-2 (cùng sửa `api.ts`): T009-2. Từ đây T005-1, T007-1 và T007-2 chỉ **dùng** kiểu đã có, không thêm vào `api.ts` nữa.
- Sau T009-2: T009-3 (đọc), T009-4 (đăng nhập, cần T009-13).
- Luyện tập mobile (T009-5 đến T009-7) chạy **cùng lúc** với luyện tập web (T004-3 đến T004-5) vì cùng dựa vào T004-1.
- T009-8, T009-9, T009-11 sau cùng; T009-12 kết thúc.
Một người duyệt PR cho hai nền tảng: nên xen kẽ, mỗi tuần một nhịp "web rồi mobile" cho cùng một tính năng để tránh dồn.

## Rủi ro
- **Metro + pnpm monorepo + gói `@ielts/shared` xuất CommonJS** hay lỗi (symlink, hoisting). T009-1 phải chứng minh chạy được `import` từ shared trước khi làm màn nào khác.
- Đăng nhập Google trong Expo Go có thể không dùng được cho client Android/iOS (cần dev build, cần package/bundle id thật): kiểm sớm ở T009-1; nếu cần tài khoản trả phí thì báo grace.
- Hai nền tảng dùng chung `packages/shared`: đổi hợp đồng giữa chừng làm hỏng cả hai. Quy tắc CLAUDE.md "không sửa `api-contract.yaml` đã chốt khi đang thực thi" càng quan trọng.
- Phiên bản Expo/React Native đổi nhanh: không ghim số phiên bản trong kế hoạch này; T009-1 chọn bản ổn định lúc làm và ghi vào ADR.
