# FEAT-013: việc cần làm

Hợp đồng API admin: [api-contract.yaml](api-contract.yaml) (bản nháp, chốt khi bắt đầu thực thi). Hợp đồng `GET /roadmap`, `GET /lessons/:slug` giữ nguyên.

## Đã có (kiểm chứng)
- Đọc bài từ file lúc khởi động: `apps/api/src/lessons/lessons.service.ts:9-17`.
- Schema bài: `packages/shared/src/lesson.ts`; chấm `fix` theo một `wrongIndex`.
- `User` chưa có vai trò: `apps/api/prisma/schema.prisma`. Phiên web đi qua BFF cookie (FEAT-005).

## Việc
| Mã | Nơi làm | Nhánh | Việc | Phụ thuộc | AC |
|---|---|---|---|---|---|
| T013-1 | packages/shared (backend) | `feature/feat-013-t1-content-rules` | Quy tắc kiểm nội dung dùng chung (AC4), kiểu quyền/vai trò/phiên bản, `fix` nhận nhiều chỗ chạm đúng (schema + chấm), test | không | AC4, AC10 |
| T013-2 | apps/api (backend) | `feature/feat-013-t2-lessons-db` | Migration lessons/lesson_versions; seed từ `content/lessons`; `LessonsService` đọc bản xuất bản từ DB + cache 30 giây; lệnh export | T013-1 | AC1, AC2, AC11 |
| T013-3 | apps/api (backend) | `feature/feat-013-t3-rbac` | Migration roles/user_roles/audit_logs; guard quyền; `ADMIN_EMAILS`; API người dùng và vai trò | T013-1 | AC3, AC7, AC8 |
| T013-4 | apps/api (backend) | `feature/feat-013-t4-admin-lessons-api` | API admin soạn bài: tạo, lưu nháp (khóa lạc quan), gửi duyệt, xuất bản, quay lại, lưu trữ, nhật ký | T013-2, T013-3 | AC2 đến AC7 |
| T013-5 | apps/web (frontend) | `feature/feat-013-t5-admin-shell` | `/admin`: đăng nhập, khung menu theo quyền, trang Người dùng và quyền, Nhật ký | T013-3 | AC3, AC8 |
| T013-6 | apps/web (frontend) | `feature/feat-013-t6-admin-editor` | Danh sách bài, trình soạn khối lý thuyết, chọn loại cho từng cấp, form riêng 7 loại, hiện lỗi theo trường, xử lý 409 | T013-4, T013-5 | AC4, AC5 |
| T013-7 | apps/web (frontend) | `feature/feat-013-t7-admin-preview-publish` | Xem trước bằng màn học viên (không ghi tiến độ), nút gửi duyệt, xuất bản, quay lại | T013-6 | AC6, AC9 |
| T013-8 | apps/web + mobile (frontend) | `feature/feat-013-t8-fix-multi-tap` | Màn `fix` nhận nhiều chỗ chạm đúng | T013-1 | AC10 |
| T013-9 | content, .claude (content) | `docs/feat-013-t9-update-skills` | Cập nhật skill `new-lesson`, hook `check-lesson`, `docs/content-schema.md` | T013-4 | |
| T013-10 | reviewer | kèm PR khác | Test phân quyền từng điểm cuối admin, thử xung đột, kiểm seed khớp file | T013-4 | AC1, AC3, AC5 |

## Thứ tự
T013-1 -> (T013-2, T013-3, T013-8 song song) -> T013-4 -> (T013-5 có thể bắt đầu sau T013-3) -> T013-6 -> T013-7 -> T013-9.

## Rủi ro
- Sai phân quyền lộ bản nháp hoặc cho sửa nội dung: test AC3 cho từng điểm cuối, reviewer kiểm riêng.
- Mất nội dung nếu DB hỏng: export định kỳ ra JSON và sao lưu DB; grace cấu hình ở hạ tầng.
- Hai nơi chứa nội dung (file và DB) lệch nhau: sau khi chuyển, file chỉ là seed/export, ghi rõ trong `docs/content-schema.md`.
- ADR 0003 cần grace duyệt trước T013-2.
