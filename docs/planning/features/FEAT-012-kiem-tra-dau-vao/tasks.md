# FEAT-012: việc cần làm

Giai đoạn 3; hợp đồng là bản nháp, rà lại khi thực thi. Nên đợi có nội dung B1 (xem spec mục 8).

## Đã có (kiểm chứng)
- Hàm chấm chữ: `packages/shared/src/grading.ts:10-13`; sẽ có `gradeItem` từ T004-1.
- `User` chỉ có `id, googleSub, email, name, createdAt`: `apps/api/prisma/schema.prisma` (model User). Chưa có cột kết quả kiểm tra.
- `GET /me` chưa tồn tại; sẽ có từ T005-1.
- Chưa có thư mục `content/placement/`.

## Việc
| Mã | Nơi làm | Nhánh | Việc | File dự kiến | Phụ thuộc | AC |
|---|---|---|---|---|---|---|
| T012-1 | packages/shared (backend) | `feature/feat-012-t1-placement-logic` | Schema ngân hàng câu (`level`, `lessonId`, câu `choice`/`fill`/`order`), hàm `recommendLevel`, `weakLessons`; test biên | `packages/shared/src/placement.ts`, test | T004-1 | AC7, AC9 |
| T012-2 | content (content) | `feature/feat-012-t2-placement-bank` | Soạn 20 câu (A1: 7, A2: 7, B1: 6) từ nội dung bài đã có; mỗi câu gắn `lessonId`; reviewer kiểm từng câu | `content/placement/placement-v1.json` | T006 (đủ bài), T012-1; B1 cần nội dung B1 | AC7 |
| T012-3 | apps/api (backend) | `feature/feat-012-t3-api-placement` | Migration cột trên `users`; `PUT /me/placement` (409 trong 7 ngày); `GET /me` thêm hai trường; test | `apps/api/prisma/*`, `src/me/*`, `store/*`, `shared/src/api.ts` | T005-1 | AC4, AC5, AC8 |
| T012-4 | apps/web (frontend) | `feature/feat-012-t4-web-placement` | Luồng làm bài, màn kết quả, lối vào ở Lộ trình, khách lưu local và gộp; "Học tiếp" dùng trình độ gợi ý | `apps/web/app/placement/*`, `lib/local-store.ts` | T012-1, T012-2, T012-3, T007-3 | AC1-AC6 |
| T012-5 | mobile (frontend) | `feature/feat-012-t5-mobile-placement` | Như T012-4 cho mobile | `apps/mobile/app/placement/*` | T012-4 (cùng logic), T009-8 | AC1-AC6 |

## Thứ tự
T012-1 và T012-3 song song -> T012-2 -> (T012-4, T012-5).

## Rủi ro
- Câu hỏi đầu vào chất lượng thấp cho gợi ý sai trình độ: thử với vài người học thật trước khi coi là xong (ngoài phạm vi agent; grace tổ chức).
- Chưa có B1 làm kết quả cao nhất bị chặn ở A2: ghi rõ trong màn kết quả.
