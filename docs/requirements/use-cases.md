# Vai trò, user story và use case

Phiên bản 1.0, 2026-12-21. Mã FR trỏ về [srs.md](srs.md).

## 1. Vai trò và quyền
| Vai trò | Cách có | Làm được |
|---|---|---|
| Khách | Chưa đăng nhập | Web: chỉ xem `/welcome`, `/privacy`, nút đăng nhập (cổng đăng nhập, FR-50). Dữ liệu ở máy chỉ có khi đã làm trước cổng hoặc trên mobile |
| Học viên | Đăng nhập Google | Xem lộ trình, học, luyện tập, nhận XP, xem "Của tôi", Cài đặt |
| Biên tập | Vai trò mặc định | Xem nháp, sửa bài, gửi duyệt |
| Duyệt bài | Vai trò mặc định | Xem nháp, xuất bản |
| Quản trị | Email trong `ADMIN_EMAILS` hoặc tài khoản tên/mật khẩu | Mọi quyền, gán vai trò, cấu hình XP, xem nhật ký |
| Vai trò tùy chỉnh | Quản trị tạo | Tập quyền tùy chọn trong 9 quyền |

Không có vai trò giáo viên, lớp học, thanh toán.

## 2. User story
| Mã | Là | Tôi muốn | Để | FR |
|---|---|---|---|---|
| US-01 | Học viên | thấy lộ trình từ A1 đến C2 và biết mình đã học đến đâu | không phải đoán học gì tiếp | FR-01..04 |
| US-02 | Học viên | đọc giải thích bằng tiếng Việt kèm ví dụ tiếng Anh | hiểu mà không cần dịch | FR-20, 22 |
| US-03 | Học viên | chọn mức Dễ, Vừa hoặc Khó | luyện đúng sức | FR-39 |
| US-04 | Học viên | biết đúng sai và vì sao ngay sau mỗi câu | sửa lỗi liền | FR-33 |
| US-05 | Học viên | làm lại các câu sai | nhớ chỗ mình hay sai | FR-38 |
| US-06 | Học viên | nhận XP khi đạt một mức và thấy chuỗi ngày học | có động lực quay lại | FR-40..48 |
| US-07 | Học viên | đăng nhập bằng Google | giữ tiến độ khi đổi máy | FR-51, 55 |
| US-08 | Học viên | bật tắt âm thanh, chỉnh âm lượng | học ở nơi yên tĩnh hoặc ồn | FR-80..82 |
| US-09 | Biên tập | soạn và sửa câu hỏi, đáp án, mức | không cần Git hay lập trình | FR-70, 74, 75 |
| US-10 | Duyệt bài | xem bản chờ và xuất bản | bảo đảm nội dung đúng trước khi học viên thấy | FR-71, 72 |
| US-11 | Quản trị | gán vai trò, tạo vai trò mới | chia quyền đúng người | FR-60..64 |
| US-12 | Quản trị | chỉnh điểm XP ba mức | cân bằng độ thưởng | FR-45 |
| US-13 | Quản trị | xem nhật ký thao tác | biết ai đã đổi gì | FR-65 |
| US-14 | grace | xuất toàn bộ bài ra JSON | sao lưu nội dung | FR-77 |
| US-15 | Học viên (kế hoạch) | ôn lại các câu từng sai ở nhiều bài | nhớ lâu | FEAT-010, chưa làm |
| US-16 | Học viên (kế hoạch) | làm kiểm tra đầu vào | biết bắt đầu từ bài nào | FEAT-012, chưa làm |

## 3. Use case chính

### UC-01 Đăng nhập bằng Google
- Tác nhân: Khách. Tiền điều kiện: mở web, chưa có phiên.
- Luồng chính: (1) Vào bất kỳ trang -> chuyển về `/welcome`. (2) Bấm "Đăng nhập với Google". (3) Google trả ID token. (4) Web (BFF) gọi `POST /auth/google`. (5) API xác minh token với Client ID đã cấu hình, tạo hoặc tìm `users` theo `google_sub`, trả access và refresh token. (6) BFF đặt cookie httpOnly và cookie `ielts_s`. (7) Chuyển tới Lộ trình. (8) Nếu có tiến độ khách trên máy, gộp lên tài khoản (UC-06).
- Luồng thay thế: ID token sai hoặc hết hạn -> 401, hiện thông báo, ở lại `/welcome`. Vượt 10 yêu cầu/phút/IP -> 429.
- Hậu điều kiện: có phiên; refresh token hash lưu trong `refresh_tokens`.

### UC-02 Xem lộ trình và vào bài
- Tác nhân: Học viên. (1) Mở `/roadmap`, chọn tab (Ngữ pháp/CEFR/IELTS). (2) Hệ thống gọi `GET /roadmap?track=` và tiến độ `GET /me/progress`. (3) Hiện 6 trình độ, bài, trạng thái, "Học tiếp". (4) Bấm một bài -> trang lý thuyết.
- Thay thế: trình độ chưa có bài -> "Đang soạn". Tab IELTS rỗng -> trạng thái rỗng có thông báo.

