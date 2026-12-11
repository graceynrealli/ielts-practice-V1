# FEAT-007: việc cần làm

Hợp đồng: `api-contract.yaml` cùng thư mục. Mobile ở FEAT-009 (T009-8).

## Đã có (kiểm chứng)
- `GET /me/progress` trả toàn bộ tiến độ: `apps/api/src/me/me.controller.ts:26-30`.
- Store chưa có hàm liệt kê lần làm: `apps/api/src/store/store.ts:5-15` (chỉ có `createAttempt`).
- `attempts` có `created_at`, chỉ mục `(user_id, lesson_id)`: `apps/api/prisma/schema.prisma` (model Attempt).
- Roadmap trả `levels[].lessons[]` có `order`: `packages/shared/src/api.ts:27-29`.
- Web (PR #7): `components/progress-provider.tsx` và `lib/tracks.ts` (`progressByLesson`, `statusOf`) đã tính huy hiệu.

## Việc
| Mã | Nơi làm | Nhánh | Việc | File dự kiến | Phụ thuộc | AC |
|---|---|---|---|---|---|---|
| T007-1 | packages/shared (backend) | `feature/feat-007-t1-progress-logic` | Hàm thuần `nextLesson(roadmap, progress)`, `levelProgress(roadmap, progress)`, `computeStreak(dates, now, tzOffsetMinutes)`; dùng kiểu `AttemptSummary`, `Stats` đã thêm ở T009-2; test (gồm nửa đêm giờ VN, bài hết, bài rỗng) | `packages/shared/src/progress.ts`, `progress.test.ts` | T009-2 (kiểu) | AC2, AC3, AC8, AC11, AC12 |
| T007-2 | apps/api (backend) | `feature/feat-007-t2-api-attempts-stats` | `GET /me/attempts`, `GET /me/stats`; `Store.listAttempts`, đếm; memory và prisma; migration `0003` chỉ mục `(user_id, created_at)`; test (không lộ dữ liệu người khác) | `apps/api/src/me/me.controller.ts`, `store/*`, `prisma/schema.prisma`, migration | T007-1, T004-2 | AC9, AC10 |
| T007-3 | apps/web (frontend) | `feature/feat-007-t3-web-me-page` | Trang `/me`: Học tiếp, tiến độ trình độ, lịch sử, trạng thái rỗng/lỗi; nguồn dữ liệu: server khi đăng nhập, local khi khách | `apps/web/app/me/page.tsx`, `components/me/*`, `lib/local-store.ts` | T007-1, T007-2, T005-3, T004-5 | AC1, AC2, AC4, AC5, AC7 |
| T007-4 | apps/web (frontend) | `feature/feat-007-t4-web-roadmap-progress` | Lộ trình: "x/y" mỗi trình độ, điểm cạnh huy hiệu, nút "Học tiếp" | `apps/web/app/roadmap/page.tsx`, `components/lesson-row.tsx` | T007-1, T008-4 | AC6 |
| T007-5 | apps/web (frontend) | `feature/feat-007-t5-web-streak` | Hiện chuỗi ngày học ở `/me` (server: `GET /me/stats`; khách: `computeStreak` trên lần làm local) | `components/me/streak.tsx` | T007-3 | AC8 |

## Thứ tự
T007-1 -> T007-2 -> T007-3 -> (T007-4, T007-5 song song).

## Rủi ro
- Tính chuỗi theo múi giờ dễ sai: test nửa đêm bắt buộc (AC12). Máy khách đổi múi giờ khi đi du lịch làm chuỗi nhảy, chấp nhận.
- Danh sách lần làm lớn dần: đã giới hạn `limit` ≤ 50 và có chỉ mục; chưa cần phân trang.
- `GET /me/stats` quét toàn bộ lần làm để tính chuỗi: ổn ở MVP; nếu chậm thì lưu bảng ngày học riêng (ghi vào ADR khi cần).
