---
name: branch-naming
description: Quy tắc đặt tên nhánh git (loại/mã-task-nội-dung-task). Dùng mỗi khi tạo nhánh mới.
---
Áp dụng cho nhánh **mới**. Không đổi tên nhánh đang có.

## Dạng
`<loại>/<mã-task>-<nội-dung-task>`
- `<loại>`: `feature`, `fix`, `refactor`, `docs`, `chore`.
- `<mã-task>`: mã việc trong `docs/planning/` (ví dụ `feat-011`) hoặc mã issue. Chưa có mã thì hỏi grace.
- `<nội-dung-task>`: tiếng Anh hoặc tiếng Việt không dấu, viết thường, các từ nối bằng `-`.
- Ví dụ: `feature/feat-011-google-login`, `fix/feat-012-progress-not-saved`, `docs/feat-013-update-architecture`.

## Không đặt
- Tên nằm "dưới" nhánh đã có: có `main` thì không tạo `main/x`; có `feature/a` thì không tạo `feature/a/b`.
- Tên bắt đầu bằng `main` hoặc `uat`.
- Chữ hoa, dấu cách, chữ có dấu.
- Kiểm trước: `git branch -a` và `git ls-remote --heads origin`.

## Tách nhánh
Từ bản mới nhất của origin/main:
```
git fetch origin
git switch -c <tên> --no-track origin/main
```

## Phiên đám mây của Claude
Hệ thống có thể bắt nhánh phải bắt đầu bằng `claude/` (CLAUDE.md: nhánh `claude/...`). Khi đó đặt `claude/<loại>/<mã-task>-<nội-dung-task>`. Nếu hệ thống đã gán sẵn tên nhánh cho phiên thì dùng tên đó.

Commit theo skill `commit`.
