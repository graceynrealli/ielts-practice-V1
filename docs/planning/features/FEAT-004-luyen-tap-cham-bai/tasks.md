# FEAT-004: việc cần làm

Hợp đồng: `api-contract.yaml` cùng thư mục. Mobile của feature này làm trong FEAT-009 (T009-5, T009-6), dùng lại T004-1.

## Đã có (kiểm chứng)
- API ghi tiến độ và lần làm: `apps/api/src/me/me.controller.ts:32-49`; lưu: `apps/api/src/store/store.ts:5-15`, `memory-store.ts`, `prisma-store.ts`.
- Giới hạn điểm hiện 10000: `packages/shared/src/api.ts:4`.
- Hàm chấm chữ: `packages/shared/src/grading.ts:10-13`. Chưa có hàm chấm theo loại bài, chưa có kiểu câu trả lời.
- Bảng `attempts` không có `client_attempt_id`: `apps/api/prisma/schema.prisma` (model Attempt).
- Web (PR #7, chưa merge): đọc bài ở `apps/web/app/lessons/[slug]/page.tsx`; tiến độ qua `components/progress-provider.tsx`, phiên mock ở `lib/session.ts`.

## Việc
| Mã | Nơi làm | Nhánh | Việc | File dự kiến | Phụ thuộc | AC |
|---|---|---|---|---|---|---|
| T004-1 | packages/shared (backend) | `feature/feat-004-t1-grading-logic` | Hàm thuần: `gradeItem(exercise, itemIndex, response)`, `scoreOf(results)`, `buildAnswers(results)`; kiểu `ItemResponse` theo loại; test cả 6 loại (gồm `fix` sai vị trí, `order` có dấu câu, `translate` tự đánh giá, bài chỉ có `open`) | `packages/shared/src/practice.ts`, `practice.test.ts`, `index.ts` | không | AC3-AC12, AC23 |
| T004-2 | apps/api + shared (backend) | `feature/feat-004-t2-progress-rules` | `MAX_SCORE`=100; tiến độ chỉ đi lên, điểm giữ max; `clientAttemptId` (migration `0002`, unique `(user_id, client_attempt_id)`); giới hạn `answers` 64 KB; cập nhật memory-store và prisma-store; test (gồm integration với Postgres); kiểm điểm mock của PR #7 không vượt 100 | `shared/src/api.ts`, `api/src/store/*`, `me/me.controller.ts`, `prisma/schema.prisma`, migration, test | T008-1 (cùng sửa `api.ts`) | AC18-AC21 |
| T004-3 | apps/web (frontend) | `feature/feat-004-t3-web-practice-shell` | Route `/lessons/[slug]/practice`: vỏ luyện tập (tải bài, cấp, một câu một lần, nút Kiểm tra/Câu tiếp, tổng kết cấp) + câu `choice`, `fill`, `order` | `apps/web/app/lessons/[slug]/practice/`, `components/practice/*` | T004-1, PR #7 | AC2-AC4, AC7, AC8, AC10, AC22 |
| T004-4 | apps/web (frontend) | `feature/feat-004-t4-web-practice-rest` | Câu `fix`, `translate`, `open` + màn kết quả cuối bài (điểm, câu sai, làm lại câu sai/cả bài, bài tiếp theo) | `components/practice/*`, `practice/result` | T004-3 | AC5, AC6, AC9, AC11, AC12 |
| T004-5 | apps/web (frontend) | `feature/feat-004-t5-web-save-results` | Lưu kết quả: đăng nhập gọi API, khách ghi localStorage (`ielts-guest-v1`), hàng đợi gửi lại có `clientAttemptId`, thông báo AC16; đánh dấu `in_progress` khi bắt đầu; lấy token qua một hàm `getAccessToken()` để FEAT-005 thay phần phiên | `apps/web/lib/local-store.ts`, `lib/session.ts`, `lib/sync-queue.ts`, `components/progress-provider.tsx` | T004-2, T004-3 | AC13-AC16 |
| T004-6 | apps/web (frontend) | `feature/feat-004-t6-web-lesson-entry` | Nút "Làm bài tập" ở trang bài, ẩn khi bài không có bài tập; nhắc đăng nhập cuối bài khi là khách; (nên có) AC17 tiếp tục giữa chừng | `apps/web/app/lessons/[slug]/page.tsx`, `lib/draft.ts` | T004-4, T004-5 | AC1, AC17 |
| T004-7 | apps/web (frontend) | `feature/feat-004-t7-web-e2e-smoke` | Test trình duyệt một đường chính: khách làm hết bài 05, thấy điểm, tải lại vẫn còn "Hoàn thành". Nếu chưa có Playwright thì thêm vào `apps/web` và CI | `apps/web/e2e/*`, `ci.yml` | T004-6 | AC1-AC5, AC15 |

## Thứ tự
- Wave 1 (song song): T004-1, T004-2 (sau T008-1).
- Wave 2: T004-3 -> T004-4 -> T004-5 -> T004-6 -> T004-7 (cùng một người nên tuần tự; T004-5 chỉ cần T004-2, T004-3).
- Mobile: T009-5, T009-6 chạy song song với wave 2 sau khi T004-1 và T004-2 merge.

## Rủi ro
- Hàm chấm sai ở một loại làm sai cả hai nền tảng: T004-1 là việc phải có test đầy đủ và reviewer kiểm kỹ trước khi web/mobile dùng.
- `fix` dựa vào tách từ bằng dấu cách (`lesson.ts:60-69` kiểm `wrongIndex` theo cách này): giao diện phải tách đúng như schema, không tách theo cách khác.
- Điểm mock của PR #7 có thể >100: kiểm trong T004-2.
- Migration `0002` thêm cột: chạy được trên DB đang có dữ liệu (cột cho phép null).
