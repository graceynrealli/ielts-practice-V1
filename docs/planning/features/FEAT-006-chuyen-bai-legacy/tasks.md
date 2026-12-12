# FEAT-006: việc cần làm

Không đổi API và **không có `api-contract.yaml`**: bài học đi qua `GET /lessons/:slug` và `GET /roadmap` hiện có (`apps/api/src/lessons/lessons.controller.ts:10-19`). Hợp đồng dữ liệu là schema ở `packages/shared/src/lesson.ts` và `docs/content-schema.md`.

## Đã có (kiểm chứng)
- Schema bài và 6 loại bài tập: `packages/shared/src/lesson.ts:59-107` (không có `tap`).
- API đọc toàn bộ `content/lessons/*.json` khi khởi động và kiểm bằng `lessonSchema`: `apps/api/src/lessons/lessons.service.ts:12-17`.
- Mẫu bài đã chuyển: `content/lessons/a1-05-so-huu.json`. Hook `check-lesson.sh` kiểm trường bắt buộc khi sửa file trong `content/lessons/`.
- Bản HTML cũ: bài 04, 06, 09, 11 dùng định dạng dữ liệu riêng (không có `type:'...'`), 10, 12-19 dùng `type:`; riêng `tap` ở bài 10, 12, 13, 15, 16, 19 và `para` ở bài 12, 13 (kiểm bằng grep, chưa chuyển thử).

## Việc
| Mã | Nơi làm | Nhánh | Việc | File dự kiến | Phụ thuộc | AC |
|---|---|---|---|---|---|---|
| T006-1 | packages/shared (backend) | `feature/feat-006-t1-tap-exercise` | Thêm loại `tap` vào schema (`sentence`, `answerIndex`, `explanation`; kiểm chỉ số trỏ vào chữ); thêm `fix.remove`, `fix.accepted`, `order.alsoAccept` (spec mục 5b); mở rộng `gradeItem` và `ItemResponse` cho `tap` và các trường mới; cập nhật `docs/content-schema.md`; test | `packages/shared/src/lesson.ts`, `practice.ts`, tests, `docs/content-schema.md` | T008-1, T004-1 | AC6 |
| T006-2 | content (content) | `feature/feat-006-t2-batch-1-bai-04-06-09` | Chuyển bài 04, 06, 09 (định dạng cũ riêng, không dùng `tap`). Mô tả PR có bảng đối chiếu số câu | `content/lessons/a1-04-*.json`, `a1-06-*.json`, `a1-09-*.json` | không (đã viết xong bản đầu; sửa lại câu `fix`/`order` bị ảnh hưởng sau T006-1) | AC1-AC5 |
| T006-3 | apps/web (frontend) | `feature/feat-006-t3-web-tap-component` | Thành phần câu `tap` trong trang luyện tập, dùng `gradeItem` | `apps/web/components/practice/tap-item.tsx` | T006-1, T004-3 | AC6, AC8 |
| T006-4 | content | `feature/feat-006-t4-batch-2-bai-10-11-15` | Chuyển bài 10, 11 (viết lại cả câu thành `fill`), 15 | `content/lessons/a1-10-*`, `a1-11-*`, `a1-15-*` | T006-1 | AC1-AC5 |
| T006-5 | content | `feature/feat-006-t5-batch-3-bai-12-13` | Chuyển bài 12, 13 (có `para` và `tap`) | `a1-12-*`, `a2-13-*` | T006-1 | AC1-AC5 |
| T006-6 | content | `feature/feat-006-t6-batch-4-bai-14-16-17` | Chuyển bài 14, 16, 17 | `a2-14-*`, `a1-16-*`, `a1-17-*` | T006-1 | AC1-AC5 |
| T006-7 | content | `feature/feat-006-t7-batch-5-bai-18-19` | Chuyển bài 18, 19 | `a1-18-*`, `a2-19-*` | T006-1 | AC1-AC5 |
| T006-8 | reviewer | (nhận xét trên từng PR T006-2, 4-7) | Kiểm từng câu: đáp án, `answers` đủ, giải thích, ví dụ, đối chiếu số câu cũ-mới. Không merge khi thiếu | — | mỗi batch | AC5 |
| T006-9 | apps/api test (backend) | `feature/feat-006-t9-roadmap-14-lessons` | Test e2e: lộ trình `grammar` có đúng 11 bài A1 và 3 bài A2 theo thứ tự | `apps/api/src/app.e2e.test.ts` | T006-2, T006-4, T006-5, T006-6, T006-7 | AC7 |
| T006-10 | kiểm tay (reviewer) | — | Mở từng bài trên web và mobile, làm hết các cấp, đối chiếu một số câu với bản HTML | — | T006-3, T009-7 | AC8 |

## Thứ tự
- Chạy ngay: T006-2 (không phụ thuộc gì).
- Sau T008-1 và T004-1: T006-1, rồi T006-3.
- Sau T006-1: T006-4, T006-5, T006-6, T006-7 (khác tệp nhau, có thể chạy nhiều phiên song song; nhưng mỗi PR chờ reviewer).
- T006-9 và T006-10 cuối cùng.

## Rủi ro
- Đáp án sai khi chuyển tay: giảm bằng bảng đối chiếu số câu và reviewer kiểm từng câu; bài tập trong HTML cũ nằm trong script, nên so sánh bằng cách đọc dữ liệu `L1, L2...` chứ không chỉ nhìn giao diện.
- Bài 04, 06, 09, 11 có định dạng riêng: người chuyển phải đọc script thật, không đoán theo bài 12.
- Cấp cũ trộn loại bài: phải tách cấp (schema bắt mỗi cấp cùng loại); số cấp mới có thể nhiều hơn cũ, ghi rõ trong PR.
- Khởi động API nạp toàn bộ bài: thêm bài cần deploy API (chấp nhận ở MVP).