### UC-03 Luyện tập một mức
- Tác nhân: Học viên. Tiền điều kiện: đang ở trang lý thuyết của bài.
- Luồng chính: (1) Bấm "Luyện tập". (2) Chọn thẻ Dễ, Vừa hoặc Khó. (3) Từng câu hiện ra với đồng hồ đếm ngược theo loại bài. (4) Học viên trả lời; hệ thống chấm tức thì, hiện đúng/sai và giải thích, phát âm thanh nếu bật. (5) Hết các câu -> màn kết quả: điểm %, đạt hay chưa. (6) Client gửi `POST /me/attempts` kèm `clientAttemptId`, `difficulty`, `answers`, `score`. (7) Server kiểm lại đạt (FR-43), cập nhật `level_progress`, `progress`, cộng XP nếu là lần đầu đạt. (8) Màn kết thúc mức: làm cấp khác hoặc sang bài tiếp theo.
- Thay thế: hết giờ một câu -> tính sai, sang câu sau. Mất mạng khi gửi -> xếp hàng, tự gửi lại; `clientAttemptId` chặn ghi trùng. Chưa đạt -> "Làm lại câu sai" (chế độ `retry`, không đổi trạng thái, không XP). Mức bị gỡ khỏi bài đã xuất bản sau khi xếp hàng -> vẫn 201 với XP 0 để không mất hàng đợi.
- Hậu điều kiện: `attempts` có bản ghi mới; XP tổng tăng đúng một lần cho (bài, mức).

### UC-04 Xem "Của tôi"
(1) Mở `/me`. (2) `GET /me/stats?tzOffsetMinutes=` trả chuỗi hiện tại, chuỗi dài nhất, số bài hoàn thành, tổng XP. (3) `GET /me/attempts` liệt kê lịch sử gần nhất (tối đa 50).

### UC-05 Cài đặt âm thanh
(1) Mở `/settings`. (2) Bật/tắt âm thanh, kéo âm lượng, chọn chuyển động. (3) Lưu ngay trên máy (không qua server).

### UC-06 Gộp tiến độ khách khi đăng nhập
(1) Sau đăng nhập, client đọc tiến độ và XP khách trên máy. (2) Gửi từng mục qua `PUT /me/progress/:lessonId` (có `levels`). (3) Server giữ mức cao hơn, không bao giờ hạ. (4) Dọn dữ liệu khách theo quy tắc `merge.ts`.
Ghi chú: do cổng đăng nhập (FR-50), khách ít khi có dữ liệu mới trên web; luồng này còn quan trọng với mobile và người dùng cũ. Việc dọn code khách là T015-2 (chưa làm).

### UC-07 Soạn và xuất bản một bài
- Tác nhân: Biên tập, Duyệt bài. (1) Biên tập vào `/admin/lessons`, tạo bài hoặc tạo phiên bản nháp. (2) Sửa lý thuyết, từng cấp bài tập, gán mức; lưu (kiểm zod + quy tắc nội dung; lỗi hiện dưới từng ô). (3) Gửi duyệt (`lesson.submit`). (4) Người duyệt xem, xuất bản (`lesson.publish`). (5) Phiên bản trước chuyển `superseded`; bản mới học viên thấy ngay (cache có thể trễ vài chục giây khi nhiều instance). (6) Ghi `audit_logs`.
- Thay thế: hai người sửa cùng nháp -> người lưu sau nhận lỗi xung đột `rowVersion`, phải tải lại. Thiếu quyền -> 403. Bài không có mức nào có câu -> không cho xuất bản.

### UC-08 Quản lý người dùng và vai trò
(1) Quản trị vào `/admin/people`. (2) Chọn người, gán vai trò (`PUT /admin/users/:id/roles`). (3) Tạo/sửa vai trò ở `role.manage`. (4) Hệ thống từ chối gỡ quản trị cuối cùng.

### UC-09 Chỉnh XP
(1) Người có `xp.manage` mở `/admin/xp`. (2) Sửa ba giá trị 0..1000, lưu kèm `rowVersion`. (3) Xung đột phiên bản -> báo tải lại. (4) Từ lần đạt sau, client dùng giá trị mới; lịch sử cũ giữ nguyên.

### UC-10 Đăng nhập quản trị bằng tên và mật khẩu
(1) Mở `/admin/login`. (2) Nhập tên và mật khẩu. (3) `POST /auth/password`; sai 5 lần -> khóa 15 phút, thông báo vẫn như sai thông thường. (4) Đúng -> phiên như UC-01.

## 4. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|---|---|
| BRL-01 | Đạt một mức = đúng hết câu chấm được; hết giờ = sai |
| BRL-02 | XP một lần cho mỗi (bài, mức); `retry` không XP; XP = 0 vẫn tính đạt nhưng không hiện "+0 XP" |
| BRL-03 | Bài "Hoàn thành" khi đạt ở bất kỳ mức nào; hệ thống ghi mức cao nhất đã đạt và không bao giờ hạ |
| BRL-04 | Cả ba mức luôn chọn được, không khóa theo mức trước |
| BRL-05 | Chuỗi ngày tính theo ngày địa phương của người dùng có ít nhất một lần làm |
| BRL-06 | Học viên chỉ thấy bản đã xuất bản; nháp chỉ người có `lesson.read_draft` thấy |
| BRL-07 | Quản trị luôn giữ đủ quyền; không xóa quản trị cuối cùng |
| BRL-08 | Từ A2 trở lên, ví dụ và bài Khó dùng ngữ cảnh IELTS/TOEIC |
