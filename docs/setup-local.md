# Chạy API local
1. Cần Node 22, pnpm, PostgreSQL (vd `docker run -e POSTGRES_PASSWORD=ielts -p 5432:5432 postgres:16`).
2. `cp .env.example .env`, điền `DATABASE_URL`, `GOOGLE_CLIENT_ID` (xem `docs/setup-google-oauth.md`), `JWT_SECRET`.
3. `pnpm install` (tự chạy `prisma generate`), `pnpm --filter @ielts/shared build`.
4. `pnpm --filter @ielts/api db:migrate` rồi `pnpm --filter @ielts/api build && pnpm --filter @ielts/api start`.
5. Test: `pnpm test`. Bộ test `prisma-store.integration.test.ts` chỉ chạy khi `DATABASE_URL` trỏ tới Postgres đã migrate.
