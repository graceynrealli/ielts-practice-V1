# FEAT-017: Admin phân trang, bảng riêng cho Cấp (A1, A2...) và Lộ trình

Trạng thái: đề xuất, chờ grace chốt. Liên quan: [FEAT-013](../FEAT-013-cms-bai-hoc/spec.md) (CMS), ADR 0003.

## 1. Vấn đề (kiểm chứng trong code)
- `GET /admin/lessons` trả cả mảng, không phân trang; ô lọc ở web (`apps/web/components/admin/lesson-list.tsx`) lọc phía trình duyệt và chỉ có sẵn nút "A1", "A2", "Bản nháp", "Chờ duyệt".
- `lessons.level` là chuỗi và `lessons.tracks` là mảng chuỗi (`apps/api/prisma/schema.prisma`, model `Lesson`). Danh sách hợp lệ (A1 đến C2; grammar, cefr, ielts) chỉ nằm trong code (`LEVELS`, `TRACKS` ở `apps/web/lib/lesson-draft.ts`). Không có bảng để truy vấn, lọc, đếm bài theo cấp hay lộ trình.
- `GET /admin/users` cũng trả cả mảng.

## 2. Mục tiêu
1. Mọi danh sách admin có thể dài đều phân trang ở server: bài học, người dùng. Nhật ký đã phân trang bằng cursor, giữ nguyên.
2. Cấp (A1, A2, B1...) và Lộ trình (grammar, cefr, ielts) là bảng riêng trong DB, để truy vấn, lọc và đếm bằng SQL, giống nhau cho hai loại.
3. Danh sách bài lọc được theo cấp, lộ trình, trạng thái, từ khóa, có tổng số và đổi trang.

## 3. Quyết định thiết kế (đề xuất)
| Chủ đề | Đề xuất | Lý do |
|---|---|---|
| Bảng cấp | `levels(code PK, name, sort_order)`; seed A1, A2, B1, B2, C1, C2 | Sắp xếp và hiển thị theo `sort_order`, không phụ thuộc thứ tự chữ |
| Bảng lộ trình | `tracks(key PK, name, sort_order)`; seed grammar, cefr, ielts | Giống bảng cấp |
| Bài thuộc nhiều lộ trình | Bảng nối `lesson_tracks(lesson_id, track_key)` khóa chính ghép, có chỉ mục theo `track_key` | Lọc và đếm bài theo lộ trình bằng join, thay cho mảng chuỗi |
| Bài thuộc một cấp | `lessons.level` thành khóa ngoại tới `levels.code` | Không lưu được cấp không tồn tại |
| JSON nội dung bài | Không đổi: `content.level` và `content.tracks` vẫn nằm trong `lessonSchema` | Hợp đồng học viên và app mobile giữ nguyên. Khi lưu bản nháp, API đồng bộ cột và bảng nối như đang làm với `updateLessonMeta` |
| Cột mảng `lessons.tracks` | Giữ một đợt phát hành rồi bỏ (expand, contract) | Đổi schema không làm hỏng bản đang chạy |
| Quản lý cấp, lộ trình | Chỉ đọc trong đợt này (API liệt kê cho ô lọc). Thêm hoặc sửa tên là việc sau | `lessonSchema` và app còn gắn cứng sáu cấp, ba lộ trình |
| Phân trang | `page` (từ 1) và `pageSize` (mặc định 20, tối đa 100), trả `{ items, total, page, pageSize }`; sắp xếp ổn định theo `level.sort_order`, `order`, `id` | Danh sách bài đổi chậm, nhảy trang đơn giản, hợp với bảng có số trang |

## 4. Tiêu chí chấp nhận
- AC1: `GET /admin/lessons` nhận `page`, `pageSize`, `q`, `level`, `track`, `status`, `archived`; trả đúng một trang và `total` khớp bộ lọc. `pageSize` quá 100 trả 400.
- AC2: `GET /admin/users` nhận `page`, `pageSize`, `q` (tên hoặc email) với cùng dạng trả về.
- AC3: `GET /admin/levels` và `GET /admin/tracks` trả danh sách theo `sort_order`, kèm `lessonCount`; cần quyền `lesson.read_draft`.
- AC4: Migration tạo `levels`, `tracks`, `lesson_tracks`, seed đủ giá trị, chuyển dữ liệu từ `lessons.tracks`, thêm khóa ngoại; chạy lại trên DB đã có 14 bài không mất bài nào, số bài theo cấp và lộ trình trước và sau bằng nhau.
- AC5: Lưu bản nháp với cấp hoặc lộ trình không có trong bảng trả 400 kèm đường dẫn lỗi (`level`, `tracks.N`).
- AC6: Web `/admin`: bảng bài có chọn cấp, lộ trình, trạng thái, ô tìm; điều khiển trang (trước, sau, số trang, kích thước trang); bộ lọc và trang nằm trên URL (`?page=2&level=A1&track=grammar`) nên tải lại hoặc gửi link vẫn giữ.
- AC7: Web `/admin/people` có tìm kiếm và điều khiển trang.
- AC8: `GET /roadmap` và `GET /lessons/:slug` giữ nguyên hình dạng; mobile không phải sửa.
- AC9: Có chỉ mục hỗ trợ lọc: `lessons(level_code, order)` và `lesson_tracks(track_key)`.

## 5. Ngoài phạm vi
Thêm, đổi tên, xóa cấp hoặc lộ trình từ giao diện; phân trang nhật ký bằng số trang; phân trang danh sách vai trò (ít); đổi `lessonSchema`.

## 6. Câu hỏi cho grace
1. Bảng cấp, lộ trình chỉ đọc trong đợt này, đúng ý bạn? Hay bạn muốn admin tự thêm cấp, lộ trình mới ngay (phải đổi `lessonSchema` và app thành động, việc lớn hơn nhiều)? Đề xuất: chỉ đọc.
2. Kích thước trang mặc định 20 và cho chọn 10, 20, 50: ổn không?
