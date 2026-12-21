# BRD: Business Requirements Document - IELTS Practice

Phiên bản 1.0, 2026-12-21. Chủ sản phẩm: grace. Trạng thái: **bản nháp chờ grace duyệt**. Nguồn: `docs/planning/product-brief.md`, `00-yeu-cau-goc.md`, các spec FEAT-004 đến FEAT-017, ADR 0001 đến 0003.

## 1. Tóm tắt
IELTS Practice là app (web và mobile) giúp **người Việt trình độ thấp** học ngữ pháp tiếng Anh theo lộ trình từ A1 hướng tới IELTS. Lời giải thích bằng tiếng Việt, ví dụ bằng tiếng Anh. Mỗi bài có phần lý thuyết ngắn rồi bài tập chấm ngay, chia ba mức Dễ, Vừa, Khó, có điểm XP và chuỗi ngày học theo kiểu Duolingo để giữ động lực.

## 2. Bối cảnh và vấn đề
Người học Việt trình độ thấp thường gặp ba trở ngại:
1. Tài liệu giải thích bằng tiếng Anh nên khó hiểu.
2. Bài tập không phản hồi tức thì, không biết sai vì sao.
3. Không biết học gì trước, học gì sau.

Repo đã có 14 bài HTML tương tác cũ (tiến độ lưu `localStorage`, không đồng bộ, khó mở rộng). App thay thế chúng bằng một hệ thống có dữ liệu chuẩn, đăng nhập, lưu tiến độ trên server, và công cụ soạn bài.

## 3. Mục tiêu nghiệp vụ
| Mã | Mục tiêu | Cách biết đã đạt |
|---|---|---|
| BR-01 | Học viên hiểu ngữ pháp nhờ giải thích tiếng Việt và ví dụ tiếng Anh | Mọi bài có lý thuyết tiếng Việt, ví dụ có dịch, lỗi người Việt hay mắc (kiểm khi duyệt bài) |
| BR-02 | Học viên làm bài và biết đúng sai ngay, kèm lời giải thích | Mọi câu chấm được có `explanation`; kết quả hiện ngay sau câu |
| BR-03 | Có lộ trình rõ từ A1 đến C2 | Lộ trình chia 6 trình độ, 3 tab (Ngữ pháp, CEFR, IELTS) |
| BR-04 | Giữ chân học viên bằng cơ chế tiến bộ nhìn thấy được | XP theo mức, chuỗi ngày học, màn "Của tôi" |
| BR-05 | Học viên dùng được trên điện thoại 10 đến 15 phút mỗi lần | Giao diện mobile web và app Expo; bài chia mức ngắn |
| BR-06 | Người soạn nội dung cập nhật bài **không cần lập trình hay deploy lại** | Trang `/admin`: soạn, duyệt, xuất bản có hiệu lực ngay |
| BR-07 | Chi phí vận hành thấp ở giai đoạn đầu | Dùng gói miễn phí hoặc 5 đến 40 USD/tháng (ADR 0001) |
| BR-08 | Bảo vệ dữ liệu cá nhân tối thiểu | Chỉ lưu email, tên; không lưu mật khẩu của học viên |

## 4. Các bên liên quan
| Bên | Vai trò | Quan tâm |
|---|---|---|
| grace | Chủ sản phẩm, duyệt phạm vi, người duy nhất duyệt PR và cấu hình hạ tầng | Sản phẩm chạy, nội dung đúng, chi phí thấp |
| Học viên ("Minh") | 18 đến 35 tuổi, A1 đến A2, học trên điện thoại buổi tối | Dễ hiểu, không rườm rà, thấy tiến bộ |
| Biên tập / Duyệt bài / Quản trị | Người có quyền trong `/admin` | Soạn và xuất bản nhanh, không làm hỏng bài đang chạy |
| Agent AI (pm, tech-lead, frontend, backend, content, reviewer) | Làm việc theo `tasks.md` | Hợp đồng rõ, tiêu chí kiểm chứng được |

## 5. Phạm vi
### Trong phạm vi (đã có trong code)
- Lộ trình 3 tab, 6 trình độ A1 đến C2; 40 bài ngữ pháp (A1: 16, A2: 11, B1: 10, B2: 1, C1: 1, C2: 1).
- Trang bài: lý thuyết, chọn mức Dễ/Vừa/Khó, luyện tập 7 dạng bài, chấm tức thì, giới hạn thời gian mỗi câu, làm lại câu sai.
- XP theo mức, cấu hình được ở trang admin; chuỗi ngày học; trang "Của tôi".
- Cổng đăng nhập web (kiểu Duolingo), đăng nhập Google, gộp tiến độ khách khi đăng nhập; âm thanh và trang Cài đặt.
- CMS bài học với phân quyền (RBAC), duyệt, xuất bản, nhật ký thao tác; đăng nhập quản trị bằng tên và mật khẩu.
- Web (Next.js, Vercel), API (NestJS, PostgreSQL), mobile (Expo, chưa kiểm trên máy thật).

