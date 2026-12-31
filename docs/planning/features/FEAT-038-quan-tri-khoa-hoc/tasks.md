# FEAT-038: danh sách việc

**Spec:** `./spec.md`. **Hợp đồng:** `./api-contract.yaml`. Thiết kế: https://claude.ai/artifact/YXqRJKDCDtHbsjGrDUtd9o

## Ràng buộc chung
- Mỗi việc một nhánh từ `main`, một PR, test viết trước, chạy `pre-pr-check`. Commit, PR không nhắc Claude/Anthropic.
- Kiểm trước PR: `pnpm -r typecheck && pnpm -r lint && pnpm -r test`.
- Không thêm thư viện. TypeScript strict, không `any`. Chữ trên màn hình tiếng Việt.
- Không đổi hình dạng API người học. Không sửa `api-contract.yaml` khi đang thực thi.
- CSS admin chỉ trong `apps/web/components/admin/`, tách khỏi giao diện người học.

## Điểm cần chú ý khi review
1. Migration làm mất hoặc đổi thứ tự bài ở một tab người học (T5, test so sánh trước/sau).
2. App mobile cũ gặp `level` thiếu hoặc từ có dấu cách (T6, T13).
3. Publish hoặc đổi vị trí mà API chưa nạp lại: `publishedRevision` phải tính cả vị trí, và không thêm truy vấn định kỳ lúc không ai dùng (hạn mức Neon) (T6).
4. Đổi vị trí bài đang xuất bản bằng tài khoản chỉ có quyền soạn (T6).
5. Rời trình soạn giữa các route khi chưa lưu (T9).

## Đợt 1: khung và các màn đã có (giao được ngay; T3, T4 sửa cả API)

| Việc | Nội dung | Nơi | Nhánh | AC |
|---|---|---|---|---|
| T1 | Khung mới: menu 3 nhóm, tiêu đề + mô tả + route, bảng, tab, badge, thanh lưu; bộ tìm, lọc, phân trang dùng chung, áp cho Bài học và Khoá từ vựng | `apps/web/components/admin/{admin-shell.tsx,admin.css,page-header.tsx}` | `feat/feat-038-t1-admin-shell` | AC1, AC23 |
| T2 | XP tách 2 route, tóm tắt thay đổi; game XP dạng bảng; kiểu thẻ có nút "Áp dụng" | `apps/web/app/admin/xp/{lessons,games}`, `components/admin/{xp-config,game-xp-config,game-config}.tsx` | `feat/feat-038-t2-xp-games` | AC2, AC3, AC4 |
| T3 | Tách Người dùng và Vai trò; ma trận xoay; lưu một lần; API `users` có tìm, lọc, phân trang | `apps/api/src/cms`, `app/admin/{people,roles}`, `components/admin/{people,roles}.tsx` | `feat/feat-038-t3-people-roles` | AC5, AC6, AC23 |
| T4 | Nhật ký: `actorName`, phân trang, lọc `action`, `q`, `from`, `to`; bảng mới; tên cho mọi mã hành động | `apps/api/src/cms`, `components/admin/audit-log.tsx` | `feat/feat-038-t4-audit` | AC7 |

Từ T8 trở đi, mọi danh sách mới phải đạt R13 và AC23.

## Đợt 2: khoá, nhóm, trình độ

| Việc | Nội dung | Nơi | Nhánh | AC | Cần trước |
|---|---|---|---|---|---|
| T5 | ADR 0007. Migration `0015_programs`: `programs`, `program_groups`, `program_units`, `level_scales`, `levels`; chuyển dữ liệu theo spec mục 6; `program_groups.deck_id` và `course_decks.level` cho phép null (R12). Viết test chụp `/roadmap` 3 tab và `/course/decks` **trước** migration rồi so sau | `apps/api/prisma`, `docs/adr` | `feat/feat-038-t5-schema` | AC11 | |
| T6 | Store + service đọc vị trí: `/roadmap`, `/lessons/:slug`, `publishedRevision`; `lessonSchema.level/tracks/order` thành tuỳ chọn; export ghi lại từ vị trí | `apps/api/src/{lessons,cms,course}`, `packages/shared/src/{lesson,lesson-transfer,content-rules}.ts` | `feat/feat-038-t6-placements` | AC11, AC14 | T5 |
| T7 | API `programs`, `groups`, `order`, `placements`, `level-scales`; quyền `program.manage` | `apps/api/src/programs`, `packages/shared/src/{admin,program}.ts` | `feat/feat-038-t7-programs-api` | AC8, AC9, AC10 | T6 |
| T8 | Web: danh sách khoá, cài đặt, cấu trúc nhóm, thang trình độ | `apps/web/app/admin/{courses,config/levels}` | `feat/feat-038-t8-programs-web` | AC8, AC9, AC10 | T1, T7 |

