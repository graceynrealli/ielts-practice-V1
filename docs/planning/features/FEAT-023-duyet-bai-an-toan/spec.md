# FEAT-023: Duyệt bài an toàn

Trạng thái: **đã chốt ngày 24/12/2026**, đồng ý thêm cột `editor_ids` (Q1). T1, T2 đã code, chờ review. Q2, Q3 còn chờ trước T3.

## 1. Vấn đề
| Mã | Vấn đề | Bằng chứng |
|---|---|---|
| W-01 | `submit`, `publish` không nhận `rowVersion`: nội dung lưu sau khi người duyệt mở bài vẫn được xuất bản | `admin.controller.ts:71-83`, `cms.service.ts:154-183` |
| W-02 | `updateVersion` chỉ lọc theo `rowVersion`: lưu chen giữa lúc xuất bản có thể sửa bản đã đăng (chưa tái hiện) | `prisma-cms-store.ts:77-85` |
| D-10 | Xuất bản được bản chưa gửi duyệt; người viết tự duyệt được bài mình | `cms.service.ts:163-183` |

## 2. Quy tắc
- R1: Gửi duyệt và xuất bản phải kèm `rowVersion` của bản đang xem. Lệch thì 409 kèm bản mới nhất, không đổi gì.
- R2: Không thao tác lưu nào đổi được bản đã `published` hoặc `superseded`.
- R3: Chỉ xuất bản được bản `in_review`. Sửa một bản `in_review` đưa nó về `draft` (như hiện nay), phải gửi duyệt lại.
- R4: Người đã viết nội dung của bản đó (tạo bài hoặc lưu bản nháp) không được xuất bản nó, trừ người có vai trò Quản trị. Chỉ bấm gửi duyệt hay mở bản nháp mới thì không tính là viết.
- R5: Quay lại bản cũ (`superseded`) giữ như hiện nay: không cần gửi duyệt, không áp R4, vì nội dung đó đã từng xuất bản. Vẫn áp R1.
- Quản trị được tự duyệt nhưng vẫn phải gửi duyệt trước (R3 áp cho mọi người).

Seed và các lệnh nội dung chạy ở server không đi qua R3, R4.

## 3. Tiêu chí chấp nhận
- AC1: Người duyệt mở bản; người khác lưu thêm; người duyệt bấm Xuất bản thì nhận 409, học viên vẫn thấy bản cũ.
- AC2: Thiếu `rowVersion` khi gửi duyệt hoặc xuất bản thì 400.
- AC3: Lưu với `rowVersion` bất kỳ vào bản đã xuất bản đều bị 409, nội dung không đổi, kể cả khi hai thao tác chạy song song.
- AC4: Xuất bản bản `draft` thì 409 "Cần gửi duyệt trước khi xuất bản".
- AC5: Người có cả `lesson.edit` và `lesson.publish`, không phải Quản trị, xuất bản bản mình đã viết thì 403; người khác có quyền xuất bản thì được.
- AC6: Quản trị tự viết, gửi duyệt, xuất bản được.
- AC7: Vai trò Biên tập và Duyệt bài vẫn làm đúng phần việc của mình từ đầu đến cuối.
- AC8: Quay lại bản cũ vẫn hoạt động.
- AC9: Trang admin hiện đúng lý do khi bị từ chối (409, 403), không mất nội dung đang nhập.

## 4. Trạng thái màn soạn bài
| Trạng thái | Hiển thị |
|---|---|
| Bản `draft`, có quyền xuất bản | Nút Xuất bản tắt, ghi "Cần gửi duyệt trước" |
| 409 khi gửi duyệt hoặc xuất bản | "Bài này vừa được người khác sửa" và cách tải bản mới (như khi lưu) |
| 403 do tự duyệt | "Bạn đã viết bản này, cần người khác duyệt" |

## 5. Bên bị ảnh hưởng
| Nơi | Thay đổi |
|---|---|
| apps/api | `cms` (service, controller, store Prisma và bộ nhớ); 1 migration; cập nhật lời gọi `publishVersion` trong `lessons/` |
| packages/shared | schema thân request của submit, publish; client admin |
| apps/web | `components/admin/lesson-editor.tsx`, `lib/admin-api.ts` |
| apps/mobile | không |
| docs | FEAT-013 spec: câu hỏi Q2 nay theo R4 |

Đổi phá vỡ: web cũ gọi submit, publish không có `rowVersion` sẽ nhận 400. API và web phải lên cùng một lần.

## 6. Ngoài phạm vi
Ghi CMS trong một transaction (W-10), audit chi tiết hơn (W-07), hàng đợi bài chờ duyệt, thông báo cho người duyệt.

## 7. Câu hỏi chờ grace
- Q1: R4 cần thêm cột `editor_ids` vào `lesson_versions` (đổi database). Đồng ý không? Đề xuất: đồng ý. `author_id` hiện có bị ghi đè khi lưu và khi gửi duyệt nên không dùng được.
- Q2: Bản đã có từ trước chưa biết ai viết: `editor_ids` lấy theo `author_id` hiện tại. Chấp nhận sai lệch này không? Đề xuất: chấp nhận, vì chỉ ảnh hưởng bản đang mở.
- Q3: Trước khi giao vai trò cho người thứ hai, có ai đang giữ cả Biên tập lẫn Duyệt bài mà không phải Quản trị không? Người đó sẽ không tự duyệt được nữa.
