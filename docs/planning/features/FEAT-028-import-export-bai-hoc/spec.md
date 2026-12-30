# FEAT-028: Nhập và xuất bài học (JSON) ở trang quản trị

Trạng thái: **đã chốt ngày 29/12/2026**, làm theo cả bài học bằng JSON; Q1 đến Q4 theo đề xuất. Quyết định nền: [ADR 0003](../../../adr/0003-lesson-content-in-database.md). Luồng màn hình: [bản vẽ](https://claude.ai/artifact/1xso3sp7mwpujjj9xCvqcV).

## 1. Mục tiêu
Người soạn tải bài về và nạp bài lên ngay ở `/admin`, không cần dòng lệnh hay chuỗi kết nối database.

Hiện trạng: chỉ có `content seed | update | export` ở `apps/api/src/cli/content.ts`. File đã export không nạp đè được vào database đang có, vì `update` bỏ qua file cùng `version` (`apps/api/src/lessons/content-update.ts`).

## 2. Người dùng và quyền
| Việc | Quyền |
|---|---|
| Xuất bài | `lesson.read_draft` |
| Xem trước và nhập bài | `lesson.edit` |

Không thêm quyền mới, không đổi database.

## 3. Quy tắc
- R1: File một bài là một object theo `lessonSchema`; nhiều bài là một mảng. Cùng định dạng với `content/lessons/*.json`.
- R2: Nhập chỉ tạo **bản nháp**. Gửi duyệt và xuất bản đi theo quy trình hiện có. Người nhập được tính là người viết bản đó (FEAT-023 R4).
- R3: Mỗi bài trong file được xếp đúng một loại, theo thứ tự ưu tiên:

| Loại | Điều kiện | Khi nhập |
|---|---|---|
| Lỗi | Sai schema, sai luật nội dung, trùng slug hoặc thứ tự (với database hay với bài khác trong file), trùng mã trong file | Không nhập |
| Đã lưu trữ | Bài cùng mã đã lưu trữ | Bỏ qua |
| Đang có nháp | Bài cùng mã có bản `draft` hoặc `in_review` | Bỏ qua |
| Giống hệt | Nội dung bằng bản mới nhất (không tính thứ tự khóa) | Bỏ qua |
| Thay đổi | Bài đã có, nội dung khác | Tạo bản nháp mới |
| Bài mới | Chưa có mã này | Tạo bài và bản nháp v1 |

- R4: So sánh theo **nội dung**, không theo số `version`.
- R5: Nhập từng bài một; một bài hỏng không làm hỏng bài khác.
- R6: Nếu bài đã đổi giữa lúc xem trước và lúc nhập thì bài đó không được nhập và báo lý do.
- R7: Xuất "Bản đang xuất bản" bỏ bài chưa từng xuất bản và nói rõ bài nào bị bỏ. Xuất "Bản mới nhất" lấy mọi trạng thái.
- R8: Mỗi bài xuất hoặc nhập ghi một dòng nhật ký.

## 4. Trong và ngoài phạm vi
**Trong:** chọn nhiều bài ở danh sách để tải; nút "Tải JSON" ở trang soạn bài; màn `/admin/lessons/import` (chọn file, xem trước, khác biệt, lỗi, kết quả); file mẫu.

**Ngoài:** Excel/CSV; nhập từng bộ câu hỏi; xuất lịch sử phiên bản; xuất bản thẳng khi nhập; nhập từ vựng (FEAT-027); sửa các lệnh `content` ở server; mobile.

## 5. Tiêu chí chấp nhận
- AC1: Chưa đăng nhập thì 401, thiếu quyền ở mục 2 thì 403; nút không hiện với người thiếu quyền.
- AC2: Chọn một bài thì tải `<mã bài>.json`; nhiều bài thì tải `bai-hoc-<ngày>.json` chứa mảng. Mỗi bài qua được `lessonSchema`, trừ bản nháp cũ vốn đã không hợp lệ (vẫn được xuất, không làm hỏng cả lần tải).
- AC3: Xuất rồi nhập lại ngay file đó: mọi bài là "Giống hệt", không ghi gì.
- AC4: Sửa nội dung trong file, giữ nguyên `version`, rồi nhập: bài là "Thay đổi" và có bản nháp mới; học viên vẫn thấy bản cũ.
- AC5: Xem trước không ghi gì vào database, kể cả nhật ký.
- AC6: Mỗi loại ở R3 hiện đúng nhãn; chỉ "Bài mới" và "Thay đổi" chọn được.
- AC7: Hai bài mới trong một file trùng slug thì cả hai là "Lỗi" trước khi nhập.
- AC8: Lỗi hiển thị theo vị trí người đọc hiểu được (ví dụ "Cấp 2, câu 1"), không phải đường dẫn kỹ thuật.
- AC9: Người khác mở nháp sau khi xem trước: bài đó báo "Chưa tạo" kèm liên kết tới nháp, các bài còn lại vẫn nhập.
- AC10: Bản nháp nhập vào đi được hết luồng gửi duyệt, xuất bản.
- AC11: File không phải JSON, hoặc bài lớn hơn giới hạn 2 MB (đổi từ 512 KB vì `c1-39` và `c2-40` lớn hơn mức đó), được báo rõ; nội dung file không bị mất khỏi màn hình khi mạng lỗi.
- AC12: File có trường lạ: xem trước hiện cảnh báo nêu vị trí; vẫn nhập được, trường đó không được lưu.
- AC13: Bài đã lưu trữ xuất được; nhập lại thì là "Đã lưu trữ" và bị bỏ qua.

## 6. Trạng thái màn hình
| Trạng thái | Hiển thị |
|---|---|
| Đang kiểm tra file | "Đang kiểm tra bài 3/12…", chưa bấm nhập được |
| File rỗng (mảng không có bài) | "File không có bài nào." |
| Không có bài nào nhập được | Nút "Tạo bản nháp" tắt, ghi lý do |
| Lỗi mạng khi xuất | "Không tải được. Kiểm tra mạng rồi thử lại." Giữ lựa chọn |
| Hết phiên | Khung admin hiện có báo đăng nhập lại |

## 7. Bên bị ảnh hưởng
`packages/shared`, `apps/api`, `apps/web`, `docs/content-schema.md`. Mobile và `content/` không đổi.

## 8. Quyết định của grace (29/12/2026)
- Q1: Nhập chỉ tạo bản nháp.
- Q2: Bài đang có nháp thì bỏ qua, không ghi đè.
- Q3: Trường lạ trong file thì cảnh báo ở màn xem trước, không chặn.
- Q4: Bài đã lưu trữ xuất được; nhập thì bỏ qua.
