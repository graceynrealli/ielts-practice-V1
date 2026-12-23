---
name: audit-game
description: Dùng khi cần audit hoặc audit lại đặc tả của một game (Lật thẻ, Ghép chữ, Tìm từ, Bắn chữ hoặc game mới) - rà thiếu sót, luật chưa rõ, lệch giữa spec và code, việc cần PO quyết.
argument-hint: "[memory|ghepchu|wordsearch|banchu|tên game mới]"
---

# Audit một game

Game cần audit: `$ARGUMENTS`. Trống hoặc không khớp: dò lại danh sách game rồi hỏi người dùng chọn. Mỗi lần chỉ **một** game.

Chỉ khảo sát và viết báo cáo trong `docs/audit/games/`. Không sửa code, dữ liệu, spec; không gọi API ghi; không commit, push, merge. Đề xuất không phải yêu cầu đã duyệt; việc cần quyết ghi cho PO (grace), không tự chọn.

## Bước
1. **Nền:** ghi commit của `HEAD`, so với `origin/main` (`git diff --stat HEAD origin/main`). Khác nhau thì nói rõ audit bản nào.
2. **Việc dở:** `git worktree list`, `git branch -a`, rồi `git -C <đường dẫn> status --short`. Đọc spec chưa merge của game này (thường chứa quyết định PO mới hơn main). Chỉ đọc bằng `git -C` và đường dẫn tuyệt đối, không `cd` vào worktree khác. Việc dở không tính là đã phát hành.
3. **Ánh xạ:** tìm theo khoá game trong `packages/shared/src/games`, `apps/{api,web,mobile}`, `apps/api/prisma`, `content/`, `docs/planning`, `docs/adr`. Game gốc ngoài thị trường làm căn cứ (CLAUDE.md, mục Game).
4. **Kiểm chứng:** đọc code, chạy `pnpm --filter <gói> test`; ghi số test bị bỏ qua. Nghi vấn về luật (xác suất, biên, vượt trần) thì đo bằng file test tạm, xoá ngay sau khi chạy và kiểm lại `git status`.
5. **Viết** báo cáo game theo [template.md](template.md).
6. **Cập nhật bộ chung** (bảng dưới).
7. **Kiểm:** đủ 14 mục `## A.` đến `## N.`; mọi mã GAP/PD được nhắc đều tồn tại; số đếm ở README khớp `04`, `05`.
8. **Báo cáo** trong chat: phát hiện mới, đã hết, còn mở theo mức; việc PO cần chốt; file đã đổi; phần chưa kiểm chứng.

## File
| Game | Khoá | Báo cáo |
|---|---|---|
| Lật thẻ | `memory` | `02-audit-lat-the.md` |
| Ghép chữ | `ghepchu` | `02-audit-ghep-chu.md` |
| Tìm từ | `wordsearch` | `02-audit-tim-tu.md` |
| Bắn chữ | `banchu` | `02-audit-ban-chu.md` |
| Game mới | theo code | `02-audit-<ten-game>.md`, thêm dòng vào bảng này |

| File chung | Cập nhật |
|---|---|
| `01-inventory.md` | dòng của game, việc dở, ngày và commit nền |
| `03-cross-game.md` | cột của game, điểm không nhất quán mới |
| `04-gap-analysis.md` | phát hiện mới, trạng thái phát hiện cũ |
| `05-po-decisions.md` | quyết định mới; cái PO đã chốt thì ghi phương án và nguồn |
| `06-roadmap.md` | hạng mục cho phát hiện mới; việc đã có `tasks.md` thì chỉ trỏ tới |
| `README.md` | trạng thái, số đếm, ngày |

## Mã phát hiện
- Mã `GAP-xx`, `PD-xx` không đổi, không dùng lại. Mới thì lấy số kế tiếp.
- Đã sửa: giữ mục, thêm `**ĐÃ XỬ LÝ** (ngày, commit, bằng chứng)` và bớt khỏi số còn mở.
- Phát hiện chung nhiều game: chỉ đóng khi đã kiểm **mọi** game nó liệt kê. Mới sửa ở game đang audit thì bỏ game đó khỏi dòng, giữ mã mở.
- Trước khi mở mã mới, tìm trong `04` xem đã có chưa; có thì thêm game vào dòng đó.

## Kết luận
`AUDIT COMPLETED` (không còn phát hiện mở), `AUDIT COMPLETED WITH FINDINGS`, hoặc `AUDIT BLOCKED` (nêu vật cản; vẫn làm phần không phụ thuộc). Kèm `REMEDIATION NOT STARTED` nếu chưa sửa gì. Kết luận là của game vừa audit, không phải cả bộ.