### Ngoài phạm vi (chủ ý chưa làm)
Đưa app lên App Store/Google Play; thanh toán; bảng xếp hạng, giải đấu, nhiệm vụ, gem; "tim" (hearts); chấm tự luận bằng AI; nghe và nói; thông báo đẩy; chế độ ngoại tuyến đầy đủ; analytics hành vi; vai trò giáo viên và lớp học.

### Đã lên kế hoạch nhưng chưa làm
Ôn tập lỗi sai (FEAT-010); nội dung IELTS cho tab IELTS (FEAT-011); kiểm tra đầu vào (FEAT-012); bài B1 đến C2 còn lại; cấu hình âm thanh và lời cổ vũ ở admin; XP lặp lại, mục tiêu ngày, đóng băng chuỗi (FEAT-015); mobile cho cổng đăng nhập, âm thanh, Cài đặt; phân trang admin và bảng cấp độ/lộ trình (FEAT-017).

## 6. Yêu cầu nghiệp vụ cấp cao
| Mã | Yêu cầu | Chi tiết |
|---|---|---|
| BR-A | Học không cần hiểu tiếng Anh nhiều: giải thích tiếng Việt | SRS FR-20 đến FR-23 |
| BR-B | Đạt một mức thì được thưởng XP một lần, người có quyền chỉnh điểm | SRS FR-40 đến FR-46 |
| BR-C | Tiến độ không mất khi đổi thiết bị | SRS FR-50 đến FR-56 |
| BR-D | Nội dung thay đổi được mà học viên không bị gián đoạn | SRS FR-70 đến FR-79 |
| BR-E | Chỉ người được cấp quyền mới sửa nội dung và cấu hình | SRS FR-60 đến FR-69 |

## 7. Giả định và ràng buộc
- Ràng buộc: ngân sách thấp; một người duyệt PR (grace); app web ưu tiên, mobile song song nhưng chưa phát hành store; hạ tầng miễn phí (Render + Neon) có độ trễ khởi động nguội.
- Ràng buộc kỹ thuật: stack theo ADR 0001; nội dung trong DB theo ADR 0003.
- **[Giả định]** Người dùng chính ở Việt Nam, múi giờ UTC+7; app chưa bản địa hóa ngôn ngữ giao diện khác ngoài tiếng Việt.
- **[Giả định]** Quy mô giai đoạn đầu dưới vài trăm người dùng đồng thời; chưa có số đo tải.

## 8. Rủi ro chính
| Rủi ro | Mức | Giảm thiểu |
|---|---|---|
| Đáp án hoặc ví dụ sai trong bài | Trung bình | Quy trình soạn, duyệt, xuất bản tách quyền; test schema và quy tắc nội dung; reviewer kiểm từng câu |
| API gói miễn phí ngủ khi không có truy cập, lần đầu chậm | Trung bình | Lịch `keepalive` gọi `/health/db`; cân nhắc gói trả phí khi có người dùng thật |
| Mobile chưa chạy thử trên máy thật | Trung bình | Kiểm tay trước khi nói là xong (test-plan mục 6) |
| Cấu hình OAuth Google, secret do grace làm | Trung bình | Hướng dẫn `docs/setup-google-oauth.md`, `docs/deploy.md` |
| Chưa có số đo người dùng | Thấp | Đo từ bảng `progress`, `attempts` trước; analytics là quyết định (ADR) riêng |
| Quyền riêng tư: dữ liệu khách và trẻ vị thành niên | Thấp | Khách chỉ lưu trên máy; trang `/privacy`; chỉ lưu email, tên |
| Nội dung IELTS và B2 đến C2 còn mỏng nên lộ trình có chỗ trống | Cao (về nội dung) | Kế hoạch `grammar-roadmap.md`; trạng thái "Đang soạn" |

## 9. Câu hỏi mở cho grace
1. Có cần **đăng ký bằng email và mật khẩu cho học viên** không? Hiện chưa có (chỉ Google). Nếu cần phải có ADR (bảo mật mật khẩu, quên mật khẩu, gửi email).
2. Mục tiêu đo lường ở BR mục 3 và SRS NFR có dùng làm tiêu chí nghiệm thu không, hay chỉ là hướng đi?
3. Khi nào đưa app lên store? (Đã chốt: không trong MVP.)
4. Mức độ ưu tiên giữa: bài IELTS (FEAT-011), ôn lỗi sai (FEAT-010), hoàn thiện mobile cho các tính năng kiểu Duolingo.

