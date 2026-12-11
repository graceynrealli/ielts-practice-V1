---
name: pre-pr-check
description: Danh sách kiểm tra bắt buộc trước khi mở PR - typecheck, lint, test, quét bí mật, review.
---
Dùng cùng superpowers:verification-before-completion.
1. Chạy `pnpm -r typecheck`, `pnpm -r lint`, `pnpm -r test` (khi đã có code). Chỉ chạy lại phần bị lỗi sau khi sửa.
2. `git diff --stat`: không có .env, khóa, token, dữ liệu cá nhân.
3. Gọi agent reviewer trên diff. Xử lý mọi mục "Chặn".
4. Mô tả PR: mục đích, cách kiểm tra, phần chưa làm. Báo kết quả test trung thực.
