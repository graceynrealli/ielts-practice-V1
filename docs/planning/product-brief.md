# Product brief: IELTS Practice

Người viết: PM. Ngày: 2026-12-11. Trạng thái: **đề xuất, chờ grace chốt** (mục 9 liệt kê các điểm cần chốt).

## 1. Vấn đề và tầm nhìn
Người Việt trình độ thấp muốn học tiếng Anh và hướng tới IELTS thường vấp ba chỗ: tài liệu giải thích bằng tiếng Anh nên khó hiểu, bài tập không có phản hồi tức thì, và không biết học gì trước, học gì sau.

Tầm nhìn: **một app giải thích ngữ pháp bằng tiếng Việt, ví dụ bằng tiếng Anh, bắt học viên làm bài ngay và biết ngay đúng sai vì sao, đi theo một lộ trình rõ từ A1 tới IELTS.** Học được trên điện thoại 10 đến 15 phút mỗi lần.

## 2. Người dùng
**Người học chính ("Minh"):** 18 đến 35 tuổi, trình độ A1 đến A2, học tiếng Anh để đi làm hoặc du học, hướng tới IELTS 5.0 đến 6.5 về sau. Học chủ yếu trên điện thoại, vào buổi tối, 10 đến 15 phút. Không muốn tạo tài khoản trước khi biết app có ích không.

| Vai trò | Làm được gì |
|---|---|
| Khách (chưa đăng nhập) | Xem lộ trình, đọc bài, làm bài tập. Tiến độ lưu trên máy. |
| Người dùng đã đăng nhập (Google) | Mọi thứ của khách, cộng tiến độ và lịch sử làm bài lưu trên server, dùng được trên nhiều thiết bị. |
| Quản trị nội dung (grace, agent content) | Soạn và sửa bài trong repo (`content/lessons/*.json`), không có màn quản trị trong MVP. |

Không có vai trò giáo viên, lớp học hay thanh toán trong kế hoạch này.

## 3. Nguyên tắc sản phẩm
1. Tiếng Việt cho lời giải thích, tiếng Anh cho ví dụ và câu hỏi.
2. Không bắt đăng nhập mới được học. Đăng nhập chỉ để giữ tiến độ.
3. Mỗi bài là một phiên ngắn: đọc, làm bài từ dễ đến khó, thấy điểm và lỗi.
4. Phản hồi tức thì và luôn có lời giải thích cho câu sai.
5. Lỗi người Việt hay mắc được nêu thẳng trong bài.
6. Nội dung là dữ liệu có cấu trúc (JSON), một nguồn cho web và mobile.

## 4. Hiện trạng (đã kiểm chứng trong repo)
| Hạng mục | Có gì | Nơi xem |
|---|---|---|
| Schema bài học | 4 loại khối nội dung, 6 loại bài tập (`choice`, `fill`, `fix`, `order`, `translate`, `open`) | `packages/shared/src/lesson.ts` |
| Chấm chữ gõ | `isTextAnswerCorrect` (không phân biệt hoa thường, bỏ dấu câu) | `packages/shared/src/grading.ts` |
| API | `POST /auth/google`, `POST /auth/refresh`, `GET /roadmap?track=`, `GET /lessons/:slug`, `GET /me/progress`, `PUT /me/progress/:lessonId`, `POST /me/attempts` | `apps/api/src/auth/auth.controller.ts`, `lessons/lessons.controller.ts`, `me/me.controller.ts` |
| Dữ liệu | `users`, `progress`, `attempts`, `refresh_tokens` | `apps/api/prisma/schema.prisma` |
| Nội dung | 1 bài đã chuyển (`a1-05-so-huu`), 13 bài còn ở HTML cũ | `content/lessons/`, `content/legacy-html/` |
| Web | Chỉ trang chủ. Màn Lộ trình, trang bài, mock auth nằm trong PR #7 (chưa merge) | `apps/web/app/page.tsx`, nhánh `claude/feature/feat-003-roadmap-web-mock-auth` |
| Mobile | Chỉ có README, chưa có code | `apps/mobile/README.md` |

