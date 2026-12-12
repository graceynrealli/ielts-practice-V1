# ADR 0003: Nội dung bài học chuyển từ file JSON sang PostgreSQL, soạn qua trang admin có phân quyền

- Trạng thái: **Accepted** (grace duyệt 2026-12-12)
- Ngày: 2026-12-12

## Bối cảnh
Hiện 14 bài là file `content/lessons/*.json`, API đọc hết lúc khởi động (`LessonsService`). Sửa một đáp án phải đổi file, mở PR, deploy lại API. grace muốn trang CMS để người có quyền soạn câu hỏi, đáp án và chọn loại bài tập ngay trên web, không cần biết Git, nhiều người làm cùng lúc mà học viên vẫn học bình thường, và có menu phân quyền (RBAC). Việc xuất bản cũng phải làm trên web.

## Các lựa chọn
| Lựa chọn | Nhận xét |
|---|---|
| A. Giữ file JSON, admin lưu thành PR | Người soạn không cần Git nhưng vẫn phải chờ merge + deploy; khó làm nhiều người sửa cùng lúc; cần token GitHub trong API. **Không chọn.** |
| B. Nội dung trong PostgreSQL (jsonb), phiên bản nháp/đã xuất bản, admin trên web | Sửa và xuất bản có hiệu lực ngay, không deploy. Dùng lại zod `lessonSchema` để kiểm tra. Đã có Postgres và Prisma. **Chọn.** |
| C. CMS bên thứ ba (Strapi, Sanity...) | Thêm dịch vụ và mô hình dữ liệu thứ hai; 7 loại bài tập có cấu trúc riêng nên phải mô tả lại ở CMS. **Không chọn.** |

## Quyết định
Chọn B.
- Bảng `lessons` (danh tính ổn định: `id`, `slug`, `level`, `order`, `tracks`, con trỏ tới bản đã xuất bản) và `lesson_versions` (`content` jsonb đúng `lessonSchema`, trạng thái `draft | in_review | published | superseded`, khóa lạc quan `row_version`).
- `lesson.id` giữ nguyên chuỗi hiện tại (vd `a1-12-hien-tai-don`) nên `progress` và `attempts` không phải đổi.
- Học viên chỉ thấy bản `published`. `GET /roadmap` và `GET /lessons/:slug` giữ nguyên hình dạng, chỉ đổi nguồn đọc sang DB (kèm cache ngắn, xóa khi xuất bản).
- RBAC theo quyền: `lesson.read_draft`, `lesson.edit`, `lesson.submit`, `lesson.publish`, `lesson.archive`, `user.manage`, `role.manage`, `audit.read`. Vai trò là tập quyền, grace gán cho người dùng; quyền xuất bản là quyền riêng (grace chọn 2026-12-12). Ba vai trò mặc định: Quản trị, Biên tập, Duyệt bài.
- Admin đầu tiên: email trong biến `ADMIN_EMAILS` được gán Quản trị khi đăng nhập Google lần đầu. Không cho xóa quản trị cuối cùng.
- Loại bài tập vẫn do mã quy định (mỗi loại có cách chấm và màn hình riêng). CMS chỉ chọn loại có sẵn cho từng cấp và dùng form riêng cho từng loại; thêm loại mới vẫn cần lập trình.
- `content/lessons/*.json` thành dữ liệu gốc để nhập lần đầu (seed, chạy lại được) và bản xuất dự phòng (`export`), không còn là nơi soạn.

## Hệ quả
- Nội dung không còn đi qua PR và reviewer: thay bằng trạng thái duyệt, quyền xuất bản và nhật ký (`audit_logs`). Skill `new-lesson` và hook `check-lesson` cần cập nhật, test "toàn vẹn nội dung" chạy trên seed và trên DB.
- API phải có migration, phân quyền, và cache; sai quyền là rủi ro bảo mật mới (cần test cho từng điểm cuối admin).
- Nội dung nằm trong DB nên cần sao lưu: lệnh `export` ra JSON và sao lưu DB của hạ tầng.
- Nếu chạy nhiều instance API, cache có thể lệch tối đa vài chục giây sau khi xuất bản.
- Mobile và web học viên không đổi hợp đồng API.

## Cách đảo ngược
Lệnh `export` ghi lại mọi bài đã xuất bản thành `content/lessons/*.json`; đổi `LessonsService` về đọc file là quay lại hiện trạng. Các bảng mới có thể bỏ mà không ảnh hưởng `progress`/`attempts`.
