# Mô hình dữ liệu

Phiên bản 1.0, 2026-12-21. Nguồn sự thật: `apps/api/prisma/schema.prisma` và 6 migration (`0001_init` đến `0006_password_credentials`). PostgreSQL, truy cập qua Prisma. Tên cột dưới đây là tên trong DB (snake_case).

## 1. Sơ đồ quan hệ
```
users 1--n progress        users 1--n attempts       users 1--n level_progress
users 1--n refresh_tokens  users 1--1 password_credentials (chỉ tài khoản quản trị)
users n--n roles (qua user_roles)
lessons 1--n lesson_versions
xp_config (một dòng, id = 1)         audit_logs (độc lập, ghi nhật ký)
```
`progress`, `attempts`, `level_progress` tham chiếu `lesson_id` là chuỗi `lessons.id` nhưng **không có khóa ngoại** tới `lessons` (để bài có thể lưu trữ hoặc đổi nguồn mà không mất lịch sử).

## 2. Bảng
### users
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | uuid PK | |
| google_sub | text unique | mã người dùng Google; tài khoản admin mật khẩu dùng giá trị riêng **[Giả định]** |
| email, name | text | chỉ hai thông tin cá nhân được lưu |
| created_at | timestamp | |

### password_credentials (FEAT-016)
`user_id` PK/FK (xóa dây chuyền), `username` unique, `password_hash`, `failed_count` (mặc định 0), `locked_until`, `updated_at`. Chỉ tạo từ biến `ADMIN_USERNAME` + `ADMIN_PASSWORD_HASH` mỗi lần API khởi động. Không có đăng ký mở.

### refresh_tokens
`id`, `user_id` FK, `token_hash` unique (lưu băm, không lưu token thô), `expires_at`, `revoked_at`. Thu hồi khi logout hoặc khi xoay vòng.

### lessons
| Cột | Ghi chú |
|---|---|
| id PK (chuỗi) | ví dụ `a1-12-hien-tai-don`; không đổi sau khi tạo |
| slug unique | dùng trong URL |
| level | A1..C2 |
| order | thứ tự trong trình độ; không trùng trong cùng trình độ |
| tracks text[] | `grammar`, `cefr`, `ielts` |
| published_number | số phiên bản đang xuất bản, null nếu chưa |
| archived_at | lưu trữ |
| created_at | |

### lesson_versions
`id` uuid, `lesson_id` FK (xóa dây chuyền), `number` (unique theo bài), `status` (`draft` / `in_review` / `published` / `superseded`), `content` jsonb (đúng `lessonSchema`), `row_version` (khóa lạc quan), `author_id`, `created_at`, `updated_at`, `published_at`.

### progress
Khóa chính (`user_id`, `lesson_id`). `status` (`in_progress` / `completed`), `score` (0..100, null được), `highest_difficulty` (`easy|medium|hard`, chỉ tăng, null với bài hoàn thành trước FEAT-014), `updated_at`.

### attempts
| Cột | Ghi chú |
|---|---|
| id uuid PK | |
| user_id, lesson_id | |
| answers jsonb | tối đa 64 KB khi gửi |
| score | 0..100 |
| client_attempt_id | uuid từ client; unique cùng `user_id` để idempotent |
| difficulty | null với client cũ |
| mode | null = đầy đủ; `retry` = làm lại câu sai |
| passed | bool, null với bản ghi cũ |
| xp_awarded | XP nhận ở lần này (mặc định 0) |
| first_pass | có phải lần đầu đạt mức này |
| created_at | |
Chỉ mục: (`user_id`, `lesson_id`), (`user_id`, `created_at`).

### level_progress (FEAT-014)
Khóa chính (`user_id`, `lesson_id`, `difficulty`). `status` (`attempted|passed`), `best_score`, `xp_awarded`, `passed_at`, `updated_at`. Đây là cổng để XP chỉ trao một lần cho mỗi (bài, mức).

### xp_config
Một dòng (`id = 1`): `easy_xp`, `medium_xp`, `hard_xp`, `row_version`, `updated_by`, `updated_at`. Migration 0005 có ràng buộc CHECK: `id = 1` và mỗi giá trị 0..1000. Mặc định 10/20/30.

### roles, user_roles
`roles`: `id`, `key` (unique, có thể null; `admin`, `editor`, `reviewer` là vai trò mặc định), `name` (unique), `permissions text[]`. `user_roles`: khóa chính (`user_id`, `role_id`), xóa dây chuyền cả hai phía.

### audit_logs
`id`, `actor_id`, `action`, `entity`, `entity_id`, `detail` jsonb (hiện chưa ghi chi tiết thay đổi), `created_at` (có chỉ mục).

## 3. Quy tắc toàn vẹn
1. Một dòng `level_progress` cho mỗi (người, bài, mức); XP chỉ trao khi dòng chuyển sang `passed` lần đầu.
2. `highest_difficulty` và `level_progress.status = passed` không bao giờ hạ.
3. `attempts` không bao giờ bị sửa sau khi tạo (chỉ thêm).
4. Xóa `users` xóa dây chuyền `progress`, `attempts`, `level_progress`, `refresh_tokens`, `user_roles`, `password_credentials`. Chưa có nút "xóa tài khoản" trong app; hiện xóa theo yêu cầu qua email (trang `/privacy`) bằng thao tác thủ công trên DB. Cần chức năng tự phục vụ trước khi lên store.
5. Bài xuất bản: tối đa một `lesson_versions.status = published` cho mỗi bài; bản cũ thành `superseded`.
6. `content` luôn qua zod + `lessonContentIssues` trước khi lưu.

## 4. Dữ liệu trên máy khách
| Nơi | Khóa | Nội dung |
|---|---|---|
| Web: cookie httpOnly `path=/api` | token | access và refresh token (do BFF đặt, JavaScript không đọc) |
| Web: cookie `ielts_s` `path=/` | đánh dấu | cho middleware biết đã đăng nhập, không chứa bí mật |
| Web: localStorage | tiến độ khách, XP khách (`GuestLevel`), hàng đợi kết quả chờ gửi, cài đặt âm thanh/chuyển động | xem `packages/shared` (`merge.ts`, `sound.ts`, `xp.ts`) |
| Mobile | cùng loại dữ liệu bằng lưu trữ riêng của Expo | token lưu bằng `expo-secure-store` (`apps/mobile/lib/token-store.ts`); dữ liệu khác qua `lib/storage.ts` |

## 5. Cấu trúc nội dung bài (jsonb)
Xem `docs/content-schema.md`. Tóm tắt:
- Trường bắt buộc: `id`, `slug`, `title`, `level`, `order`, `version`, `sections`, `exercises`. Tùy chọn: `tracks`.
- `sections`: `text`, `table`, `example`, `tip`.
- `exercises[]`: mỗi phần tử là một cấp gồm `type`, `title`, `instruction`, `items`, `difficulty`. Bảy loại: `choice`, `fill`, `fix`, `order`, `tap`, `translate`, `open`.
- Nội dung gốc: 40 file trong `content/lessons/`.

## 6. Di chuyển dữ liệu và sao lưu
- Migration: `pnpm --filter @ielts/api db:migrate` (chạy tự động khi container khởi động trên Render theo `render.yaml`).
- Nhập bài: tự động khi `lessons` rỗng; thủ công `content:seed`; cập nhật bài mới hơn `content:update`.
- Sao lưu nội dung: `content:export <thư mục>`. Sao lưu toàn DB do nhà cung cấp (Neon/Fly) **[Giả định]** gói miễn phí chỉ có khôi phục theo thời điểm giới hạn; grace nên kiểm.
