# Vai trò, user story và use case

Phiên bản 1.1, 02/01/2027 (trạng thái code: `main` tại PR #224, đến FEAT-038). Mã `FR-xx` trỏ về [srs.md](srs.md); mã `ROLE-xx`, `BP-xx`, `REQ-xx`, `BR-xx` trỏ về [brd.md](brd.md). Chữ trong ngoặc kép là chữ hiển thị thật trên giao diện. Khi tài liệu và code khác nhau, code đúng; các chỗ lệch đã thấy ghi ở mục 5.

## 1. Vai trò và quyền
| Mã | Vai trò | Cách có | Làm được |
|---|---|---|---|
| `ROLE-01` | Khách | Chưa đăng nhập | Web: chỉ `/welcome`, `/privacy`, `/data-sources`, `/admin/login` (cổng đăng nhập, FR-50). Mobile: dùng được với dữ liệu trên máy; game và đấu online đòi đăng nhập |
| `ROLE-02` | Học viên | Đăng nhập Google (UC-01) | Học bài, học thẻ từ, chơi game, đấu online, nhận XP, "Của tôi", Cài đặt |
| `ROLE-03` | Biên tập | Quản trị gán vai trò mặc định "Biên tập" (UC-08) | `lesson.read_draft`, `lesson.edit`, `lesson.submit`, `vocab.read`, `vocab.edit` |
| `ROLE-04` | Duyệt bài | Quản trị gán vai trò mặc định "Duyệt bài" | `lesson.read_draft`, `lesson.publish`, `vocab.read`, `vocab.publish` |
| `ROLE-05` | Quản trị | Email trong `ADMIN_EMAILS` (gán khi đăng nhập) hoặc tài khoản tên/mật khẩu (UC-10) | Mọi quyền |
| `ROLE-06` | Vai trò tùy chỉnh | Quản trị tạo ở `/admin/roles` | Tập con các quyền bên dưới |

Code có **14 quyền**: `lesson.read_draft`, `lesson.edit`, `lesson.submit`, `lesson.publish`, `lesson.archive`, `user.manage`, `role.manage`, `audit.read`, `xp.manage`, `game.manage`, `vocab.read`, `vocab.edit`, `vocab.publish`, `program.manage`. Bộ thẻ từ dùng các quyền `vocab.*`.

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
| US-17 | Học viên | mở Trang chủ và bấm một nút để học tiếp | không phải tìm lại bài đang dở | FR-04, 06 |
| US-18 | Học viên | học thẻ từ theo trình độ rồi làm bài tập | nhớ từ có hệ thống | FR-90..92 |
| US-19 | Học viên | chơi Lật thẻ | nhận mặt từ và nghĩa nhanh hơn | FR-101 |
| US-20 | Học viên | chơi Ghép chữ, được gợi ý và ôn lại từ yếu | viết đúng chính tả | FR-102 |
| US-21 | Học viên | chơi Tìm từ theo ba mức | luyện nhận ra từ | FR-103 |
| US-22 | Học viên | chơi Bắn chữ | phản xạ nghĩa Việt ra từ Anh | FR-104 |
| US-23 | Học viên | nhận XP game và thưởng ván đầu ngày | có lý do chơi mỗi ngày | FR-106 |
| US-24 | Học viên | rủ bạn đấu qua mã phòng hoặc link | ôn từ cùng nhau | FR-110..113 |
| US-25 | Học viên | nối lại trận khi rớt mạng | không bị xử thua oan | FR-111 |
| US-26 | Học viên | chặn hoặc báo cáo người chơi | tránh người gây khó chịu | FR-114 |
| US-27 | Học viên | xem bảng IPA, nghe âm mẫu và xem cách đặt miệng | phát âm đúng | FR-120..122 |
| US-28 | Biên tập | quản lý kho từ, thêm hàng loạt từ file CSV | game luôn đủ từ | FR-130 |
| US-29 | Biên tập | nhập và xuất bài bằng JSON ở admin | soạn ngoài app rồi đưa vào | FR-79 |
| US-30 | Biên tập | tạo bộ thẻ từ bằng tay hoặc từ JSON | mở rộng khoá từ vựng | FR-93 |
| US-31 | Quản trị | tạo khoá, nhóm, thang trình độ và xếp bài | tổ chức nội dung không cần sửa code | FR-08, 131 |
| US-32 | Quản trị | chỉnh XP game, trần ngày và kiểu thẻ Lật thẻ | cân bằng phần thưởng | FR-132 |

## 3. Use case chính

### UC-01 Đăng nhập bằng Google
- Tác nhân: Khách. Tiền điều kiện: mở web, chưa có phiên.
- Luồng chính: (1) Vào bất kỳ trang -> chuyển về `/welcome`. (2) Bấm "Đăng nhập với Google". (3) Google trả ID token. (4) Web (BFF) gọi `POST /auth/google`. (5) API xác minh token với Client ID đã cấu hình, tạo hoặc tìm `users` theo `google_sub`, trả access và refresh token. (6) BFF đặt cookie httpOnly và cookie `ielts_s`. (7) Chuyển tới Lộ trình. (8) Nếu có tiến độ khách trên máy, gộp lên tài khoản (UC-06).
- Luồng thay thế: ID token sai hoặc hết hạn -> 401, hiện thông báo, ở lại `/welcome`. Vượt 10 yêu cầu/phút/IP -> 429.
- Hậu điều kiện: có phiên; refresh token hash lưu trong `refresh_tokens`.
- Liên quan: `BP-02`, REQ-03; FR-50, 51, 53, 54; BR-04. Link mời đấu giữ được qua bước đăng nhập (UC-19).

### UC-02 Xem lộ trình và vào bài
- Tác nhân: `ROLE-02`. Tiền điều kiện: đã đăng nhập.
- Luồng chính: (1) Mở `/roadmap`, chọn tab "Ngữ pháp", "CEFR" hoặc "IELTS". (2) Hệ thống gọi `GET /roadmap?track=` và tiến độ `GET /me/progress`. (3) Hiện trình độ, bài, trạng thái, thẻ "Học tiếp". (4) Bấm tên bài hoặc nốt -> trang lý thuyết.
- Thay thế: trình độ chưa có bài -> "Đang soạn". Tab "CEFR" có bộ thẻ đã xuất bản thì hiện danh sách bộ từ thay cho đường bài (UC-12). Đã học hết -> "Bạn đã học hết các bài hiện có!".
- Hậu điều kiện: không đổi dữ liệu.
- Liên quan: `BP-01`, REQ-06; FR-01..04, 07; BR-09.

### UC-03 Luyện tập một mức
- Tác nhân: Học viên. Tiền điều kiện: đang ở trang lý thuyết của bài.
- Luồng chính: (1) Bấm "Luyện tập". (2) Chọn thẻ Dễ, Vừa hoặc Khó. (3) Từng câu hiện ra với đồng hồ đếm ngược theo loại bài. (4) Học viên trả lời; hệ thống chấm tức thì, hiện đúng/sai và giải thích, phát âm thanh nếu bật. (5) Hết các câu -> màn kết quả: điểm %, đạt hay chưa. (6) Client gửi `POST /me/attempts` kèm `clientAttemptId`, `difficulty`, `answers`, `score`. (7) Server kiểm lại đạt (FR-43), cập nhật `level_progress`, `progress`, cộng XP nếu là lần đầu đạt. (8) Màn kết thúc mức: làm cấp khác hoặc sang bài tiếp theo.
- Thay thế: hết giờ một câu -> tính sai, sang câu sau. Mất mạng khi gửi -> xếp hàng, tự gửi lại; `clientAttemptId` chặn ghi trùng. Chưa đạt -> "Làm lại câu sai" (chế độ `retry`, không đổi trạng thái, không XP). Mức bị gỡ khỏi bài đã xuất bản sau khi xếp hàng -> vẫn 201 với XP 0 để không mất hàng đợi.
- Hậu điều kiện: `attempts` có bản ghi mới; XP tổng tăng đúng một lần cho (bài, mức).
- Liên quan: `BP-01`, REQ-01, REQ-02; FR-20..43, 56; BR-01, BR-02, BR-03.

### UC-04 Xem "Của tôi"
- Tác nhân: `ROLE-02`. Tiền điều kiện: đã đăng nhập.
- Luồng chính: (1) Mở `/me`: hồ sơ và menu. (2) Vào `/me/xp`, `/me/progress` hoặc `/me/history`. (3) Web lấy số liệu qua `GET /me/stats?tzOffsetMinutes=`, `/me/progress`, `/me/attempts` (lịch sử tối đa 50).
- Lỗi: khối nào tải không được thì hiện nút thử lại riêng.
- Hậu điều kiện: không đổi dữ liệu.
- Liên quan: REQ-03; FR-47, 48.

### UC-05 Cài đặt âm thanh
(1) Mở `/settings`. (2) Bật/tắt âm thanh, kéo âm lượng, chọn chuyển động. (3) Lưu ngay trên máy (không qua server).
- Liên quan: FR-80..82. Mobile chưa có màn Cài đặt (FR-59).

### UC-06 Gộp tiến độ khách khi đăng nhập
(1) Sau đăng nhập, client đọc tiến độ và XP khách trên máy. (2) Gửi từng mục qua `PUT /me/progress/:lessonId` (có `levels`). (3) Server giữ mức cao hơn, không bao giờ hạ. (4) Dọn dữ liệu khách theo quy tắc `merge.ts`.
Ghi chú: do cổng đăng nhập (FR-50), khách ít khi có dữ liệu mới trên web; luồng này còn quan trọng với mobile và người dùng cũ. Việc dọn code khách là T015-2 (chưa làm).
- Liên quan: `BP-02`; FR-44, 55; BR-04.

### UC-07 Soạn và xuất bản một bài
- Tác nhân: `ROLE-03`, `ROLE-04`, `ROLE-05`. Tiền điều kiện: có quyền `lesson.*` tương ứng.
- Luồng chính: (1) Vào "Tất cả bài học" (`/admin/lessons`) hoặc "Khoá học" (`/admin/courses`), tạo bài mới hoặc "Tạo bản nháp mới". (2) Soạn qua bốn bước "Thông tin", "Lý thuyết", "Bài tập", "Xem trước"; "Lưu nháp" (kiểm schema và quy tắc nội dung, lỗi hiện dưới ô). (3) "Gửi duyệt". (4) Người duyệt xem rồi "Xuất bản" (chi tiết UC-28).
- Lỗi: bản đã bị người khác sửa -> 409, "Bài này vừa được người khác sửa."; thiếu quyền -> 403; nội dung sai -> không lưu.
- Hậu điều kiện: bản mới `published`, bản trước `superseded`; ghi `audit_logs`.
- Liên quan: `BP-06`, REQ-04; FR-70..76; BR-03, BR-05.

### UC-08 Quản lý người dùng và vai trò
(1) Quản trị vào `/admin/people`. (2) Chọn người, gán vai trò (`PUT /admin/users/:id/roles`). (3) Tạo/sửa vai trò ở `role.manage`. (4) Hệ thống từ chối gỡ quản trị cuối cùng.
- Tiền điều kiện: có `user.manage` / `role.manage`. Lỗi: 403 khi thiếu quyền. Hậu điều kiện: quyền có hiệu lực từ yêu cầu kế tiếp. Liên quan: REQ-05; FR-60..66. Nhật ký xem ở `/admin/audit` (`audit.read`).

### UC-09 Chỉnh XP bài học
- Tác nhân: người có `xp.manage`. Tiền điều kiện: đã đăng nhập admin.
- Luồng chính: (1) Mở `/admin/xp/lessons` ("XP bài học"). (2) Sửa ba giá trị Dễ/Vừa/Khó (0..1000), lưu kèm `rowVersion`. (3) Lần đạt sau dùng giá trị mới; lịch sử cũ giữ nguyên.
- Lỗi: xung đột phiên bản -> 409, tải lại; giá trị sai -> 400.
- Hậu điều kiện: cấu hình mới được lưu. Khoá từ vựng cũng dùng ba giá trị này (UC-12).
- Liên quan: `BP-07`, REQ-02; FR-40..46; BR-02.

### UC-10 Đăng nhập quản trị bằng tên và mật khẩu
(1) Mở `/admin/login`. (2) Nhập tên và mật khẩu. (3) `POST /auth/password`; sai 5 lần -> khóa 15 phút, thông báo vẫn như sai thông thường. (4) Đúng -> phiên như UC-01.
- Tiền điều kiện: đã đặt `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`. Hậu điều kiện: phiên quản trị. Liên quan: REQ-05; FR-63; BR-101.

### UC-11 Trang chủ và học tiếp
- Tác nhân: `ROLE-02` (mobile: cả `ROLE-01`). Tiền điều kiện: mở `/` hoặc tab "Trang chủ".
- Luồng chính: (1) Hiện lời chào "Chào, <tên>". (2) Thẻ "Học tiếp" đưa ra tối đa 2 chỗ, gần nhất trước, lấy từ cả lộ trình bài và bộ thẻ từ đang học dở. (3) Bấm để vào bài. (4) Mục "Luyện thêm" có ô "Phát âm" và "Game".
- Thay thế: chưa học gì -> đề nghị bài đầu của lộ trình chưa xong. Học hết -> thẻ báo đã xong. Mobile chưa đăng nhập: "Chào bạn mới".
- Lỗi: không tải được lộ trình hoặc tiến độ -> khối lỗi có nút thử lại (không báo nhầm là đã học hết). Mobile không đọc được phần từ vựng thì chỉ bỏ mục từ vựng.
- Hậu điều kiện: không đổi dữ liệu.
- Liên quan: `BP-01`, REQ-06; FR-04, 06.

### UC-12 Học khoá từ vựng CEFR (thẻ và bài tập)
- Tác nhân: `ROLE-02`. Tiền điều kiện: có bộ thẻ có cấp CEFR và ít nhất một bài đã xuất bản.
- Luồng chính:
  1. Mở tab "CEFR" -> danh sách bộ từ (cấp chưa có bộ: "Sắp có") -> `/course/:deckId`, đường học "Bài n" kèm số sao x/4.
  2. Chọn bài đã mở. Bài đầu luôn mở; bài sau mở khi đã học hết thẻ của bài trước.
  3. Chọn "Hướng học" ("Từ → Nghĩa" hoặc "Nghĩa → Từ"), bấm "Học thẻ". Lật thẻ, nghe từ; phải mở hết mọi thẻ.
  4. "Hoàn thành bài học": `POST /me/course/:lessonId/cards`, nhận XP lần đầu (bằng giá trị XP mức Dễ).
  5. "Luyện tập" / "Bài tập" -> "Chọn độ khó" -> "Bắt đầu bài tập". Mỗi thẻ một câu (đúng/sai, chọn nghĩa, chọn từ, gõ từ tuỳ mức).
  6. `POST /me/course/:lessonId/quiz` gửi `seed` và đáp án; server dựng lại đề và chấm. Đạt từ 80% thì nhận XP một lần cho mức đó.
  7. "Làm lại bài", "Xem lại bài làm" hoặc "Về lộ trình".
- Thay thế: chưa đạt -> "Chưa đạt, thử lại nhé". Đã nhận XP -> "Đã lưu. Phần này đã nhận XP trước đó." Phiên hết hạn -> "Đăng nhập để lưu tiến độ và nhận XP." "Nghe viết" và "Luyện nói" hiện "Sắp có". Mobile dùng giao diện cũ (FR-95).
- Lỗi: bài chưa mở -> "Bài này chưa mở" (server trả 409 `locked`); chưa học hết thẻ -> 409 `cards_not_done`; bài vừa được cập nhật -> 409 `stale`, "Tải lại trang"; lỗi mạng -> "Chưa lưu được." có "Thử lại".
- Hậu điều kiện: tiến độ thẻ/bài tập được lưu, XP cộng vào tổng.
- Liên quan: `BP-03`, REQ-07; FR-90..92, 95; BR-09. Ngưỡng 80% khác với bài ngữ pháp (100%, BR-01).

### Quy ước chung cho UC-13..16 (game một người)
- Tác nhân: `ROLE-02`. Tiền điều kiện: đã đăng nhập; vào từ "Game từ vựng" (`/games`, tab "Game").
- Server chọn từ đã xuất bản theo trình độ người học (trình độ cao nhất trong các bài đã mở, mặc định A1), tránh từ vừa gặp. Server tự kiểm kết quả; gửi lại cùng ván không cộng thêm.
- Lỗi chung: không đủ từ -> 409, giao diện báo chọn chủ đề khác; gửi kết quả lỗi mạng -> "Không gửi được kết quả. Kiểm tra mạng rồi thử lại."; kết quả quá nhanh -> "Ván này quá nhanh nên chưa được tính XP."
- Hậu điều kiện: ván được ghi; XP theo UC-17.

### UC-13 Chơi Lật thẻ
- Luồng chính: (1) Mở "Lật thẻ", bấm "▶ Oánh solo". (2) `POST /games/rounds` (`memory`). (3) Nhìn thẻ vài giây rồi lật từng đôi (từ Anh, nghĩa Việt) trong 120 giây. (4) Xong một bàn thì sang bàn lớn hơn (4, 6, rồi 8 cặp; tối đa 5 bàn). (5) Hết giờ hoặc hết bàn -> `POST /games/rounds/:id/complete` -> màn kết quả.
- Thay thế: "Tạm dừng" (tự tạm dừng khi ẩn cửa sổ) -> "Chơi tiếp" hoặc "Thoát ván". Kiểu bàn ("Lá bài", "Hạt tròn", "Tổ ong", "Bàn bài") do admin chọn (UC-27).
- Lỗi: không đủ từ cho một bàn -> không chia được ván. Chưa xong bàn đầu -> ván chưa tính, không XP.
- Liên quan: `BP-04`, REQ-08; FR-101, 105, 107; BR-06, BR-07, BR-11.

### UC-14 Chơi Ghép chữ
- Luồng chính:
  1. Mở "Ghép chữ": bản đồ chủ đề, số hoa đã học và sao. Chọn "10 từ", "15 từ" hoặc "20 từ".
  2. Bấm "▶ Oánh solo" (trộn) hoặc một chủ đề.
  3. Đọc nghĩa, điền các chữ còn thiếu; `POST .../check` chấm từng từ.
  4. "💡 Mở 1 chữ" tốn 1 gợi ý (tối đa 2 lần mỗi từ).
  5. Xong mọi từ -> `.../complete` -> sao, XP, gợi ý nhận thêm, danh sách từ nên ôn.
- Thay thế: sai từ 2 lần -> "Xem đáp án (từ này không có XP)". "Ôn n từ" tạo ván ôn các từ chưa đúng ngay lần đầu. "Quà hôm nay: +3 💡" mỗi ngày một lần (cách lần trước ít nhất 6 giờ). Kho gợi ý bắt đầu 5, tối đa 10; đúng sạch 3 từ liền được thêm 1.
- Lỗi: hết gợi ý -> vẫn chơi tiếp, không mở thêm chữ; chủ đề dưới 4 từ bị khoá; API cũ -> "Game đang được cập nhật. Bạn thử lại sau ít phút nhé."
- Hậu điều kiện: thêm: từ đúng được ghi "đã học", sao chủ đề và số gợi ý cập nhật.
- Liên quan: `BP-04`, REQ-08; FR-102, 105, 107; BR-06, BR-07.

### UC-15 Chơi Tìm từ
- Luồng chính: (1) Mở "Tìm từ", chọn mức "Dễ" (bảng 8x8, 5 từ), "Vừa" (9x9, 6 từ) hoặc "Khó" (10x10, 8 từ) và chủ đề (hoặc "🌈 Trộn tất cả"). (2) Vuốt trên bảng, hoặc chạm chữ đầu rồi chữ cuối. Mức Dễ cho thấy từ; Vừa chỉ chữ đầu; Khó chỉ số chữ. (3) Tìm đủ từ -> gửi kết quả -> sao, XP, danh sách từ.
- Thay thế: "💡 Gợi ý một từ" (ảnh hưởng số sao). Chủ đề ít từ thì bảng ít từ hơn, tối thiểu 3.
- Lỗi: "Chủ đề này chưa đủ từ. Bạn chọn chủ đề khác nhé." Chưa tìm đủ từ thì không được XP.
- Liên quan: `BP-04`, REQ-08; FR-103, 105, 107; BR-06, BR-07.

### UC-16 Chơi Bắn chữ
- Luồng chính: (1) Mở "Bắn chữ", xem luật và kỷ lục máy, bấm "▶ Oánh solo". (2) `POST /games/ban-chu/rounds` chia tối đa 80 từ. (3) Thấy nghĩa Việt, kéo để ngắm, thả để bắn vào bóng mang từ đúng; đúng thì nổ chùm cùng màu, đúng 4 lần liền được bóng nổ. (4) Bóng chạm vạch mất 1 tim; hết 3 tim là hết ván. Không giới hạn giờ, trần hạ nhanh dần. (5) Gửi `.../complete` -> điểm, XP, từ bắn trượt.
- Thay thế: đổi đạn; tạm dừng; "Kết thúc" giữa ván vẫn được tính XP. Điểm kỷ lục chỉ lưu trên máy.
- Lỗi: dưới 50 từ phù hợp -> 409; "Chưa lưu được XP." có "Thử lại". Server chỉ tính tối đa 1 từ mỗi giây chơi.
- Nền tảng: web và iOS; Android không hiện ô vào game.
- Liên quan: `BP-04`, REQ-08; FR-104, 105, 107; BR-06 (code lấy thêm từ cao hơn 1 cấp), BR-07, BR-11.

### UC-17 XP game và thưởng ván đầu ngày
- Tác nhân: Hệ thống, cho `ROLE-02`. Tiền điều kiện: một ván một người hoặc trận đấu kết thúc.
- Luồng chính: (1) Server tính XP của ván theo cấu hình (UC-27). (2) Cắt theo trần XP game mỗi ngày (mặc định 20, dùng chung mọi game). (3) Nếu là ván đủ điều kiện đầu tiên trong ngày (giờ Việt Nam) thì thưởng thêm (mặc định 5 XP, mặc định ngoài trần). (4) Màn kết quả hiện "+n XP", thưởng và "x/y XP game hôm nay"; tổng XP cập nhật.
- Mặc định: Ghép chữ, Tìm từ 1 XP mỗi từ; Lật thẻ 1 XP mỗi 3 cặp, tối đa 6; Bắn chữ 1 XP mỗi từ, tối đa 8; đấu 1 XP mỗi điểm.
- Thay thế: đạt trần -> "Hôm nay bạn đã đạt trần XP từ game, vẫn chơi tiếp được." Đã nhận thưởng -> "Đã nhận thưởng ván đầu hôm nay".
- Lỗi: ván quá nhanh hoặc chưa xong -> 0 XP; trận huỷ hoặc người bỏ trận -> 0 XP; cấu hình trong DB hỏng -> dùng mặc định.
- Hậu điều kiện: XP cộng đúng một lần cho mỗi ván.
- Ghi chú: ngày của trần tính theo múi giờ máy (game một người) hoặc giờ Việt Nam (đấu).
- Liên quan: REQ-08; FR-106, 132; BR-07.

### UC-18 Tạo phòng đấu
- Tác nhân: `ROLE-02`. Tiền điều kiện: đã đăng nhập; công tắc đấu của game đang bật.
- Luồng chính: (1) Ở Ghép chữ, Lật thẻ hoặc Tìm từ bấm "⚔️ Rủ bạn so tài". (2) Chọn chủ đề (Ghép chữ thêm số từ 10/15/20), "Tạo phòng". (3) `POST /games/duel/rooms` -> mã 6 ký tự; màn "Phòng chờ". (4) Gửi "Mã phòng" hoặc "Sao chép link mời". (5) Web lấy ticket dùng một lần (`/ticket`, sống 60 giây) và nối Socket.IO `/duel`.
- Thay thế: đang ở phòng chờ khác thì tự rời phòng cũ.
- Lỗi: game tắt (`GAME_DISABLED`, hoặc không hiện nút); không đủ từ (`NOT_ENOUGH_WORDS`); đang có trận chạy (`ALREADY_IN_ROOM`).
- Hậu điều kiện: phòng `waiting`, tự hết hạn sau 10 phút không bắt đầu.
- Liên quan: `BP-05`, REQ-09; FR-110..113; BR-08.

### UC-19 Vào phòng đấu
- Tác nhân: `ROLE-02` (người được mời). Tiền điều kiện: có mã hoặc link.
- Luồng chính: (1) Mở link (chưa đăng nhập thì đăng nhập rồi quay lại đúng phòng) hoặc gõ mã, bấm "Vào". (2) `POST /games/duel/rooms/join`. (3) Bấm "Sẵn sàng". (4) Chủ phòng bấm "Bắt đầu".
- Thay thế: mã của game khác -> mở đúng game đó. "Bỏ sẵn sàng".
- Lỗi: mã sai, phòng đóng, hết hạn hoặc bị chặn -> không tìm thấy phòng; phòng đủ 2 người (`ROOM_FULL`); quá 10 mã sai mỗi phút -> 429; game tắt.
- Hậu điều kiện: đủ 2 người; bấm "Bắt đầu" thì đếm ngược 3 giây.
- Liên quan: `BP-05`; FR-110, 112; BR-08.

### UC-20 Chơi trận đấu
- Tác nhân: 2 `ROLE-02`. Tiền điều kiện: cả hai đang kết nối, khách đã sẵn sàng.
- Luồng chính theo game (server giữ luật và đồng hồ):
  - Ghép chữ: cùng từ, cùng lúc, 30 giây mỗi từ, mỗi từ nộp 1 lần, 2 gợi ý mỗi trận. Nhiều từ đúng thắng; bằng thì tổng thời gian đúng ít hơn thắng.
  - Lật thẻ: chung bàn 8 cặp, lật theo lượt 15 giây, trúng được lật tiếp. Nhiều cặp thắng; bằng là hoà. Trận dừng sau 6 lượt liền không ai lật.
  - Tìm từ: chung bảng, 120 giây, ai khoanh trước lấy từ. Nhiều từ thắng; bằng thì người đạt số đó trước thắng.
- Sau trận: kết quả, XP (UC-17); "Đấu lại" (cả hai đồng ý thì vào trận mới); "Báo cáo hoặc chặn".
- Thay thế: "Rời trận" giữa trận -> xử thua, không XP; chưa ai chơi nước nào thì huỷ trận.
- Lỗi: nước đi trễ (`TOO_LATE`), sai lượt, từ đã bị lấy, gửi quá nhanh (`RATE_LIMITED`).
- Hậu điều kiện: lưu lịch sử trận, điểm, XP; từ đã gặp được ghi nhận.
- Liên quan: `BP-05`, REQ-09; FR-113..115; BR-08, BR-07.

### UC-21 Kết nối lại khi đấu
- Tác nhân: `ROLE-02`. Tiền điều kiện: đang ở phòng hoặc trận, kết nối đứt.
- Luồng chính: (1) Giao diện báo "Mất kết nối. Đang nối lại…", đồng hồ vẫn chạy. (2) Client xin ticket mới, nối lại trong 30 giây. (3) Server gửi trạng thái hiện tại; chơi tiếp.
- Thay thế: mở ở tab hoặc máy khác -> kết nối mới thay kết nối cũ, có thể giành lại. Mobile nhớ phòng để vào lại sau khi đóng app. Web nhớ mã phòng gần nhất và gợi ý khi báo đang ở phòng khác. Server khởi động lại -> dựng lại phòng từ DB.
- Lỗi: quá 30 giây -> mất chỗ; người ở lại thắng, trừ khi không ai chơi nước nào hoặc lỗi không của người chơi (cả hai mất kết nối, máy chủ rớt) thì huỷ trận. Riêng Tìm từ: nếu hạn nối lại vượt quá giờ trận thì tính điểm bình thường. Công tắc đấu bị tắt -> "Chế độ đấu đôi vừa tạm đóng. Bạn quay lại sau nhé."
- Hậu điều kiện: trận tiếp tục, hoặc kết thúc theo luật trên.
- Liên quan: `BP-05`; FR-111; BR-08.

### UC-22 Học phát âm với bảng IPA
- Tác nhân: `ROLE-02` (mobile: cả `ROLE-01`). Tiền điều kiện: vào từ ô "Phát âm" ở Trang chủ (`/phat-am`).
- Luồng chính: (1) Xem "Bảng IPA" 41 âm giọng Mỹ, chia nhóm. (2) Bấm một âm: nghe, xem hình cắt miệng chuyển động, đọc các bước và mẹo. (3) "▶ Nghe và xem", chọn tốc độ, bấm từ ví dụ để nghe.
- Thay thế: tắt chuyển động -> hình đứng yên ở tư thế chính. Đã tắt âm thanh trong Cài đặt thì bấm vẫn phát (xem mục 5).
- Lỗi: không phát được file từ ví dụ -> dùng giọng đọc của trình duyệt; file âm lỗi thì chỉ có hình.
- Hậu điều kiện: không lưu dữ liệu, không XP.
- Liên quan: REQ-10; FR-120..122.

### UC-23 Quản trị kho từ
- Tác nhân: `ROLE-03`, `ROLE-04`, `ROLE-05`. Tiền điều kiện: `vocab.read` (xem), `vocab.edit` (thêm, sửa, gửi duyệt), `vocab.publish` (xuất bản, ẩn, sửa từ đang đăng).
- Luồng chính: (1) "Kho từ cho game" (`/admin/vocab`): tìm, lọc, xem số từ đang đăng theo cấp. (2) "Thêm từ" (từ, nghĩa, câu ví dụ, IPA, loại từ, cấp, chủ đề) -> nháp. (3) "Gửi duyệt". (4) "Xuất bản" -> game dùng được. (5) Có thể thao tác nhiều từ một lượt.
- Thay thế: nhập file CSV ở `/admin/vocab/import` (có file mẫu, xem trước: mới, đã có, trùng trong file, lỗi) -> tạo từ nháp. "Ẩn khỏi game" đưa từ về nháp. Sửa từ đang đăng thì vẫn đăng, ghi người rà.
- Lỗi: trùng từ -> 409 "Từ này đã có."; thiếu loại từ, cấp hoặc chủ đề khi xuất bản; người khác vừa sửa -> 409; thiếu quyền -> 403.
- Hậu điều kiện: từ đổi trạng thái; ghi nhật ký.
- Liên quan: `BP-06`; FR-130; BR-05, BR-06.

### UC-24 Nhập và xuất bài bằng JSON
- Tác nhân: `ROLE-03`/`ROLE-05` (`lesson.edit` để nhập, `lesson.read_draft` để xuất).
- Luồng nhập: (1) `/admin/lessons/import`, thả file JSON (có "Tải file mẫu"), có thể chọn khoá và nhóm. (2) Xem trước từng bài: mới, thay đổi, giống hệt, đang có nháp, đã lưu trữ, lỗi. (3) Nhập -> mỗi bài thành bản nháp.
- Luồng xuất: (1) Ở "Tất cả bài học" chọn bài. (2) Chọn "Bản đang xuất bản" hoặc "Bản mới nhất" (gồm nháp). (3) Tải file JSON.
- Thay thế: bài mới được xếp vào nhóm đã chọn; bài đã có giữ nguyên chỗ.
- Lỗi: sai schema; bài lưu trữ, đang có nháp hoặc giống hệt -> không nhập; bài đổi sau khi xem trước -> 409; bài chưa từng xuất bản bị bỏ qua khi xuất bản đang đăng.
- Hậu điều kiện: chỉ tạo nháp, vẫn phải duyệt (UC-28); ghi nhật ký cả nhập và xuất.
- Liên quan: REQ-11; FR-79; BR-10.

### UC-25 Quản trị bộ thẻ từ
- Tác nhân: `ROLE-03`, `ROLE-04`, `ROLE-05` (quyền `vocab.*`).
- Luồng chính: (1) "Bộ thẻ từ" (`/admin/course`). (2) "Thêm bộ từ", "Thêm bài", soạn thẻ (từ, nghĩa, loại từ, IPA, 1..3 ví dụ), đổi thứ tự. (3) Lưu nháp, "Gửi duyệt". (4) Xuất bản từng bài hoặc "Xuất bản cả bộ".
- Thay thế: nhập file JSON (mỗi file một bộ, xem trước tạo/cập nhật/không đổi; có thể chọn khoá và nhóm); "Tải JSON" để xuất; "Ẩn" bài đang đăng. Bài ẩn không được xuất bản lại theo cả bộ.
- Lỗi: bộ mới thiếu trình độ khi không chọn nhóm; số bài trùng với bộ thẻ của nhóm; "Bài này vừa được người khác sửa."; sai định dạng.
- Hậu điều kiện: học viên thấy bản đã xuất bản, chỉ với bộ có cấp CEFR.
- Liên quan: `BP-06`, REQ-07, REQ-11; FR-93, 94; BR-09, BR-10.

### UC-26 Quản trị khoá, nhóm, thang trình độ, chủ đề
- Tác nhân: người có `program.manage`; xếp bài cần thêm quyền sửa (bài nháp) hoặc xuất bản (bài đang đăng).
- Luồng chính: (1) "Khoá học" (`/admin/courses`) -> "Tạo khoá": mã, tên, mô tả, thang, trạng thái "Đang soạn"/"Đang mở"/"Ẩn". (2) "Nhóm và cài đặt": thêm nhóm (hoặc "Lấy nhóm từ mẫu"). (3) "Nội dung": xếp bài học, bài thẻ vào nhóm và trình độ, đổi thứ tự. (4) "Thang trình độ" (`/admin/config/levels`) và "Chủ đề từ" (`/admin/config/topics`).
- Thay thế: một bài đặt ở nhiều khoá, mỗi khoá một chỗ.
- Lỗi: mã khoá trùng; xoá khoá hệ thống, khoá còn bài, nhóm còn bài, mức đang dùng, chủ đề đang có từ -> bị từ chối; không bỏ được nhóm gốc của bài thẻ; "Người khác vừa sửa, hãy tải lại trang".
- Hậu điều kiện: đổi vị trí có hiệu lực ngay trên ba tab lộ trình. Khoá mới ngoài "Ngữ pháp", "CEFR", "IELTS" chưa hiện cho học viên.
- Liên quan: `BP-07`, REQ-12; FR-08, 131; BR-09.

### UC-27 Cấu hình XP game và kiểu thẻ game
- Tác nhân: `xp.manage` (XP game), `game.manage` (kiểu thẻ). Tiền điều kiện: đã đăng nhập admin.
- Luồng chính: (1) `/admin/xp/games` ("XP trò chơi"): sửa trần ngày, thưởng ván đầu và việc có tính vào trần, cách tính và số XP từng game (một người, đấu). (2) "Lưu XP trò chơi". (3) "Kiểu thẻ game" (`/admin/games`): chọn kiểu màn Lật thẻ.
- Lỗi: giá trị ngoài 0..1000 -> không lưu gì; "Có người vừa sửa XP trò chơi." (409).
- Hậu điều kiện: XP mới áp dụng cho ván kết thúc sau đó (bộ nhớ đệm tối đa 30 giây giữa các tiến trình); kiểu thẻ áp dụng từ ván mới, cả web và app; ghi nhật ký.
- Liên quan: `BP-07`; FR-132; BR-07.

### UC-28 Duyệt an toàn và xuất bản
- Tác nhân: `ROLE-04`, `ROLE-05`. Tiền điều kiện: có bản `in_review`.
- Luồng chính (bài học): (1) Mở bản chờ duyệt, xem trước. (2) "Xuất bản" kèm `rowVersion` đã thấy. (3) Server kiểm lại nội dung, ít nhất một mức có câu. (4) "Đã xuất bản. Học viên thấy ngay."
- Thay thế: khôi phục một bản cũ (`superseded`) tạo phiên bản mới, không cần duyệt lại; lưu trữ bài (`lesson.archive`) ẩn khỏi lộ trình. Sửa lại bản đang chờ duyệt đưa nó về `draft`.
- Lỗi: bản còn `draft` -> "Cần gửi duyệt trước khi xuất bản"; bản đã đổi -> 409; thiếu quyền -> 403.
- Khác biệt: từ trong kho và bài thẻ cho phép người có `vocab.publish` xuất bản thẳng từ nháp. Với bài học, code không cấm người viết tự xuất bản nếu họ có cả hai quyền.
- Hậu điều kiện: bản mới phục vụ học viên; ghi nhật ký.
- Liên quan: `BP-06`, REQ-04, REQ-05; FR-71..73; BR-05.

## 4. Quy tắc nghiệp vụ
Quy tắc gốc là `BR-01..11` (BRD 5.2); bảng `BRL` dưới đây là mã cũ, giữ để truy vết.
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

## 5. Chỗ BRD/SRS lệch với code
| # | Tài liệu ghi | Code thực tế |
|---|---|---|
| 1 | SRS FR-60, 4.1: 9 quyền; `Q-S02` chưa rõ quyền từ vựng, khoá học | 14 quyền (mục 1) |
| 2 | SRS 4.2, API-10: cấu hình game dùng `xp.manage` | Kiểu thẻ Lật thẻ dùng `game.manage` |
| 3 | BRD BR-05: người viết không tự duyệt; chỉ xuất bản bản đã gửi duyệt | Không kiểm tác giả; từ và bài thẻ xuất bản được từ nháp |
| 4 | BRD BR-06: chỉ lấy từ cấp bằng hoặc thấp hơn | Bắn chữ lấy đến cao hơn 1 cấp; game khác nới lên 1 cấp khi thiếu từ |
| 5 | SRS FR-107, BRD MOD-06: mọi game có trên mobile | Bắn chữ mobile chỉ bật cho iOS |
| 6 | SRS FR-122: IPA tôn trọng công tắc âm thanh | Tắt âm thanh thì bấm vẫn phát, ở âm lượng đầy |
| 7 | BRD REQ-11, SRS FR-130: nhập/xuất từ bằng JSON | Kho từ chỉ nhập CSV, không xuất |
| 8 | SRS FR-50: khách chỉ mở `/welcome`, `/privacy`, `/admin/login` | Thêm `/data-sources` |
| 9 | BRD REQ-12: tạo khoá mới (ví dụ TOEIC) | Tạo được ở admin; học viên chỉ xem được ba khoá hệ thống |

