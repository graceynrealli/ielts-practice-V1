# Triển khai

## Hiện trạng (2026-12-13, cập nhật vài điểm 2026-12-22)
- Web trên Vercel (project `ielts-practice-v1`, thư mục gốc `apps/web`, tích hợp Git của Vercel, không cần secret `VERCEL_*`). API trên Render Free qua `render.yaml` (Blueprint, vùng singapore) kèm Postgres Neon. Đăng nhập Google đã được grace xác nhận chạy.
- Fly.io (`apps/api/fly.toml`, `docs/deploy.md` phần 2B) giữ làm phương án trả phí, chưa từng dùng. Quy trình `deploy`: preview qua PR, production khi merge vào `main` (GitHub Actions); hook chặn deploy production bằng tay.
- Hướng dẫn đầy đủ: `docs/deploy.md` (PR #45, #47, #52).

## Điều đặc biệt
- Nhánh mặc định của repo từng là một nhánh `claude/` cũ không có `apps/`, grace đã đổi sang `main`.
- Không đặt `WEB_ORIGIN` hay `AUTH_MOCK` trên Vercel.
- `GOOGLE_CLIENT_ID` trên Render phải chứa client id của web, nếu không đăng nhập trả 401.
- Render Free ngủ sau 15 phút, thức dậy mất khoảng 1 phút; có workflow `keepalive.yml`.
- Khởi động trên Render dùng `apps/api/docker-start.sh` (dùng dockerCommand dạng `sh -c "..."` có dấu nháy từng thất bại, exit 127). Script chạy theo thứ tự: `db:migrate`, đồng bộ bài học (`seed`, `update`), nạp từ vựng game (`vocab.js seed --publish`, từ PR #110), rồi khởi động API. Các bước đồng bộ không chặn API khi lỗi; `CONTENT_SYNC=off` và `VOCAB_SYNC=off` tắt từng bước. Fly không dùng script này (migration chạy bằng `release_command`).
- Biến môi trường admin: `ADMIN_EMAILS`, `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` (xem `san-pham-va-kien-truc.md`).
- Vercel báo "failure" trên project `ielts-practice-v1` đôi khi chỉ là nhiễu tích hợp khi mọi Actions đều xanh.

## Việc chỉ grace làm được
- Đặt biến môi trường và deploy lại trên Render/Vercel, xem log (phiên đám mây bị chặn các host này).
- Tạo OAuth client Google, đổi mật khẩu admin nếu cần.
