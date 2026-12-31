# Chạy API local
1. Cần Node 22, pnpm, PostgreSQL (vd `docker run -e POSTGRES_PASSWORD=ielts -p 5432:5432 postgres:16`).
2. `cp .env.example .env`, điền `DATABASE_URL`, `GOOGLE_CLIENT_ID` (xem `docs/setup-google-oauth.md`), `JWT_SECRET`.
3. `pnpm install` (tự chạy `prisma generate`), `pnpm --filter @ielts/shared build`.
4. `pnpm --filter @ielts/api db:migrate` rồi `pnpm --filter @ielts/api build && pnpm --filter @ielts/api start`.
5. Test: `pnpm test`. Bộ test `prisma-store.integration.test.ts` chỉ chạy khi `DATABASE_URL` trỏ tới Postgres đã migrate.

## Đăng nhập thử (mock) khi chưa có Google Client ID
Đặt `AUTH_MOCK=true` và `NODE_ENV=development` (không cần `GOOGLE_CLIENT_ID`). API mở `POST /auth/mock`: đăng nhập user demo kèm tiến độ mẫu; web tự gọi khi mở màn Lộ trình. Không bao giờ bật ở production: API từ chối khởi động nếu `NODE_ENV` không phải `development` hoặc `test`. Khi có Client ID, tắt mock và dùng `/auth/google`.

## Chạy web
`NEXT_PUBLIC_API_URL=http://localhost:3001 pnpm --filter @ielts/web dev` rồi mở http://localhost:3000.

## Trang quản trị bài học (/admin)
Đặt `ADMIN_EMAILS` (email Google của bạn; khi dùng đăng nhập thử là `demo@example.com`) trong môi trường của API rồi đăng nhập: tài khoản đó tự có vai trò Quản trị. Lần khởi động đầu với database trống, API tự nhập 14 bài từ `content/lessons`. Từ trang `/admin` gán vai trò cho người khác ở mục "Người dùng và quyền". Trên Fly.io đặt `ADMIN_EMAILS` bằng `fly secrets set ADMIN_EMAILS=... -a ielts-practice-v1`.
