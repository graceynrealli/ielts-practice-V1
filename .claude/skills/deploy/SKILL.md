---
name: deploy
description: Triển khai app - preview cho PR, production khi merge vào main (web Vercel, API Fly.io) qua GitHub Actions. Dùng khi grace nói deploy, ra bản, xem preview.
---
## Quy tắc
- **Preview:** mở PR, workflow `deploy-web.yml` tự đăng bản preview Vercel. API chưa có preview riêng.
- **Production:** chỉ khi merge vào `main`; `deploy-web.yml` (Vercel) và `deploy-api.yml` (Fly.io, sau test, môi trường `production`). Không deploy production bằng tay; hook `guard-deploy.sh` chặn `vercel --prod`, `fly deploy`.
- API chạy đúng **một** máy Fly (`--ha=false`, 512MB, Singapore) để nằm trong 5 USD/tháng của gói Free; database là Neon, không dùng Fly Managed Postgres. Chi tiết: `docs/deploy.md` Phần 2.
- Không ghi secret vào repo. Đặt qua secrets của GitHub/Vercel/Fly.

## Việc Claude làm
1. Chạy skill pre-pr-check, đẩy nhánh, mở PR, báo link preview khi có.
2. Sau khi grace merge, theo dõi Actions và báo kết quả thật (không nói "xong" khi job chưa xanh).
3. Migration DB chạy trước khi bản API mới nhận traffic (expand/contract). Có rollback: `flyctl releases` rồi `flyctl deploy --image <image cũ>` do grace duyệt.

## grace cần tự cấu hình (một lần)
GitHub repo > Settings > Secrets and variables > Actions:
- `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` (tạo project Vercel trỏ vào `apps/web`)
- `FLY_API_TOKEN` (tạo bằng `flyctl tokens create deploy`), cần `apps/api/fly.toml` và `Dockerfile`
- GitHub Environment `production`: bật Required reviewers nếu muốn duyệt tay trước khi lên prod

Biến chạy của app (không để trong repo): `DATABASE_URL`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` đặt bằng `flyctl secrets set` (API) và Vercel env (web).
Workflow tự bỏ qua khi chưa có `apps/*` hoặc chưa có token, nên an toàn khi chưa cấu hình.