## Đợt 3: nội dung

| Việc | Nội dung | Nơi | Nhánh | AC | Cần trước |
|---|---|---|---|---|---|
| T9 | Trình soạn 4 route, giữ bản nháp qua các bước bằng provider ở layout; lỗi viết bằng lời; danh sách vị trí; chuyển hướng địa chỉ cũ | `app/admin/courses/[courseId]/units/[unitId]`, `components/admin/{lesson-editor,section-editor,exercise-editor}.tsx` | `feat/feat-038-t9-editor` | AC2, AC13, AC14, AC15 | T8 |
| T10 | Trang nội dung khoá: nhóm, lọc, đổi thứ tự (API `units`, `order`) | `app/admin/courses/[courseId]` | `feat/feat-038-t10-content-list` | AC12 | T8 |
| T11 | Bài thẻ: cột `review_status` (migration), `submit`, tự tạo bộ cho nhóm (R12); đưa trình sửa FEAT-037 vào khung mới | `apps/api/src/course`, `components/admin/{course-editor,course-preview}.tsx` | `feat/feat-038-t11-card-units` | AC17 | T10 |
| T12 | Một màn nhập cho bài học và bộ thẻ, có chọn khoá, nhóm | `app/admin/courses/[courseId]/import`, `components/admin/{lesson-import,course-import}.tsx`, `apps/api/src/{cms,course}` | `feat/feat-038-t12-import` | AC16 | T10 |

## Đợt 4: kho từ

| Việc | Nội dung | Nơi | Nhánh | AC | Cần trước |
|---|---|---|---|---|---|
| T13 | Migration: `vocab_items` thêm `ipa`, `spellable` (tính cho từ cũ), `pos/level/topic_key` cho phép null khi nháp; `vocab_item_programs`. Game lọc theo R10. Thử thẻ 16 ký tự trên 360px và kiểm client cũ nhận từ có dấu cách; nếu không đạt thì dừng, báo | `apps/api/src/{games,vocab,cli}`, `packages/shared/src/{vocab,vocab-admin}.ts` | `feat/feat-038-t13-vocab-words` | AC18, AC20 | T5 |
| T14 | Bảng `topics` + API; màn `/admin/config/topics` | `apps/api/src/vocab`, `app/admin/config/topics` | `feat/feat-038-t14-topics` | AC22 | T13 |
| T15 | Web kho từ: danh sách, form, cột "chơi được trong" | `components/admin/{vocab-list,vocab-form}.tsx` | `feat/feat-038-t15-vocab-web` | AC18, AC19 | T13, T14 |
| T16 | Nhập CSV: API + màn 3 bước, bộ đọc CSV tự viết có test (dấu phẩy, ngoặc kép, BOM) | `apps/api/src/vocab`, `apps/web/lib/vocab-csv.ts`, `app/admin/vocab/import` | `feat/feat-038-t16-vocab-import` | AC21 | T15 |

## Test chính theo việc
- T5: migration trên DB có đủ bài seed và một bộ thẻ: số vị trí = tổng số `tracks` + số bài thẻ; phản hồi người học không đổi.
- T6: bài chỉ thuộc khoá mới không lọt vào `/roadmap`; đổi vị trí làm `publishedRevision` đổi.
- T7: xoá nhóm, mức, khoá đang dùng trả 409; vai trò chỉ soạn không đổi được vị trí bài đang xuất bản (403).
- T9: sửa ở bước 2, sang bước 3, quay lại: nội dung còn; lưu một lần gửi đủ.
- T13: kho chỉ có cụm từ thì Ghép chữ báo "chưa đủ từ", không lỗi 500.
- T16: file có dòng trùng, dòng thiếu nghĩa, từ đã có: đúng `action` từng dòng.

## Phát hành
Đợt 1 độc lập. T5–T6 lên cùng nhau và thử trên bản sao dữ liệu thật trước; cột cũ của `lessons` chỉ bỏ ở đợt phát hành sau.