## 10. Phê duyệt
| Người | Quyết định | Ngày |
|---|---|---|
| grace | chờ duyệt | |

## 11. Phụ lục: chỉ số thành công, lộ trình, chi phí

### 11.1 Chỉ số thành công (đề xuất, chưa có mục tiêu số từ grace)
| Chỉ số | Cách đo | Nguồn | Mục tiêu |
|---|---|---|---|
| Bài hoàn thành mỗi học viên mỗi tuần | đếm `progress.status = completed` theo tuần | DB | **[Giả định]** chưa đặt |
| Tỷ lệ làm bài thứ hai sau bài đầu | người có >= 2 bài / người có >= 1 bài | `progress` | chưa đặt |
| Giữ chân ngày 7 | người có `attempts.created_at` ở ngày 7 đến 10 sau lần đầu | `attempts` | chưa đặt |
| Điểm trung bình theo bài | trung bình `attempts.score` theo `lesson_id` | `attempts` | phát hiện bài quá khó hoặc đáp án sai |
| XP phát ra theo mức | tổng `xp_awarded` theo `difficulty` | `level_progress` | kiểm cân bằng XP |
| Độ phủ nội dung | số bài theo trình độ | `lessons` | A1 đến A2 đủ; B1 đến C2 theo `grammar-roadmap.md` |

### 11.2 Độ phủ nội dung hiện có (40 bài)
| Trình độ | Số bài | Ghi chú |
|---|---|---|
| A1 | 16 | bài 01 đến 12 và 15 đến 18 |
| A2 | 11 | bài 13, 14 và 19 đến 27 |
| B1 | 10 | bài 28 đến 37 |
| B2 | 1 | bài 38 |
| C1 | 1 | bài 39 |
| C2 | 1 | bài 40 |
| IELTS (tab riêng) | 0 | chưa có |

### 11.3 Lộ trình sản phẩm (theo `product-brief.md` và các FEAT)
| Giai đoạn | Nội dung | Trạng thái |
|---|---|---|
| 0. Nền tảng | monorepo, schema, API | Xong |
| 1. MVP web + mobile | luyện tập, đăng nhập Google, tiến độ, lộ trình 3 tab, mobile | Xong về code; mobile chưa kiểm máy thật |
| 1b. Mở rộng đã làm | CMS và RBAC (FEAT-013), mức Dễ/Vừa/Khó và XP (FEAT-014), cổng đăng nhập, âm thanh, Cài đặt (FEAT-015 một phần), đăng nhập quản trị (FEAT-016), 40 bài ngữ pháp | Xong |
| 2. Giữ chân và IELTS | ôn lỗi sai (010), nội dung IELTS (011), phần còn lại của FEAT-015 (mobile, XP lặp lại, mục tiêu ngày, đóng băng chuỗi, cấu hình âm thanh), phân trang admin (017) | Chưa |
| 3. Cá nhân hóa | kiểm tra đầu vào (012), bài B1 đến C2 còn lại | Chưa |
| 4. Mở rộng | store, nghe/nói, AI chấm viết, thanh toán | Chưa lập kế hoạch |

### 11.4 Chi phí
| Hạng mục | Thử nghiệm | Có người dùng thật |
|---|---|---|
| Web (Vercel) | 0 (Hobby) | 0 đến 20 USD |
| API (Render/Fly.io) | 0 (Render free) | 5 đến 20 USD |
| Postgres (Neon/Fly) | 0 | 0 đến 20 USD |
| Google OAuth | 0 | 0 |
| Store (khi làm) | | Apple 99 USD/năm, Google 25 USD một lần |
| Công sức nội dung | do grace và agent | cần rà soát chéo bởi giáo viên **[Giả định]** |

### 11.5 Tiêu chí nghiệm thu ở cấp nghiệp vụ
1. Người mới mở web, đăng nhập Google, vào bài, làm một mức, thấy XP và chuỗi, mở lại trên thiết bị khác thấy tiến độ.
2. Người có vai trò Biên tập soạn một bài, Duyệt bài xuất bản, học viên thấy bài ngay mà không cần deploy.
3. Quản trị đổi XP, lần đạt kế tiếp dùng giá trị mới.
4. Không có đáp án sai nào được báo trong tuần đầu (theo phản hồi) **[Giả định]**.
