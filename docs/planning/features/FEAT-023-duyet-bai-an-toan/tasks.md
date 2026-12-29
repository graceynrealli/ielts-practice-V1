# FEAT-023: việc

Làm theo thứ tự; mỗi việc viết test trước.

## T1. Gắn rowVersion và khoá bản đã đăng (W-01, W-02; audit T-02, T-03)
- Nơi: `packages/shared`, `apps/api`, `apps/web`. Một PR vì đổi phá vỡ.
- Nhánh: `fix/feat-023-t1-publish-row-version`
- API: controller đọc `rowVersion`; `submit`, `publish` từ chối khi lệch; `publishVersion` và `updateVersion` kiểm `rowVersion` và trạng thái ngay trong câu lệnh ghi; hai store (Prisma, bộ nhớ) như nhau.
- Web: gửi `rowVersion`; nếu vừa tự lưu trước đó thì dùng `rowVersion` trả về từ lần lưu.
- Lời gọi `publishVersion` ở seed và lệnh nội dung cập nhật theo.
- Đạt: AC1, AC2, AC3, AC8, AC9 (409). Test e2e API; test tích hợp Postgres cho AC3.

## T2. Bắt buộc gửi duyệt (R3)
- Nơi: `apps/api`, `apps/web`. Sau T1.
- Nhánh: `fix/feat-023-t2-require-review`
- Đạt: AC4, AC7, nút Xuất bản theo bảng ở spec mục 4. Sửa các test đang xuất bản thẳng từ `draft`.

## T3. Chặn tự duyệt (R4)
- Nơi: `apps/api` (migration), `apps/web`. Sau T2, và sau khi Q1, Q2 được chốt.
- Nhánh: `fix/feat-023-t3-no-self-review`
- Migration thêm `editor_ids text[] not null default '{}'`, điền từ `author_id`. Tạo bài và lưu bản nháp thêm người gọi trong cùng câu ghi.
- Kiểm vai trò Quản trị theo khoá `admin`, không theo danh sách quyền.
- Đạt: AC5, AC6, AC9 (403).

## Trước mỗi PR
`pre-pr-check`, agent `reviewer`. T3: thử migration trên database thử, không chạy vào production bằng tay.
