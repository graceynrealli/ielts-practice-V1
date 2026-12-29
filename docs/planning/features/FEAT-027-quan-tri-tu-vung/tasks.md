# FEAT-027: việc

Làm theo thứ tự, mỗi việc một nhánh một PR, viết test trước. Bắt đầu từ `main` **sau khi FEAT-023 đã merge**, vì hai bên cùng sửa `packages/shared/src/admin.ts` và `apps/api/src/cms`.

## T1. Quyền và API đọc (agent `backend`)
- Nơi: `packages/shared`, `apps/api`; nhãn quyền ở `apps/web/components/admin/people.tsx` (thiếu thì web không qua typecheck).
- Nhánh: `feat/feat-027-t1-vocab-read-api`
- Ba quyền `vocab.read|edit|publish`, vai trò mặc định theo spec mục 3; schema zod theo hợp đồng.
- Module từ vựng: store Prisma và store bộ nhớ, `GET /admin/vocab`, `GET /admin/vocab/{id}`.
- Đạt: AC1 (phần đọc), AC2.

## T2. API ghi (agent `backend`)
- Nơi: `apps/api`, `packages/shared`. Sau T1.
- Nhánh: `feat/feat-027-t2-vocab-write-api`
- `POST`, `PUT`, `submit`, `publish`, `hide`, `bulk`; nhật ký mỗi thao tác.
- Kiểm `rowVersion` và trạng thái ngay trong câu lệnh ghi, không đọc rồi mới ghi.
- Đạt: AC1 (phần ghi), AC3, AC4, AC5, AC6, AC7, AC8, AC9, AC10. Test e2e; test tích hợp Postgres cho ghi song song (AC8) và ván đang dở sau khi ẩn (AC5).

## T3. Lệnh nạp không tự xuất bản (agent `backend`)
- Nơi: `apps/api/src/cli/vocab.ts`, `apps/api/docker-start.sh` (chú thích). Sau T2, để đã có API duyệt cho từ vào `draft`.
- Nhánh: `feat/feat-027-t3-seed-as-draft`
- `--publish` chỉ xuất bản khi bảng đang trống; bảng đã có từ thì từ mới là `draft`.
- Đạt: AC11.

## T4. Danh sách và thao tác nhiều từ (agent `frontend`)
- Nơi: `apps/web`: `/admin/vocab`, mục "Từ vựng" ở `admin-shell.tsx`, `lib/admin-api.ts`, nhãn hành động ở `audit-log.tsx`. Sau T2.
- Nhánh: `feat/feat-027-t4-vocab-list`
- Bảng, tìm, lọc, phân trang, dòng tổng theo cấp, chọn nhiều từ; bản vẽ V1, V2, V5.
- Đạt: AC2, AC9 trên giao diện; các trạng thái ở spec mục 5.

## T5. Thêm và sửa từ (agent `frontend`)
- Nơi: `apps/web`: `/admin/vocab/new`, `/admin/vocab/[id]`. Sau T4.
- Nhánh: `feat/feat-027-t5-vocab-form`
- Form theo quyền và trạng thái; `word` chỉ đọc khi sửa; lỗi theo trường; trùng từ; 409 giữ nội dung đang nhập; bản vẽ V3, V4.
- Đạt: AC3, AC4, AC6, AC7, AC8 trên giao diện.

## Trước mỗi PR
`pre-pr-check`, agent `reviewer`.

## Sau khi lên production
- Vào "Người dùng và quyền", tick quyền `vocab.*` cho vai trò Biên tập và Duyệt bài đã có.
- Rà dần các từ đang đăng bằng bộ lọc "Chưa rà".

## Đợt sau
Xuất JSON (ADR 0004), nhập hàng loạt.
