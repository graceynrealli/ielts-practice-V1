# ADR 0007: Khoá học, nhóm và vị trí xếp bài; thang cấp độ cấu hình được

- Trạng thái: **Accepted** (grace chốt spec FEAT-038)
- Ngày: 2026-12-31

## Bối cảnh
Bài học tự mang `level` (A1–C2), `tracks` (ba giá trị cố định) và `order`; bộ thẻ từ cũng bắt buộc cấp A1–C2. Muốn thêm TOEIC hay một thang cấp độ khác phải sửa code, và một bài không thể đứng ở hai chỗ khác nhau trong hai khoá. Chi tiết: `docs/planning/features/FEAT-038-quan-tri-khoa-hoc/spec.md`.

## Các lựa chọn
| Lựa chọn | Nhận xét |
|---|---|
| A. Thêm giá trị vào `tracks` và enum cấp độ | Ít việc, nhưng mỗi khoá mới vẫn cần PR; không có nhóm, không sắp xếp riêng từng khoá. **Không chọn.** |
| B. Bảng `programs`, `program_groups`, `program_units`, `level_scales`, `levels` | Khoá, nhóm, cấp độ là dữ liệu soạn ở `/admin`; một bài dùng lại ở nhiều khoá. **Chọn.** |
| C. Sao chép bài cho mỗi khoá | Sửa một đáp án phải sửa nhiều nơi. **Không chọn.** |

## Quyết định
Chọn B.
- Nội dung (bài học, bài thẻ) không biết nó nằm ở đâu; `program_units` ghi (khoá, nhóm, cấp độ, vị trí). Mỗi khoá tối đa một vị trí cho một bài. Hai cột khoá ngoại `lesson_id`, `card_lesson_id` (đúng một cột có giá trị) thay cho cặp (loại, id) để database giữ được toàn vẹn.
- Vị trí không có phiên bản, đổi là có hiệu lực ngay.
- Ba khoá hệ thống `grammar`, `cefr`, `ielts` thay ba giá trị `tracks`, cùng thang CEFR. Khoá `ielts` chuyển vào nhóm "Chung".
- Mỗi nhóm có nhiều nhất một bộ thẻ (`program_groups.deck_id`). Cấp nào đã có nhiều bộ thì bộ đầu vào nhóm của cấp, mỗi bộ còn lại có nhóm riêng trong khoá `cefr`.
- `course_decks.level` cho phép rỗng; bộ không có cấp CEFR không hiện cho người học.
- `id` bài, tiến độ và lượt làm không đổi. API cho người học giữ nguyên hình dạng.

## Hệ quả
- Mở rộng rồi mới thu hẹp: `lessons.level`, `tracks`, `order` còn giữ một bản phát hành, xoá sau.
- Migration chỉ chuyển dữ liệu; bài thêm sau đó phải được API ghi vị trí. Vì vậy phần schema và phần đọc/ghi vị trí phải phát hành cùng nhau.
- Danh sách người học phải đọc thêm `program_units`; không thêm truy vấn định kỳ khi không ai dùng (hạn mức Neon).

## Cách đảo ngược
Trước khi xoá cột cũ: triển khai lại bản API trước, các bảng mới không ảnh hưởng bản đó. Lưu ý trước khi quay lại:
- Bản cũ trả lỗi 500 nếu có bộ thẻ không trình độ (`course_decks.level` rỗng): gán trình độ hoặc xoá các bộ đó trước.
- Màn từ vựng cũ lỗi với từ không có `pos`, `level` hoặc `topic_key`: điền đủ hoặc xoá các từ đó trước.
- Game Ghép chữ cũ có thể nhận cụm từ (chứa dấu cách): ẩn các cụm từ đó trước.
- Bài và thẻ soạn sau khi triển khai chỉ có chỗ xếp trong bảng mới; bản cũ không đọc bảng đó.
