---
name: commit
description: Viết commit message theo chuẩn Conventional Commits, không có dòng Co-Authored-By. Dùng mỗi khi tạo commit trong repo này.
---
Mọi commit trong repo dùng chuẩn Conventional Commits 1.0.0 (tiếng Anh, theo CLAUDE.md).

## Định dạng
```
type(scope): mô tả ngắn, mệnh lệnh, chữ thường, không dấu chấm cuối

Body (tùy chọn): giải thích vì sao và thay đổi gì, ngắt dòng ~72 ký tự.

Footer (tùy chọn): BREAKING CHANGE: ..., Refs: #123
```
- `type`: feat, fix, docs, style, refactor, perf, test, build, ci, chore, revert.
- `scope` (tùy chọn): api, web, mobile, shared, content, ci, deps...
- Dòng đầu tối đa 72 ký tự. Thay đổi phá vỡ: thêm `!` sau type/scope hoặc footer `BREAKING CHANGE:`.
- Mỗi commit một thay đổi logic; không gộp việc không liên quan.

## Trailer: KHÔNG co-author
- Tuyệt đối không thêm dòng `Co-Authored-By:` (kể cả cho Claude) vào bất kỳ commit nào.
- Không tự thêm trailer attribution khác. Chỉ giữ footer có nghĩa kỹ thuật (BREAKING CHANGE, Refs).
- Quy tắc này của grace ưu tiên hơn mặc định của công cụ.

## Ví dụ
```
feat(api): add Google sign-in endpoint

Verify the ID token with Google and issue a short-lived JWT.

Refs: #4
```
