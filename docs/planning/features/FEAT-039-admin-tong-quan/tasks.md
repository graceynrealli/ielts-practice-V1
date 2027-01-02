# FEAT-039: danh sách việc

**Spec:** `./spec.md`. **Hợp đồng:** `./api-contract.yaml`. Phác giao diện: `./mockup.html`.

## Ràng buộc chung
- Mỗi việc một nhánh từ `main`, một PR, test viết trước, chạy `pre-pr-check`. Commit, PR không nhắc Claude/Anthropic.
- Kiểm trước PR: `pnpm -r typecheck && pnpm -r lint && pnpm -r test`.
- Không thêm thư viện, không bảng mới, không migration. TypeScript strict, không `any`. Chữ trên màn hình tiếng Việt.
- CSS admin chỉ trong `apps/web/components/admin/`.

| Việc | Nội dung | Nơi | Nhánh | AC |
|---|---|---|---|---|
| T1 | Quyền `stats.read`; `GET /admin/overview?range=&userId=`; hàm tính (chuỗi dùng lại `computeStreak`, câu sai ghép `answers` với nội dung đang xuất bản); test bộ nhớ + tích hợp Prisma | `packages/shared/src/admin.ts`, `apps/api/src/cms` (hoặc mô-đun `stats`) | `feat/feat-039-t1-overview-api` | AC2-6, AC8, AC9 |
| T2 | Trang `/admin` Tổng quan: bộ chọn khoảng, ba khối, trạng thái trống/lỗi/đang tải; mục đầu menu; chuyển hướng theo quyền | `apps/web/app/admin/page.tsx`, `components/admin/{overview.tsx,admin-shell.tsx,admin.css}` | `feat/feat-039-t2-overview-web` | AC1, AC6, AC7 |

T2 làm sau T1 (cần hợp đồng đã chốt). Mobile: không làm.
