# FEAT-010: việc cần làm

Giai đoạn 2. Hợp đồng là **bản nháp** (`api-contract.yaml`); tech-lead rà lại và chốt khi bắt đầu thực thi, sau khi MVP chạy.

## Đã có (kiểm chứng)
- Lần làm bài lưu cả `answers` (JSON) và `score`: `apps/api/prisma/schema.prisma` (model Attempt); ghi qua `POST /me/attempts` ở `apps/api/src/me/me.controller.ts:44-49`.
- Từ FEAT-004, mỗi khóa trong `answers` có `correct`; đây là dữ liệu đầu vào của sổ lỗi sai.
- Chưa có bảng sổ lỗi sai, chưa có endpoint ôn tập.

## Việc
| Mã | Nơi làm | Nhánh | Việc | File dự kiến | Phụ thuộc | AC |
|---|---|---|---|---|---|---|
| T010-1 | packages/shared (backend) | `feature/feat-010-t1-leitner-logic` | Hàm thuần `nextBox(box, correct, now)` và `isDue`; kiểu `ReviewItem`; test | `packages/shared/src/review.ts`, test | T004-1 | AC4, AC11 |
| T010-2 | apps/api (backend) | `feature/feat-010-t2-api-review` | Migration `review_items`; thêm vào sổ khi `POST /me/attempts` có `correct=false`; 3 endpoint; idempotent theo `sessionId`; test (gồm lộ dữ liệu, bài đổi version) | `apps/api/prisma/*`, `src/me/*`, `src/review/*`, `store/*` | T010-1, T004-2 | AC1, AC5-AC8, AC10 |
| T010-3 | apps/web (frontend) | `feature/feat-010-t3-web-review` | Trang `/review` dùng lại thành phần câu của FEAT-004; thẻ "Có n câu cần ôn" ở `/me` | `apps/web/app/review/*`, `components/me/review-card.tsx` | T010-2, T004-4, T007-3 | AC2, AC3, AC6, AC9 |
| T010-4 | mobile (frontend) | `feature/feat-010-t4-mobile-review` | Màn ôn tập + thẻ ở Của tôi | `apps/mobile/app/review.tsx`, `components/me/review-card.tsx` | T010-2, T009-6, T009-8 | AC2, AC3, AC6, AC9 |

## Thứ tự
T010-1 -> T010-2 -> (T010-3, T010-4 song song).

## Rủi ro
- Quy mô sổ lớn dần: có chỉ mục `(user_id, due_at)`; giới hạn `limit` ≤ 10.
- Sửa nội dung bài (đổi `version`) làm mất sổ cũ: chấp nhận (AC7); nội dung nên sửa nhỏ không tăng `version` nếu không đổi câu hỏi.
- Gửi kết quả hai lần: chặn bằng `sessionId`.
