# Thiết kế kiến trúc (SAD)

Phiên bản 1.0, 2026-12-21. Bổ sung cho `docs/architecture.md` (ngắn) và ADR 0001 đến 0003. Mô tả kiến trúc **hiện có**.

## 1. Bối cảnh hệ thống
```
Học viên / Quản trị
   |                       +--------------------+
   |  trình duyệt          | Google Identity    |  (xác minh ID token)
   v                       +---------^----------+
+--------------+   BFF (cookie)       |
| Web Next.js  |----------------+     |
| (Vercel)     |                |     |
+--------------+                v     |
+--------------+   Bearer   +----------------+      +-----------------+
| Mobile Expo  |----------->| API NestJS     |----->| PostgreSQL      |
+--------------+            | (Render/Fly)   |      | (Neon/Fly)      |
                            +----------------+      +-----------------+
                              ^ keepalive (GitHub Actions)
```
Bên ngoài: Google (đăng nhập), Vercel, Render hoặc Fly.io, Neon, GitHub Actions (CI, keepalive).

## 2. Cấu trúc monorepo (pnpm)
| Gói | Vai trò | Phụ thuộc chính |
|---|---|---|
| `apps/api` | NestJS 10+, Prisma, Postgres; module `auth`, `lessons`, `me`, `xp`, `cms`, `store`, `cli` | `@ielts/shared` |
| `apps/web` | Next.js App Router; BFF route handlers; middleware cổng đăng nhập | `@ielts/shared` |
| `apps/mobile` | Expo (expo-router, expo-auth-session, expo-secure-store), React Native | `@ielts/shared` |
| `packages/shared` | zod schema, chấm bài, độ khó, XP, gộp khách, tiến độ, âm thanh, client API, token thiết kế | zod |
| `content/lessons` | 40 file bài JSON (dữ liệu gốc) | |
| `content/legacy-html` | 14 bài HTML cũ (nguồn tham chiếu) | |
Quy tắc: apps phụ thuộc `shared`; web/mobile không import `apps/api`; `shared` không phụ thuộc app nào.

## 3. Thành phần API
| Module | Trách nhiệm |
|---|---|
| `auth` | xác minh Google, đăng nhập mật khẩu quản trị, phát và xoay vòng JWT, refresh token băm, throttle, khóa tài khoản |
| `lessons` | đọc nội dung đã xuất bản (cache ngắn), roadmap, công cụ kiểm nội dung, cập nhật từ file |
| `me` | tiến độ, lần làm, thống kê, kiểm lại "đạt" (`verify-pass`) |
| `xp` | cấu hình XP, điểm cuối công khai |
| `cms` | bài và phiên bản, vai trò, quyền, nhật ký, người dùng; `PermissionGuard` |
| `store` | giao diện `Store` với hai cài đặt: `PrismaStore` (thật) và `MemoryStore` (test) |
| `cli` | `admin:hash`, `content seed|update|export|migrate-difficulty` |
Nguyên tắc: validate mọi đầu vào bằng zod ở biên; truy cập DB qua store (dễ thay trong test); logic nghiệp vụ thuần ở `packages/shared` để web, mobile và server dùng chung một luật chấm và XP.

## 4. Luồng chính
### 4.1 Đăng nhập web
Trình duyệt -> Google (nhận ID token) -> BFF `/api/auth/*` -> API `/auth/google` -> trả token -> BFF đặt cookie httpOnly `path=/api` + cookie `ielts_s` `path=/`. Middleware chỉ đọc `ielts_s`; mọi lệnh gọi dữ liệu mang token thật. Phiên cũ thiếu cookie đánh dấu được khôi phục qua `/api/session`. `SessionGuard` kiểm phiên một lần khi tải trang, 401 thì về `/welcome`.

### 4.2 Làm bài và trao XP
Client chấm tức thì bằng `shared` (trải nghiệm không chờ mạng) -> gửi `POST /me/attempts` (idempotent) -> server kiểm lại đạt từ đáp án (`verify-pass`) -> trong một giao dịch: ghi `attempts`, cập nhật `level_progress` (cổng XP một lần), `progress` -> trả `xpAwarded`, `totalXp`. Lỗi mạng: hàng đợi cục bộ tự gửi lại.

### 4.3 Xuất bản nội dung
Biên tập lưu nháp (`lesson_versions`, `row_version`) -> gửi duyệt -> Duyệt bài xuất bản: bản mới thành `published`, bản cũ `superseded`, `lessons.published_number` trỏ bản mới, xóa cache, ghi `audit_logs`. `GET /roadmap` và `GET /lessons/:slug` chỉ đọc bản đã xuất bản.

### 4.4 Cổng đăng nhập (FEAT-015)
Chưa đăng nhập chỉ mở `/welcome`, `/privacy` (và `/admin/login` cho `/admin/*`). Cổng là UX; bảo mật nằm ở API.

## 5. Quyết định kiến trúc đã chốt
| ADR | Quyết định | Hệ quả chính |
|---|---|---|
| 0001 | Next.js + Expo + NestJS + PostgreSQL, Google OIDC rồi JWT riêng, pnpm monorepo; web Vercel, API Fly.io | Một ngôn ngữ (TypeScript) toàn hệ thống; chia sẻ `shared` |
| 0002 | Mobile dùng Expo với Metro, điều hướng expo-router | Cấu hình Metro cho monorepo |
| 0003 | Nội dung bài trong PostgreSQL, soạn qua `/admin` có RBAC | Nội dung không qua PR; cần sao lưu DB, `export` JSON dự phòng |
Thay đổi so với ADR 0001: API chạy được trên **Render** (gói free) thay vì chỉ Fly.io; Fly.io giữ làm phương án trả phí. Chưa có ADR riêng cho thay đổi này **[Giả định]**; nên ghi bằng skill `write-adr` nếu grace muốn chính thức.

## 6. Nguyên tắc thiết kế và kiểm soát
- Hợp đồng trước, code sau (`api-contract.yaml`); không sửa hợp đồng đã chốt khi thực thi.
- Tương thích ngược: trường mới tùy chọn; client cũ không có `difficulty` vẫn được ghi nhận, không XP.
- Thuần hàm trong `shared` để test dễ; I/O ở biên.
- Không trạng thái trên server ngoài DB (mở rộng ngang được), trừ cache bài vài chục giây.
- Bảo mật theo lớp: kiểm token và quyền ở API, không dựa vào ẩn giao diện.

## 7. Triển khai
Xem [release-ops.md](release-ops.md). Docker cho API (`apps/api/Dockerfile`, `docker-start.sh` chạy migrate rồi start). CI GitHub Actions: `ci.yml`, `deploy-web.yml`, `deploy-api.yml`, `keepalive.yml`.

## 8. Hạn chế kiến trúc đã biết
Cache bài trong bộ nhớ từng instance (lệch vài chục giây khi nhiều instance); API gói free ngủ khi rảnh; chưa có hàng đợi tác vụ nền, giám sát lỗi, CDN riêng cho âm thanh; mobile chưa kiểm trên thiết bị.
