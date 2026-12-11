# FEAT-008: việc cần làm

Không đổi hình dạng API (`GET /roadmap` giữ nguyên request/response, chỉ đổi cách lọc), nên **không có `api-contract.yaml`**. Hợp đồng dữ liệu bài học nằm ở `docs/content-schema.md` (cần cập nhật ở T008-1).

## Đã có (kiểm chứng)
- `Roadmap.track` đang viết lại literal, không dùng `Track`: `packages/shared/src/api.ts:29`.
- Lọc lộ trình hiện chỉ phân biệt `ielts` rỗng và còn lại giống nhau: `apps/api/src/lessons/lessons.service.ts:27-38`.
- Schema bài: `packages/shared/src/lesson.ts:110-132`. Bài 05 không có `tracks`: `content/lessons/a1-05-so-huu.json`.
- `trackSchema` ở `packages/shared/src/index.ts:7`.

## Việc
| Mã | Nơi làm | Nhánh | Việc | File dự kiến sửa | Phụ thuộc | AC |
|---|---|---|---|---|---|---|
| T008-1 | packages/shared (backend) | `feature/feat-008-t1-lesson-tracks` | Thêm `tracks` vào `lessonSchema` (mặc định `["grammar","cefr"]`); `Roadmap.track` dùng `Track`; cập nhật `docs/content-schema.md`; test | `packages/shared/src/lesson.ts`, `api.ts`, `lesson.test.ts`, `docs/content-schema.md` | không (chạy ngay) | AC1 |
| T008-2 | apps/api (backend) | `feature/feat-008-t2-roadmap-by-track` | `roadmap()` lọc theo `tracks`, sắp theo `order`; test cho ba tab và `ielts` rỗng | `apps/api/src/lessons/lessons.service.ts`, test e2e | T008-1 | AC2, AC3, AC4, AC8 |
| T008-3 | packages/shared (backend) | `feature/feat-008-t3-content-integrity-test` | Test duyệt mọi `content/lessons/*.json`: trùng id/slug, id khác tên file, trùng `order` trong một trình độ | `packages/shared/src/lesson.test.ts` | T008-1 | AC7 |
| T008-4 | apps/web (frontend) | `feature/feat-008-t4-web-six-levels` | Màn Lộ trình điền đủ 6 trình độ, dòng "Đang soạn", thông báo tab rỗng, trạng thái tải và lỗi | `apps/web/app/roadmap/page.tsx`, `lib/tracks.ts`, `components/` | T008-2, PR #7 | AC5, AC6 |

## Thứ tự
T008-1 -> (T008-2, T008-3, song song) -> T008-4. T008-1 phải xong trước mọi việc khác sửa `lesson.ts` (T006-1, T011-1).

## Rủi ro
- Xung đột file `lesson.ts` với T006-1: serialize, T008-1 trước.
- Nếu grace chọn ẩn tab CEFR (Q1) thì T008-4 thêm: bỏ `cefr` khỏi `TRACK_ORDER` ở web và mobile.
