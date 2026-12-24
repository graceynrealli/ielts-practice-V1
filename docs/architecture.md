# Kiến trúc (kế hoạch, chưa có code)

```
apps/web      Next.js         -> gọi API
apps/mobile   Expo RN         -> gọi API
apps/api      NestJS + Postgres  (auth Google, tiến độ, nội dung)
packages/shared  kiểu TS, zod, client API sinh từ OpenAPI
content/lessons  bài học JSON; content/legacy-html: 14 bài HTML cũ
```
Hướng phụ thuộc: apps -> packages/shared. web/mobile không import apps/api.

## Mô hình dữ liệu ban đầu
- `users` (id, google_sub, email, name, created_at)
- `tracks` (ielts | cefr | grammar), `levels` (A1..., 6 trình độ ngữ pháp), `lessons` (slug, level_id, order, content JSON, version)
- `progress` (user_id, lesson_id, status, score, updated_at), `attempts` (user_id, lesson_id, answers JSON, score, created_at)

## API (khung)
`POST /auth/google` (đổi ID token lấy JWT), `POST /auth/refresh`, `GET /roadmap?track=`, `GET /lessons/:slug`, `GET /me/progress`, `PUT /me/progress/:lessonId`, `POST /me/attempts`.

## Lộ trình triển khai (sau khi duyệt stack)
1. Khung monorepo, CI, schema content, chuyển 2 bài mẫu từ HTML sang JSON.
2. API: auth Google, roadmap, lesson, progress. Có test.
3. Web: Lộ trình 3 tab, trang bài học, luyện tập, đăng nhập.
4. Mobile (Expo): dùng lại shared, màn tương ứng.
5. Chuyển các bài còn lại, thêm tab IELTS và CEFR.

## Cách làm việc với agent
frontend / backend / content / reviewer trong `.claude/agents`. Quy trình: brainstorming -> writing-plans -> TDD -> pre-pr-check. Hooks chặn force-push, push thẳng main, ghi file bí mật, và kiểm tra lesson JSON.

## Cổng đăng nhập web (FEAT-015)
Chưa đăng nhập chỉ mở được `/welcome` và `/privacy`; mọi trang khác chuyển về `/welcome`. Token vẫn nằm trong cookie httpOnly `path=/api`, nên Next middleware không đọc được. Thêm cookie đánh dấu `ielts_s` (httpOnly, `path=/`, không chứa bí mật) do BFF đặt/xóa cùng cookie token; middleware chỉ kiểm cookie này. Cổng là UX, không phải bảo mật: API vẫn kiểm token ở mọi lệnh gọi dữ liệu. `SessionGuard` ở client kiểm phiên một lần mỗi lần tải trang và chuyển về `/welcome` khi API trả 401. Phiên cũ chưa có cookie đánh dấu được khôi phục ở `/welcome` (gọi `/api/session`).

## Đấu Ghép chữ online (FEAT-024, ADR 0006)
- Luật là hàm thuần trong `packages/shared/src/games/ghepchu/duel/`: `applyDuel(room, action, now)` đổi trạng thái, `viewFor(room, seat, now)` lọc dữ liệu cho từng người. Web và app dùng chung `createDuelSession` để kết nối.
- HTTP `/games/duel/*` (tạo và vào phòng, vé, báo cáo). Socket.IO namespace `/duel`: client gửi hành động, server gửi `duel:state` (toàn bộ trạng thái đã lọc, có số phiên bản).
- Server giữ toàn quyền: chọn từ, chấm, tính giờ, cộng XP. Đáp án không rời server khi từ còn mở.
- Trạng thái phòng nằm trong PostgreSQL (`duel_rooms.state`), khóa hàng khi đổi. Vé, giới hạn tần suất, kết nối và đồng hồ nằm trong bộ nhớ, nên chỉ chạy một instance API; khởi động lại thì dựng lại đồng hồ từ database.

