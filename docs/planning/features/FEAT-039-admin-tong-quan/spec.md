# FEAT-039 · Trang tổng quan cho admin

Trạng thái: **nháp chờ grace duyệt** (2/1/2027). Chưa sửa code sản phẩm.
Phạm vi: `apps/api` (một endpoint đọc), `apps/web` (trang `/admin`). Mobile không có trang admin.

## Vì sao
`/admin` hiện chỉ chuyển sang trang Khoá học. Admin có quản lý nội dung, XP, người dùng, nhật ký nhưng không có con số nào để biết việc học đang diễn ra thế nào, bài nào khó, nội dung còn thiếu gì. Hiện chỉ grace học, nên làm **một trang**, không làm hệ thống analytics riêng.

## Dữ liệu đã có (đã kiểm tra schema, không cần bảng mới)
| Cần | Lấy từ | Ghi chú |
|---|---|---|
| Bài xong theo cấp độ, XP | `level_progress`, `attempts.xp_awarded` | đủ |
| Chuỗi ngày, số ngày học trong tuần | `attempts.created_at` (giờ Việt Nam) | cùng cách tính `computeStreak` của trang "Của tôi" |
| Câu sai | `attempts.answers`: mỗi câu `"chỉ-số-cấp:chỉ-số-câu" -> {value, correct}` | **đã lưu**, không cần lưu thêm. Tên dạng câu lấy bằng cách ghép với nội dung bài đang xuất bản |
| Lần làm, điểm, đạt hay không | `attempts.score`, `passed`, `difficulty`, `mode` | `mode = retry` không tính vào "đã xong" |
| Từ vựng thẻ đã qua, game | `course_progress`, `game_rounds` | chỉ đếm, không có câu sai |
| Nội dung: đăng, nháp, trống | `lesson_versions.status`, `lessons.level`, `program_units`, `vocab_items.status` | đủ |

## Chưa có, và cách xử lý
- **Câu sai của từ vựng và game**: không lưu (chỉ lưu phần đã qua). Bỏ ngoài phạm vi, ghi rõ trên màn.
- **Câu `correct = null`** (tự luận, dịch tự chấm): không tính vào tỉ lệ sai.
- **Bài đã sửa nội dung sau khi làm**: chỉ số câu có thể lệch. Chỉ tính các lần làm **sau lần xuất bản hiện tại** của bài (`published_at`) để số liệu không sai.
- **Người học khách** (chưa đăng nhập): không lưu ở server, không có trong số liệu.
- **Thời gian học theo bài**: không lưu (chỉ game có `duration_ms`). Không làm.

## Màn hình
`/admin` (mục đầu tiên, "Tổng quan"), bộ chọn **7 ngày / 30 ngày / Tất cả**. Ba khối:

1. **Học tập**: ô số (lần làm, bài xong, XP, số ngày học, chuỗi hiện tại); biểu đồ cột số ngày học 7 hoặc 30 ngày gần nhất; bảng bài xong theo cấp độ (Dễ/Vừa/Khó).
2. **Điểm yếu**: top 10 bài có tỉ lệ sai cao nhất (tên bài, số lần làm, % sai, nút mở bài); top dạng câu sai nhiều nhất (chọn đáp án, điền, sắp xếp...). Cần tối thiểu 3 lần làm mới xếp hạng.
3. **Nội dung**: số bài đã đăng / nháp / chờ duyệt; mỗi khoá đang mở có thang trình độ: số bài đã đăng theo từng trình độ, ô 0 tô vàng; từ vựng đã đăng / nháp.

**Theo người học** (grace duyệt 2/1/2027): ô chọn "Người học" (mặc định Tất cả) và bảng "Người học" (tên, XP, chuỗi, bài xong, lần học gần nhất, nút Xem). Chọn một người thì cả ba khối chỉ tính người đó. Bảng chỉ hiện tên, không hiện email. Dữ liệu đã có `user_id`, không đổi schema.

## Quyền
Quyền mới `stats.read`. Vai trò Quản trị có sẵn (luôn đủ quyền); Biên tập và Duyệt bài không có. Thiếu quyền: `/admin` chuyển sang trang đầu tiên họ được vào như hiện nay.

## Không làm
Xuất CSV, cảnh báo, so sánh người với người, thời gian học theo phút, thống kê từ vựng/game theo câu, biểu đồ theo thời gian thực. Không bảng thống kê riêng: tính khi mở trang (ít dữ liệu), có giới hạn thời gian truy vấn để không vượt hạn mức Neon.

## Tiêu chí chấp nhận
- AC1: Vào `/admin` bằng tài khoản có `stats.read` thấy trang Tổng quan; thiếu quyền thì vào trang đầu tiên được phép.
- AC2: Đổi 7/30/Tất cả thì cả ba khối đổi theo; XP và chuỗi tính cùng cách với trang "Của tôi" (XP gồm bài, thẻ từ vựng và game; trong khoảng chọn thì tính theo ngày nhận).
- AC3: Lần làm `mode = retry` không tính vào bài xong, XP và bảng điểm yếu. "Bài xong" là số bài có ít nhất một cấp độ vừa qua lần đầu trong khoảng chọn.
- AC4: Bảng điểm yếu chỉ gồm bài có từ 3 lần làm, sắp theo % sai giảm dần; câu `correct = null` không tính.
- AC5: Lần làm trước lần xuất bản hiện tại của bài không vào bảng điểm yếu.
- AC6: Chưa có dữ liệu thì mỗi khối hiện câu trống rõ ràng, không lỗi.
- AC7: Trên 640px và 375px đều đọc được, không cuộn ngang; đủ màu tương phản.
- AC8: Endpoint một truy vấn tổng hợp, thời gian trả lời dưới 1 giây với dữ liệu hiện có; không truy vấn nền.
- AC10: Chọn một người học thì mọi số liệu chỉ của người đó; "Tất cả" bằng tổng các người. `userId` không tồn tại trả 404.
- AC9: Không ghi dữ liệu, không lộ email hay câu trả lời thô của người học.

## Câu hỏi còn mở (đề xuất mặc định đã ghi, grace đổi được)
1. Quyền riêng `stats.read` hay dùng chung `user.manage`? Đề xuất: quyền riêng.
2. Mốc "đủ dữ liệu để xếp hạng": 3 lần làm có ổn không? Với một người học có thể nên là 2.
3. Bảng điểm yếu có cần nút "đi sửa bài" (mở thẳng trình soạn)? Đề xuất: có.
