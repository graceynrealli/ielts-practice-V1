# Tổng quan API

Phiên bản 1.0, 2026-12-21. REST JSON, NestJS. Nguồn: các controller trong `apps/api/src` và zod trong `packages/shared/src/api.ts`. Hợp đồng chi tiết từng tính năng: `docs/planning/features/*/api-contract.yaml`. Khi khác nhau, code đúng.

## 1. Quy ước chung
- Xác thực: `Authorization: Bearer <accessToken>` (JWT, 15 phút). Web không gọi API trực tiếp từ trình duyệt mà qua BFF (`apps/web/app/api/*`), BFF lấy token từ cookie.
- Lỗi: mã HTTP chuẩn, thân JSON của NestJS (`statusCode`, `message`). Dữ liệu sai dạng -> 400 (kiểm bằng zod, `parseBody`/`parseQuery`).
- Giới hạn tần suất: có giới hạn toàn cục; nhóm `/auth/*` 10 yêu cầu/phút/IP (429 khi vượt).
- Thời gian: ISO 8601 (UTC). `tzOffsetMinutes` do client gửi khi cần tính ngày địa phương.
- Tương thích ngược: trường mới là tùy chọn; client cũ gửi thiếu `difficulty` vẫn ghi nhận, không có XP.

## 2. Sức khỏe
| Phương thức, đường dẫn | Quyền | Mô tả |
|---|---|---|
| GET `/health` | công khai | trạng thái sống |
| GET `/health/db` | công khai | kiểm kết nối DB (kiểm tay; keepalive gọi `/health`) |

## 3. Đăng nhập
| Phương thức, đường dẫn | Thân yêu cầu | Trả về | Ghi chú |
|---|---|---|---|
| POST `/auth/google` | `{ idToken }` | `{ accessToken, refreshToken, expiresIn }` | xác minh với `GOOGLE_CLIENT_ID` (nhiều id, phân tách phẩy); 401 nếu sai |
| POST `/auth/password` | `{ username, password }` | như trên | chỉ tài khoản quản trị; khóa 15 phút sau 5 lần sai; lỗi luôn cùng một thông báo |
| POST `/auth/mock` | không | như trên | 404 trừ khi `AUTH_MOCK=true` (chỉ dev/test) |
| POST `/auth/refresh` | `{ refreshToken }` | token mới | xoay vòng refresh token |
| POST `/auth/logout` | `{ refreshToken }` | 204 | không cần access token; luôn 204 |

## 4. Nội dung công khai
| Phương thức, đường dẫn | Mô tả |
|---|---|
| GET `/roadmap?track=grammar|cefr|ielts` | `{ track, levels: [{ level, lessons: [{ id, slug, title, order }] }] }`; chỉ bản đã xuất bản |
| GET `/lessons/:slug` | nội dung bài (`lessonSchema`); 404 nếu không có hoặc chưa xuất bản |
| GET `/xp-config` | `{ easy, medium, hard }` XP hiện hành |

## 5. Dữ liệu của tôi (cần đăng nhập)
| Phương thức, đường dẫn | Mô tả |
|---|---|
| GET `/me` | `{ id, email, name }` |
| GET `/me/progress` | danh sách `ProgressEntry` (`lessonId`, `status`, `score`, `updatedAt`, `highestDifficulty`, `levels[]`) |
| PUT `/me/progress/:lessonId` | `{ status, score?, difficulty?, levels? }`; dùng để gộp tiến độ khách; trả `ProgressPutResult` kèm `xpAwarded`; 404 nếu bài không tồn tại |
| POST `/me/attempts` | `{ lessonId, answers, score, clientAttemptId?, difficulty?, mode?, passed? }` -> 201 `{ id, xpAwarded, firstPass, totalXp? }`; 413 nếu `answers` > 64 KB; 404 nếu bài không có; server kiểm lại "đạt" |
| GET `/me/attempts?lessonId=&limit=` | lịch sử gần đây (`limit` 1..50, mặc định 20) |
| GET `/me/stats?tzOffsetMinutes=` | `{ currentStreakDays, longestStreakDays, completedLessons, attemptsCount, totalXp?, xpByDifficulty? }` |

## 6. Quản trị (`/admin/*`, cần đăng nhập và quyền)
| Phương thức, đường dẫn | Quyền |
|---|---|
| GET `/admin/me` | mọi người đăng nhập (trả danh sách quyền của mình) |
| GET `/admin/lessons` | `lesson.read_draft` |
| POST `/admin/lessons` | `lesson.edit` |
| GET `/admin/lessons/:id/versions` | `lesson.read_draft` |
| POST `/admin/lessons/:id/versions` | `lesson.edit` |
| GET `/admin/lessons/:id/versions/:number` | `lesson.read_draft` |
| PUT `/admin/lessons/:id/versions/:number` | `lesson.edit` (khóa lạc quan `rowVersion`) |
| POST `/admin/lessons/:id/versions/:number/submit` | `lesson.submit` |
| POST `/admin/lessons/:id/versions/:number/publish` | `lesson.publish` |
| POST `/admin/lessons/:id/archive` | `lesson.archive` |
| GET `/admin/users`, PUT `/admin/users/:userId/roles` | `user.manage` |
| GET/POST `/admin/roles`, PUT `/admin/roles/:roleId` | `role.manage` |
| GET/PUT `/admin/xp-config` | `xp.manage` (PUT kèm `rowVersion`) |
| GET `/admin/audit` | `audit.read` |

Mã lỗi thường gặp: 401 (thiếu hoặc hết hạn token), 403 (thiếu quyền), 404, 409 (xung đột phiên bản hoặc trùng mã), 400 (không hợp lệ, kèm thông báo tiếng Việt cho form), 413, 429.

## 7. BFF của web (`apps/web/app/api`)
Nhóm route: `auth` (đăng nhập, đăng xuất, đặt cookie), `session` (kiểm phiên, khôi phục cookie đánh dấu), `me`, `admin`, `xp-config`. Mục đích: giữ token trong cookie httpOnly và tránh CORS. **[Giả định]** Danh sách route chi tiết xem trực tiếp thư mục này; tài liệu chưa liệt kê từng cái.

## 8. Biến môi trường
Danh sách đầy đủ ở `.env.example`. Quan trọng: API cần `DATABASE_URL`, `JWT_SECRET` (>= 32 ký tự), `GOOGLE_CLIENT_ID`, `WEB_ORIGIN`, `ADMIN_EMAILS`, tùy chọn `ADMIN_USERNAME` + `ADMIN_PASSWORD_HASH`. Web cần `NEXT_PUBLIC_API_URL` (hoặc `API_URL` cho server), `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
