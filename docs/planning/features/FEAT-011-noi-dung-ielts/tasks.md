# FEAT-011: việc cần làm

Giai đoạn 2. Hợp đồng là bản nháp (chỉ thêm một trường tùy chọn).

## Đã có (kiểm chứng)
- `GET /roadmap?track=ielts` trả `levels: []` cố định: `apps/api/src/lessons/lessons.service.ts:27-29` (sẽ đổi ở T008-2 thành lọc theo `tracks`).
- `RoadmapLesson` chưa có `skill`: `packages/shared/src/api.ts:27`.
- Loại bài `open` (có `rubric`, `sample`) đã có: `packages/shared/src/lesson.ts:86-91`.

## Việc
| Mã | Nơi làm | Nhánh | Việc | File dự kiến | Phụ thuộc | AC |
|---|---|---|---|---|---|---|
| T011-1 | packages/shared + api (backend) | `feature/feat-011-t1-lesson-skill` | Trường `skill` (bắt buộc khi có `ielts` trong `tracks`), `RoadmapLesson.skill?`, `roadmap()` trả `skill`; test | `shared/src/lesson.ts`, `api.ts`, `api/src/lessons/lessons.service.ts` | T008-2 | AC1, AC2 |
| T011-2 | content (content) | `docs/feat-011-t2-ielts-outline` | Chốt danh mục bài và dàn ý từng bài (mục tiêu, ví dụ, bài tập), liệt kê nguồn chính thức đã đối chiếu (AC6); grace duyệt | `docs/planning/features/FEAT-011-noi-dung-ielts/noi-dung-ielts.md` | không | AC6 |
| T011-3 | content | `feature/feat-011-t3-batch-1-speaking-1-3` | Soạn bài 1 đến 3 | `content/lessons/a2-101-ielts-*.json` (mã `<trình độ>-<order>-ielts-<tên>`) | T011-1, T011-2 | AC4-AC9 |
| T011-4 | content | `feature/feat-011-t4-batch-2-speaking-4-6` | Soạn bài 4 đến 6 | như trên | T011-3 | AC4-AC9 |
| T011-5 | content | `feature/feat-011-t5-batch-3-speaking-7-8` | Soạn bài 7, 8 | như trên | T011-4 | AC4-AC9 |
| T011-6 | content | `feature/feat-011-t6-batch-4-writing-9-10` | Soạn bài 9, 10 | như trên | T011-5 | AC4-AC9 |
| T011-7 | reviewer | (nhận xét trên mỗi PR nội dung) | Kiểm từng câu, đối chiếu nguồn, kiểm không sao chép đề thật | — | mỗi batch | AC7, AC8 |
| T011-8 | apps/web (frontend) | `feature/feat-011-t8-web-ielts-groups` | Tab IELTS nhóm theo kỹ năng | `apps/web/app/roadmap/page.tsx`, `lib/tracks.ts` | T011-1, T008-4 | AC3 |
| T011-9 | mobile (frontend) | `feature/feat-011-t9-mobile-ielts-groups` | Tab IELTS nhóm theo kỹ năng | `apps/mobile/app/(tabs)/index.tsx` | T011-1, T009-3 | AC3 |

## Thứ tự
T011-1 và T011-2 song song -> T011-3 -> T011-4 -> T011-5 -> T011-6 (tuần tự vì cùng người soạn, mỗi PR chờ reviewer); T011-8 và T011-9 song song sau T011-1.

## Rủi ro
- Chính xác thông tin kỳ thi: dễ sai nếu soạn từ trí nhớ; bắt buộc nguồn (AC6).
- Mã bài IELTS dùng tiền tố trình độ (`a2-`/`b1-`); tránh trùng `order` trong cùng trình độ với bài ngữ pháp: bài kiểm tính toàn vẹn (T008-3) bắt lỗi, và `order` IELTS đề xuất bắt đầu từ 101 để không đụng bài ngữ pháp (quyết định của tech-lead).
- Bài `open` không có phản hồi tự động: người học dễ bỏ qua; chấm AI là feature riêng ở giai đoạn 4.
