# FEAT-012: Kiểm tra đầu vào và gợi ý trình độ

Trạng thái: đề xuất. Giai đoạn 3. Áp dụng cho **web và mobile**. Chi tiết chốt lại khi bắt đầu thực thi.

## 1. Mục tiêu
Người học mới biết nên bắt đầu từ trình độ nào, thay vì phải tự đoán hoặc bắt đầu từ bài 1 dù đã biết. Hiện ứng dụng chỉ có A1 và A2; kiểm tra đầu vào có ích khi có thêm nội dung B1 (giai đoạn 3), nên feature này xếp sau.

## 2. Người dùng và quyền
Khách và người đã đăng nhập đều làm được. Đăng nhập thì lưu kết quả lên tài khoản; khách lưu trên máy.

## 3. Phạm vi
Trong phạm vi:
- Một bài kiểm tra cố định 20 câu từ dễ đến khó, chỉ dùng loại chấm tự động (`choice`, `fill`, `order`).
- Kết quả: trình độ gợi ý, điểm theo trình độ, danh sách chủ đề yếu (bài nên học), nút "Bắt đầu từ bài X".
- Có thể làm lại sau 7 ngày; luôn có nút "Bỏ qua".
- "Học tiếp" cho người mới chưa học bài nào bắt đầu từ bài đầu của trình độ gợi ý.

Ngoài phạm vi:
- Bài kiểm tra thích ứng (thay đổi câu theo kết quả).
- Kiểm tra nghe/nói/viết.
- Quy đổi sang band IELTS.
- Ép làm bài kiểm tra mới được học (luôn bỏ qua được).

## 4. Quy tắc
- Câu hỏi nằm ở `content/placement/placement-v1.json`, mỗi câu gắn `level` (A1, A2, B1) và `lessonId` của bài dạy nội dung đó.
- Trình độ gợi ý = trình độ cao nhất mà người học đúng từ 70% số câu của trình độ đó **và** cũng đạt ngưỡng ở mọi trình độ thấp hơn; nếu không đạt A1 thì gợi ý A1.
- Chủ đề yếu = các `lessonId` có câu trả lời sai, tối đa 5, sắp theo số câu sai giảm dần.

## 5. Tiêu chí chấp nhận
- AC1: Từ màn Lộ trình hoặc lời mời lần đầu có lối vào "Kiểm tra trình độ (khoảng 10 phút)"; luôn có "Bỏ qua".
- AC2: Bài kiểm tra có 20 câu, mỗi lần một câu, **không** hiện đáp án đúng cho tới hết bài; có thanh tiến độ "câu 7/20"; có thể quay lại câu trước để sửa đáp án.
- AC3: Kết quả hiện trình độ gợi ý theo quy tắc mục 4, điểm từng trình độ, tối đa 5 bài nên học và nút "Bắt đầu từ bài X".
- AC4: Làm lại được sau 7 ngày; trước đó nút bị khóa kèm ngày được làm lại.
- AC5: Đã đăng nhập: kết quả lưu ở tài khoản (xem trên mọi thiết bị); khách: lưu trên máy, và được gộp khi đăng nhập (theo FEAT-005, lấy kết quả mới hơn).
- AC6: "Học tiếp" (FEAT-007) của người chưa học bài nào trả bài đầu của trình độ gợi ý.
- AC7: Ngân hàng câu hỏi qua bài kiểm tra schema; mỗi câu có `level` và `lessonId` tồn tại; `reviewer` kiểm đáp án.
- AC8 (API): `PUT /me/placement` lưu `level`, `score`, `takenAt`; `GET /me` trả `placementLevel` và `placementTakenAt` (trường tùy chọn thêm vào hợp đồng FEAT-005).
- AC9: Hàm tính trình độ gợi ý là hàm thuần ở `packages/shared`, có test biên (đúng 70%, không đạt A1, đạt B1 nhưng trượt A2).

## 6. Trạng thái màn hình
| Trạng thái | Hiển thị |
|---|---|
| Đang làm | Thanh tiến độ, nút "Thoát" (hỏi xác nhận, không lưu giữa chừng) |
| Kết quả | AC3 |
| Đã làm trong 7 ngày | Hiện kết quả cũ + ngày được làm lại |
| Lỗi lưu kết quả | "Kết quả chưa lưu được." + "Thử lại"; vẫn xem được kết quả |

## 7. Bên bị ảnh hưởng
| Nơi | Thay đổi |
|---|---|
| content | `content/placement/placement-v1.json` (20 câu) |
| packages/shared | Schema ngân hàng câu, hàm `recommendLevel` |
| apps/api | `PUT /me/placement`, trường mới ở `GET /me`; cột trên `users` |
| apps/web, apps/mobile | Luồng kiểm tra, màn kết quả, cập nhật "Học tiếp" |

## 8. Câu hỏi mở
- Q10: ngưỡng 70% và 20 câu là mặc định của PM; có thể chỉnh bằng dữ liệu sau khi có người dùng thật.
- Có nên chờ có nội dung B1 trước khi làm feature này không? Khuyến nghị: có. Khi chưa có B1, kết quả "B1 trở lên" chỉ gợi ý bài cuối A2.
