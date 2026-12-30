# FEAT-028: việc

Spec đã chốt ngày 29/12/2026. PR #162 (FEAT-023) đã vào main, nên tách nhánh từ `origin/main` mới nhất (cùng sửa `admin.controller.ts`, `cms.service.ts`, `admin-api.ts`, `lesson-editor.tsx`). FEAT-023 T3 (`editor_ids`) chưa có trên main. Viết test trước ở mỗi việc.

| Mã | Nơi làm | Nhánh | Việc | File dự kiến sửa | Phụ thuộc | AC |
|---|---|---|---|---|---|---|
| T1 | packages/shared | `feature/feat-028-t1-shared-import` | Schema request/response theo hợp đồng; hàm thuần: so hai bài, tìm trường lạ, đổi đường dẫn lỗi thành "Cấp 2, câu 1", tìm trùng trong file (dùng `catalogIssues`) | `src/lesson-transfer.ts` (mới), `src/index.ts` | không | 3, 4, 7, 8, 12 |
| T2 | apps/api | `feature/feat-028-t2-api-export` | `GET /admin/lessons/export`, nhật ký | `cms/admin.controller.ts`, `cms/cms.service.ts`, `cms/admin.e2e.test.ts` | T1 | 1, 2, 13 |
| T3 | apps/web | `feature/feat-028-t3-web-export` | Ô chọn, thanh "Đã chọn", hộp chọn bản, nút ở trang soạn bài, tải file; nhãn nhật ký | `components/admin/lesson-list.tsx`, `lesson-editor.tsx`, `audit-log.tsx`, `lib/admin-api.ts`, `lib/lesson-transfer.ts` (mới) | T2 | 1, 2 |
| T4 | apps/api | `feature/feat-028-t4-api-import` | Xem trước và nhập theo R3 đến R6 | như T2 | T1 | 1, 3 đến 7, 9, 10, 12, 13 |
| T5 | apps/web, docs | `feature/feat-028-t5-web-import` | Màn `/admin/lessons/import`, file mẫu, cập nhật `docs/content-schema.md` | `app/admin/lessons/import/page.tsx`, `components/admin/lesson-import.tsx` (mới), `lib/lesson-transfer.ts` | T3, T4 | 6, 8, 9, 11, 12 |

Thứ tự: T1, T2, T3 (xuất dùng được ngay), rồi T4, T5.

## Ghi chú cho người làm
- Dùng lại `CmsService.validate` và `fillDifficulty`. Không viết bộ kiểm tra thứ hai.
- Bài đã có: tạo bản nháp bằng **một** lệnh `insertVersion` mang nội dung mới. Không gọi `createDraft` rồi `saveDraft`, vì đứt giữa chừng sẽ để lại nháp trùng bản cũ và chặn lần nhập sau.
- Người nhập phải được ghi là người viết (`editor_ids` của FEAT-023 T3, nếu đã có).
- Bản nháp nhập vào không đổi dòng `lessons` (slug, level, order chỉ đổi khi xuất bản, như khi lưu nháp).
- Tên file và việc kích hoạt tải nằm ở web; API chỉ trả JSON.

## Rủi ro
- Bài mới tạo bằng hai lệnh (`insertLesson`, `insertVersion`), đứt giữa chừng để lại bài không có phiên bản và không hiện ở danh sách. `createLesson` hiện cũng vậy. T4 cần cho nhập lại được bài đó.
- Hai người cùng nhập một bài cùng lúc có thể tạo hai nháp: database không có ràng buộc "một nháp mỗi bài". `createDraft` hiện cũng vậy. Chấp nhận, ít người soạn.
- Đổi slug ở bản nháp chỉ bị kiểm trùng với slug đang xuất bản của bài khác, không với slug trong nháp của họ. Lúc xuất bản vẫn kiểm lại.

## Trước mỗi PR
`pre-pr-check`, agent `reviewer`.
