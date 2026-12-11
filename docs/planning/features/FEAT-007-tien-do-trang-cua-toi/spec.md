# FEAT-007: Tiến độ và màn "Của tôi"

Trạng thái: đề xuất. Giai đoạn: MVP. Áp dụng cho **web và mobile**.

## 1. Mục tiêu
Người học biết mình đã học đến đâu, học gì tiếp theo, điểm các lần làm bài, và (tùy chọn) có động lực học đều mỗi ngày.

## 2. Người dùng và quyền
Khách xem tiến độ lấy từ máy; người đã đăng nhập xem tiến độ từ server. Cùng một màn hình cho cả hai.

## 3. Phạm vi
Trong phạm vi:
- Màn **Của tôi**: thẻ "Học tiếp", tiến độ theo trình độ, lịch sử làm bài gần đây, chuỗi ngày học.
- Màn Lộ trình hiện thêm: "x/y bài hoàn thành" ở mỗi trình độ, điểm cao nhất cạnh huy hiệu "Hoàn thành", nút "Học tiếp".
- Hai endpoint đọc: danh sách lần làm bài và thống kê.

Ngoài phạm vi:
- Biểu đồ, so sánh với người khác, bảng xếp hạng.
- Xem lại chi tiết từng câu trả lời của một lần làm (FEAT-010 cần, sẽ thêm ở đó).
- Mục tiêu học tập đặt tay, nhắc học, thông báo đẩy.
- Thành tích, huy hiệu thưởng.

## 4. Quy tắc
- **Học tiếp**: (1) bài `in_progress` được cập nhật gần nhất; nếu không có thì (2) bài chưa học đầu tiên theo thứ tự lộ trình Ngữ pháp (A1 theo `order`, rồi A2, ...); nếu hết bài thì "Bạn đã học hết các bài hiện có!".
- **Tiến độ trình độ** = số bài `completed` / tổng số bài của trình độ đó trong lộ trình đang xem. Trình độ chưa có bài hiện "Đang soạn".
- **Chuỗi ngày học**: số ngày liên tiếp (tính đến hôm nay hoặc hôm qua) có ít nhất một lần làm bài, theo múi giờ của người học (web/mobile gửi `tzOffsetMinutes`, mặc định 420 = giờ Việt Nam). Chưa học hôm nay mà hôm qua có học thì chuỗi vẫn còn.
- **Điểm hiển thị** của bài là điểm cao nhất (khớp quy tắc ở FEAT-004).

## 5. Tiêu chí chấp nhận
- AC1: Có màn "Của tôi" (web: `/me`; mobile: tab "Của tôi") mở được cả khi chưa đăng nhập.
- AC2: Thẻ "Học tiếp" theo quy tắc mục 4; bấm vào mở đúng bài.
- AC3: Mỗi trình độ có thanh/dòng "x/y bài hoàn thành"; tổng tính trên lộ trình đang xem.
- AC4: Lịch sử làm bài hiện tối đa 20 lần gần nhất: tên bài, điểm (%), thời điểm (ví dụ "hôm qua, 20:15"); sắp mới nhất trước; bấm vào mở bài.
- AC5: Người chưa làm lần nào thấy trạng thái rỗng "Bạn chưa làm bài nào. Bắt đầu với bài đầu tiên." kèm nút.
- AC6: Màn Lộ trình hiện "x/y" ở tiêu đề mỗi trình độ có bài, điểm cao nhất cạnh huy hiệu "Hoàn thành", và một nút "Học tiếp" ở đầu trang.
- AC7: Khách thấy cùng nội dung từ dữ liệu trên máy; sau khi đăng nhập và gộp (FEAT-005) thấy dữ liệu của tài khoản.
- AC8 (nên có): Hiện chuỗi ngày học (ví dụ "3 ngày liên tiếp"). Chưa có ngày nào thì ẩn.
- AC9 (API): `GET /me/attempts` trả tối đa `limit` (mặc định 20, tối đa 50) lần làm của chính người gọi, mới nhất trước, lọc được theo `lessonId`; không bao giờ trả dữ liệu của người khác; không có token: 401.
- AC10 (API): `GET /me/stats` trả `currentStreakDays`, `longestStreakDays`, `completedLessons`, `attemptsCount`.
- AC11: Số liệu "x/y" và "Học tiếp" tính bằng hàm thuần dùng chung ở `packages/shared`, có test (web và mobile ra cùng kết quả).
- AC12: Chuỗi ngày học đúng ở ranh giới nửa đêm theo múi giờ (test: làm lúc 23:59 và 00:01 giờ Việt Nam là hai ngày khác nhau).

## 6. Trạng thái màn hình
| Trạng thái | Hiển thị |
|---|---|
| Đang tải | Khung chờ cho ba khối |
| Chưa học gì | AC5 |
| Đã học hết | Thẻ "Học tiếp" đổi thành lời chúc, vẫn hiện tiến độ |
| Lỗi tải | "Không tải được tiến độ." + "Thử lại"; khối nào lỗi thì chỉ khối đó lỗi |
| Chưa đăng nhập | Dữ liệu từ máy + dòng gợi ý đăng nhập để đồng bộ |

## 7. Bên bị ảnh hưởng
| Nơi | Thay đổi |
|---|---|
| packages/shared | `nextLesson`, `levelProgress`, `computeStreak` + kiểu |
| apps/api | `GET /me/attempts`, `GET /me/stats`, chỉ mục `attempts(user_id, created_at)` |
| apps/web | Trang `/me`, cập nhật Lộ trình |
| apps/mobile | FEAT-009 (T009-8) |

## 8. Câu hỏi mở
- Q7 (brief): làm chuỗi ngày học (AC8) trong MVP hay để sau? Mặc định: có, là việc cuối của feature, bỏ được mà không ảnh hưởng gì khác.
- Hiển thị điểm theo % hay "đúng x/y câu"? Mặc định %, như điểm lưu ở server.
