# FEAT-013: CMS bài học (soạn, duyệt, xuất bản, phân quyền)

Trạng thái: đề xuất, chờ grace chốt. Giai đoạn: sau MVP. Quyết định kiến trúc: [ADR 0003](../../../adr/0003-lesson-content-in-database.md).

## 1. Mục tiêu
Người được cấp quyền soạn câu hỏi, đáp án và chọn loại bài tập trên web, kiểm tra và xem trước như học viên, rồi xuất bản mà không cần Git hay deploy. Nhiều người soạn song song; học viên chỉ thấy bản đã xuất bản.

## 2. Người dùng và quyền
Người dùng admin là tài khoản Google đã đăng nhập và được gán vai trò. Học viên không thấy trang admin.
| Quyền | Làm được |
|---|---|
| `lesson.read_draft` | Xem danh sách bài, bản nháp, xem trước |
| `lesson.edit` | Tạo bài, sửa bản nháp |
| `lesson.submit` | Gửi bản nháp đi duyệt |
| `lesson.publish` | Xuất bản, quay lại bản cũ |
| `lesson.archive` | Ẩn bài khỏi lộ trình |
| `user.manage` | Gán vai trò cho người dùng |
| `role.manage` | Tạo, sửa vai trò (tập quyền) |
| `audit.read` | Xem nhật ký |
Lưu ý thiết kế: người có `user.manage` có thể gán vai trò Quản trị cho chính mình, và người có `role.manage` có thể cấp mọi quyền cho một vai trò. Hai quyền này vì vậy tương đương quyền quản trị; chỉ gán cho người tin cậy. Mọi thay đổi đều ghi nhật ký.

Vai trò mặc định: **Quản trị** (mọi quyền), **Biên tập** (`read_draft`, `edit`, `submit`), **Duyệt bài** (`read_draft`, `publish`). Quyền xuất bản gán riêng theo vai trò (grace chọn 2026-12-12).

## 3. Phạm vi
Trong phạm vi:
- Chuyển 14 bài vào DB (seed lặp lại được từ `content/lessons`), API đọc bản xuất bản từ DB.
- Trang `/admin` (web): Bài học (danh sách, soạn, xem trước), Người dùng và quyền, Nhật ký.
- Soạn đủ 4 loại khối lý thuyết và 7 loại bài tập; chọn loại cho từng cấp, form riêng cho từng loại, kiểm tra bằng `lessonSchema` khi lưu.
- Phiên bản nháp, gửi duyệt, xuất bản, quay lại bản cũ; khóa lạc quan; nhật ký.
- Câu sửa lỗi (`fix`) nhận nhiều chỗ chạm đúng (grace đã đồng ý trước đó).
- Lệnh `export` ra JSON dự phòng.

Ngoài phạm vi:
- Tạo loại bài tập mới bằng cấu hình (mỗi loại cần mã chấm và màn hình).
- Soạn trên mobile; học viên không dùng admin.
- Chấm tự luận bằng AI, tải ảnh hoặc âm thanh lên bài.
- Nhiều ngôn ngữ giao diện, thanh toán.

## 4. Tiêu chí chấp nhận
- AC1: Sau seed, `GET /roadmap` và `GET /lessons/:slug` trả đúng nội dung 14 bài hiện tại (so sánh với file); hình dạng phản hồi không đổi, `progress`/`attempts` cũ vẫn khớp `lesson.id`.
- AC2: Học viên (hoặc khách) chỉ thấy bản `published`; sửa bản nháp không đổi gì họ thấy.
- AC3: Mọi điểm cuối `/admin/*` trả 401 khi chưa đăng nhập và 403 khi thiếu quyền tương ứng (bảng ở mục 2).
- AC4: Lưu bản nháp bị từ chối (400, kèm danh sách lỗi theo trường) nếu không khớp `lessonSchema` hoặc vi phạm quy tắc nội dung: `answer` thuộc `options`; `fill`/`translate` có ít nhất một đáp án; `fix`/`tap` trỏ vào chữ hoặc số, không phải dấu câu; `id` và `slug` không trùng bài khác; `order` không trùng trong một trình độ.
- AC5: Hai người sửa cùng một bản nháp: người lưu sau nhận 409 kèm bản mới hơn, không ghi đè.
- AC6: Xuất bản tạo bản `published` mới, bản cũ thành `superseded`; sau tối đa 30 giây học viên thấy bản mới; quay lại bản cũ tạo bản xuất bản mới có nội dung cũ.
- AC7: Mỗi thao tác tạo, sửa, gửi duyệt, xuất bản, quay lại, lưu trữ, đổi vai trò, đổi quyền ghi một dòng nhật ký (ai, khi nào, bài hoặc người nào).
- AC8: Email trong `ADMIN_EMAILS` nhận vai trò Quản trị khi đăng nhập lần đầu; không thể bỏ vai trò Quản trị của người cuối cùng.
- AC9: Xem trước hiển thị bản nháp bằng đúng màn bài học và luyện tập của học viên, chạy được hết 7 loại câu, và không ghi tiến độ hay lần làm bài.
- AC10: Một câu `fix` có nhiều chỗ chạm đúng được chấm đúng ở cả web và mobile; bài cũ (một `wrongIndex`) hoạt động như trước.
- AC11: Lệnh `export` ghi mọi bài đã xuất bản ra JSON khớp `lessonSchema`; nạp lại bằng seed cho kết quả giống.

## 5. Bên bị ảnh hưởng
| Nơi | Thay đổi |
|---|---|
| apps/api | Prisma migration (lessons, lesson_versions, roles, user_roles, audit_logs); `LessonsService` đọc DB; module admin + guard quyền; seed và export |
| packages/shared | Kiểu quyền, vai trò, phiên bản; quy tắc kiểm tra nội dung dùng chung; `fix` nhiều chỗ chạm; kiểu client admin |
| apps/web | `/admin/*`; xem trước; màn luyện tập hỗ trợ `fix` nhiều chỗ |
| apps/mobile | Chỉ màn luyện tập `fix` nhiều chỗ |
| .claude, docs | Cập nhật skill `new-lesson`, hook `check-lesson`, `docs/content-schema.md` |

## 6. Trạng thái màn hình (admin)
| Trạng thái | Hiển thị |
|---|---|
| Chưa đăng nhập | Chuyển tới đăng nhập Google |
| Không có quyền | "Bạn chưa được cấp quyền vào mục này." |
| Danh sách trống | "Chưa có bài nào. Tạo bài đầu tiên." |
| Lưu lỗi kiểm tra | Lỗi hiện cạnh đúng trường, không mất nội dung đang nhập |
| Xung đột (409) | "Bài này vừa được người khác sửa" + so sánh và chọn giữ bản nào |
| Đang lưu / đã lưu | Chỉ báo trạng thái ở thanh trên |

## 7. Câu hỏi mở (mặc định đề xuất)
- Q1: Vai trò tùy chỉnh làm ngay hay để sau? Mặc định: có trang tạo vai trò (vì đã chọn quyền xuất bản theo vai trò).
- Q2: Có cho Biên tập tự xuất bản nếu được gán quyền? Mặc định: có, quyền là của vai trò.
- Q3: Cho phép chỉnh giới hạn thời gian và điểm qua bài theo từng bài? Mặc định: không, ngoài phạm vi.
- Q4: Xóa bài hẳn hay chỉ lưu trữ? Mặc định: chỉ lưu trữ (giữ tiến độ học viên).