## 5. Khoảng trống so với tầm nhìn
1. **Chưa có luyện tập và chấm bài** ở web/mobile (schema và hàm chấm có, giao diện chưa).
2. **Chưa có đăng nhập thật.** Chỉ có mock (PR #7), token mock lưu localStorage (không an toàn cho bản thật).
3. **Chỉ 1 trong 14 bài** dùng được. Bài cũ có hai dạng bài tập chưa có trong schema: `tap` (chạm vào từ đúng trong câu) và `para` (điền cả đoạn văn). Xem FEAT-006.
4. **Ba tab Lộ trình chưa khác nhau:** CEFR và Ngữ pháp cùng hiện một danh sách; IELTS rỗng; B1 đến C2 chưa có bài (PR #7 ghi nhận). Xem FEAT-008.
5. **Chưa có màn tổng hợp tiến độ**, "Học tiếp", lịch sử làm bài.
6. **Chưa có mobile.**
7. Lớp gọi API nằm trong `apps/web/lib/api.ts` (PR #7), chưa ở `packages/shared` như kiến trúc dự kiến, nên mobile chưa dùng lại được. Xem FEAT-009.

## 6. Phạm vi MVP (đã chốt: web và mobile song song)
MVP = người học Việt học được **14 bài ngữ pháp A1 đến A2** trên **web và mobile**, làm bài có chấm điểm, đăng nhập Google, giữ tiến độ.

| Feature | Trong MVP |
|---|---|
| FEAT-008 Mô hình lộ trình 3 tab | Có |
| FEAT-006 Chuyển 13 bài cũ | Có |
| FEAT-004 Luyện tập và chấm bài | Có |
| FEAT-005 Đăng nhập Google | Có |
| FEAT-007 Tiến độ, "Của tôi" | Có |
| FEAT-009 Mobile Expo | Có (chạy được qua Expo Go / bản thử nội bộ; **chưa đưa lên App Store / Google Play**) |

**Ngoài MVP:** ôn tập lỗi sai (010), nội dung IELTS (011), kiểm tra đầu vào (012), nội dung B1 đến C2, chấm tự luận bằng AI, nghe và nói, thanh toán, bảng xếp hạng, thông báo đẩy, chế độ ngoại tuyến đầy đủ.

## 7. Roadmap
| Giai đoạn | Mục tiêu | Feature | Tiêu chí xong giai đoạn |
|---|---|---|---|
| 0. Nền tảng (xong) | Monorepo, API, schema, bài mẫu | 001, 002 | Đã merge |
| 1. MVP web + mobile | Học trọn 14 bài, có tiến độ | 003 (PR #7), 004, 005, 006, 007, 008, 009 | Một người học mới: mở app, học bài, làm bài, đăng nhập, mở lại trên thiết bị khác thấy tiến độ |
| 2. Giữ chân và IELTS | Học lại đúng chỗ sai, tab IELTS có bài | 010, 011 | Có sổ lỗi sai; tab IELTS có ít nhất 8 bài |
| 3. Cá nhân hóa | Biết bắt đầu từ đâu | 012, nội dung B1 | Người mới làm kiểm tra đầu vào và được gợi ý bài đầu |
| 4. Mở rộng (chưa lập kế hoạch) | B2 đến C2, nghe/nói, AI chấm viết, phát hành store | — | Lập kế hoạch riêng khi có dữ liệu người dùng |

## 8. Thước đo thành công (MVP)
Chưa dùng công cụ phân tích bên ngoài. Đo từ bảng `progress` và `attempts` (đủ cho MVP):
- Số bài hoàn thành mỗi người dùng đã đăng nhập mỗi tuần.
- Tỷ lệ người dùng làm tiếp bài thứ hai sau bài đầu.
- Tỷ lệ quay lại sau 7 ngày (có `attempts.created_at` ở ngày thứ 7 đến 10).
- Điểm trung bình theo bài, để phát hiện bài khó hoặc đáp án sai.
Khi cần phân tích hành vi khách (chưa đăng nhập), thêm sau bằng một quyết định riêng (ADR) vì liên quan quyền riêng tư.

## 9. Điểm cần grace chốt
Mặc định ghi sẵn trong spec; grace không phản hồi thì agent làm theo mặc định.

| # | Câu hỏi | Mặc định PM | Ảnh hưởng nếu đổi |
|---|---|---|---|
| Q1 | Tab **CEFR** khác tab **Ngữ pháp** thế nào? | MVP: cùng danh sách bài, nhóm theo A1 đến C2. Sau này CEFR thêm từ vựng/kỹ năng, Ngữ pháp nhóm theo chủ điểm. | FEAT-008 |
| Q2 | Khi nào một bài là "Hoàn thành"? | Khi đã trả lời mọi câu chấm được. Điểm là % câu đúng. Điểm cao nhất được giữ. | FEAT-004 |
| Q3 | Bài tập `open` và `translate` chấm thế nào khi chưa có AI? | `open`: người học tự đối chiếu mẫu và gợi ý chấm, không tính điểm. `translate`: khớp đáp án chấp nhận thì đúng; không khớp thì xem câu mẫu và tự đánh giá. | FEAT-004, 011 |
| Q4 | Xếp 14 bài vào trình độ nào? | A1: bài 04, 05, 06, 09, 10, 11, 12, 15, 16, 17, 18. A2: bài 13, 14, 19. | FEAT-006 |
| Q5 | Dữ liệu của khách (chưa đăng nhập) có được đẩy lên server không? | Không. Chỉ lưu trên máy; khi đăng nhập thì gộp tiến độ lên tài khoản. | FEAT-005 |
| Q6 | Có đưa app lên App Store / Google Play trong MVP không? | Không. MVP chạy bằng Expo Go và bản thử nội bộ. Lên store cần tài khoản (Apple 99 USD/năm, Google 25 USD), trang chính sách riêng tư, xóa tài khoản. | FEAT-009 |
| Q7 | Chuỗi ngày học (streak) có làm trong MVP không? | Làm ở việc cuối của FEAT-007, bỏ được nếu trễ. | FEAT-007 |

## 10. Yêu cầu phi chức năng (áp dụng mọi feature)
- **Dễ tiếp cận:** tương phản chữ đủ rõ, điều khiển bàn phím được trên web, nút chạm tối thiểu 44 px trên mobile, không chỉ dùng màu để báo đúng/sai.
- **Hiệu năng:** trang bài học tải xong nội dung chính trong 2 giây trên mạng 4G trung bình; bài học là trang công khai, hiển thị phía server để tìm kiếm thấy.
- **Riêng tư:** chỉ lưu email và tên từ Google. Không lưu mật khẩu. Token không để trong localStorage ở bản thật.
- **Độ tin cậy:** API lỗi không làm mất bài đang làm; kết quả chờ gửi lại khi có mạng (FEAT-004).
- **Nội dung đúng:** mỗi đáp án và ví dụ được `reviewer` kiểm từng câu trước khi merge (skill `new-lesson`).

## 11. Rủi ro
| Rủi ro | Mức | Giảm thiểu |
|---|---|---|
| Làm hai nền tảng song song với một người duyệt PR gây nghẽn | Cao | Chốt hợp đồng API trước (wave 1), web và mobile dùng chung `packages/shared`; mỗi PR nhỏ; xem `ke-hoach-thuc-thi.md` |
| Chuyển 13 bài HTML dễ sai đáp án | Trung bình | Chuyển từng đợt 3 đến 4 bài, reviewer kiểm từng câu, test kiểm schema mọi file |
| Dạng bài cũ (`tap`, `para`) không có trong schema | Trung bình | Việc T006-1 mở rộng schema trước khi chuyển |
| Đăng nhập Google cần cấu hình OAuth client (web, Android, iOS) do grace làm | Trung bình | `docs/setup-google-oauth.md`; mock vẫn chạy trong dev; việc FE chia hai nửa (nút và luồng) để không chặn |
| Chưa có nội dung B1 đến C2 và IELTS nên tab trống | Thấp (MVP) | Trạng thái rỗng có thông báo (FEAT-008); lập kế hoạch nội dung ở giai đoạn 2 và 3 |
| Chi phí vận hành API/DB khi có người dùng thật | Thấp | Theo ADR 0001 (5 đến 40 USD/tháng) |
