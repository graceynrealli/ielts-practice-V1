# FEAT-008: Mô hình lộ trình 3 tab (IELTS / CEFR / Ngữ pháp)

Trạng thái: đề xuất. Giai đoạn: MVP (làm đầu tiên, vì đổi schema chung).

## 1. Mục tiêu
Mỗi tab trong màn Lộ trình có ý nghĩa riêng và lấy bài từ cùng một kho nội dung. Một bài khai báo nó thuộc lộ trình nào, thay vì mã cứng "cefr và grammar hiện cùng danh sách". Người học luôn thấy đường đi A1 đến C2 dù chưa có bài ở mọi trình độ.

## 2. Người dùng và quyền
Khách và người đã đăng nhập đều xem được lộ trình (công khai). Tiến độ chỉ hiện khi có (khách: trên máy; đã đăng nhập: từ server).

## 3. Phạm vi
Trong phạm vi:
- Trường `tracks` của mỗi bài: danh sách lộ trình bài đó thuộc về (`grammar`, `cefr`, `ielts`).
- `GET /roadmap?track=` chỉ trả bài thuộc lộ trình được hỏi.
- Màn Lộ trình (web và mobile) hiện đủ 6 trình độ A1 đến C2; trình độ chưa có bài hiện "Đang soạn".
- Bài kiểm tra tính toàn vẹn của kho nội dung: mã và slug không trùng, thứ tự không trùng trong một trình độ.

Ngoài phạm vi:
- Nội dung IELTS (FEAT-011) và nội dung B1 đến C2.
- Nhóm theo kỹ năng (Speaking/Writing) cho tab IELTS (FEAT-011 quyết định).
- Khóa bài theo thứ tự (người học tự do mở bất kỳ bài nào).

## 4. Tiêu chí chấp nhận
- AC1: Lesson JSON có thể có trường `tracks` (mảng không rỗng, giá trị `grammar` | `cefr` | `ielts`). Thiếu trường thì mặc định `["grammar", "cefr"]`, nên bài 05 hiện tại không cần sửa.
- AC2: `GET /roadmap?track=grammar` chỉ trả bài có `grammar` trong `tracks`; tương tự cho `cefr` và `ielts`.
- AC3: `GET /roadmap?track=ielts` khi chưa có bài IELTS trả `levels: []` (HTTP 200), không lỗi.
- AC4: Trong mỗi trình độ, bài sắp xếp tăng dần theo `order`.
- AC5: Màn Lộ trình web và mobile luôn liệt kê 6 trình độ theo thứ tự A1, A2, B1, B2, C1, C2. Trình độ không có bài hiện dòng "Đang soạn", không hiện danh sách rỗng.
- AC6: Tab không có bài nào (IELTS ở MVP) hiện một thông báo cho cả tab, không hiện 6 dòng "Đang soạn".
- AC7: Test tự động trên toàn bộ `content/lessons/*.json` thất bại nếu có hai bài trùng `id`, trùng `slug`, `id` khác tên file, hoặc hai bài cùng trình độ trùng `order`.
- AC8: `track` không hợp lệ (ví dụ `toeic`) vẫn trả lỗi 400 như hiện nay.

## 5. Bên bị ảnh hưởng
| Nơi | Thay đổi |
|---|---|
| packages/shared | `lessonSchema` thêm `tracks`; kiểu `Roadmap` dùng `Track` |
| apps/api | `LessonsService.roadmap()` lọc theo `tracks` |
| apps/web | Màn Lộ trình hiện đủ 6 trình độ |
| apps/mobile | Làm ở FEAT-009 (cùng quy tắc hiển thị) |
| content | Không phải sửa bài cũ; bài mới tuân theo |

## 6. Trạng thái màn hình
| Trạng thái | Hiển thị |
|---|---|
| Đang tải | Khung chờ (skeleton) cho danh sách |
| Tab rỗng | "Lộ trình IELTS đang được soạn. Bạn quay lại sau nhé." |
| Trình độ chưa có bài | Tiêu đề trình độ + "Đang soạn" |
| Lỗi tải | "Không tải được lộ trình." + nút "Thử lại" |
| Chưa đăng nhập | Vẫn xem lộ trình; huy hiệu tiến độ lấy từ máy |

## 7. Câu hỏi mở
- Q1 (brief): CEFR khác Ngữ pháp thế nào? Mặc định: MVP cùng bài, hai tab khác nhau về tên gọi và sẽ tách khi có nội dung (từ vựng, kỹ năng). **Rủi ro:** người học thấy hai tab giống hệt nhau. Phương án giảm: ẩn tab CEFR trong MVP, chỉ hiện Ngữ pháp và IELTS. grace chọn.
