# IELTS Practice — TÀI LIỆU YÊU CẦU NGHIỆP VỤ (BRD)

> **Mục đích tài liệu:** Xác định và thống nhất bối cảnh, mục tiêu, phạm vi, quy trình nghiệp vụ và quy tắc cốt lõi của app IELTS Practice giữa grace (chủ sản phẩm) và đội thực thi. Sau khi grace duyệt, đây là cơ sở cho [SRS](srs.md) và các spec `docs/planning/features/FEAT-xx`.
>
> **Theo mẫu:** `BRD_Template_Standard_v2.1`. Mọi mục `[Mandatory]` của mẫu đều có mặt. Phần "BA GUIDE" của mẫu đã lược.
>
> **Quy ước thẻ trạng thái:** `[CONFIRMED]` Đã chốt · `[ASSUMPTION]` Giả định cần xác nhận · `[TBD]` Chưa xác định · `[OUT OF SCOPE]` Ngoài phạm vi · `[N/A]` Không áp dụng.
>
> **Quy ước mã định danh:** `BO` mục tiêu kinh doanh · `MOD` phân hệ · `FEAT` tính năng (mã thật trong `docs/planning/features`) · `ROLE` vai trò · `BP` quy trình · `REQ` yêu cầu nghiệp vụ · `BR` quy tắc nghiệp vụ · `CALC` công thức · `DATA` dữ liệu · `RPT` báo cáo · `NTF` thông báo · `INT` tích hợp · `NFR` phi chức năng · `BAC` nghiệm thu · `RSK` rủi ro · `Q` điểm mở · `DEC` quyết định.
>
> **Đổi mã so với bản 1.0 (2026-12-21):** `BR-01..08` (mục tiêu) nay là `BO-01..08`; `BR-A..E` nay là `REQ-01..05`; `BR-xx` dành cho quy tắc nghiệp vụ (mục 5.2). Bảng quy đổi ở mục 0.2. Khi tài liệu và code khác nhau, code đúng; hãy sửa tài liệu.

---

## 0. Thông tin tài liệu & Thuật ngữ

### 0.1. Thông tin chung
| Thuộc tính | Nội dung |
|---|---|
| **Tên dự án** | IELTS Practice (app web và mobile) |
| **Mã dự án** | `PRJ-01`; tính năng con mã `FEAT-001` đến `FEAT-038` ở `docs/planning/features` |
| **Loại hình triển khai** | `[x] Dự án mới` (đang mở rộng bằng tính năng mới) |
| **Nền tảng mục tiêu** | `[x] Web` · `[x] Mobile (iOS/Android)` (Expo, chưa phát hành store) · `[x] Enterprise / Backend` (API + PostgreSQL) |
| **Phiên bản / Trạng thái** | `v1.1` · **Draft / In Review** (chờ grace duyệt) |
| **Ngày cập nhật** | 02/01/2027 (trạng thái code: `main` tại PR #224) |
| **Người lập tài liệu** | Trợ lý AI theo yêu cầu của grace (vai trò BA/PM) |
| **Người phê duyệt** | grace (chủ sản phẩm) |
| **Tài liệu đầu vào tham chiếu** | `docs/planning/product-brief.md`, `00-yeu-cau-goc.md`, spec `FEAT-004` đến `FEAT-038`, ADR 0001 đến 0007, `CLAUDE.md`, code trên `main` |

### 0.2. Lịch sử phiên bản
| Phiên bản | Ngày | Người cập nhật | Nội dung thay đổi | Mục bị ảnh hưởng |
|---|---|---|---|---|
| `v1.0` | 21/12/2026 | AI (PR #96) | BRD đầu tiên, theo cấu trúc tự do | Toàn bộ |
| `v1.1` | 02/01/2027 | AI theo yêu cầu grace | Viết lại theo mẫu v2.1; cập nhật đến `main` (game, từ vựng, IPA, khoá học, admin mới). Quy đổi mã: `BR-01..08`→`BO-01..08`; `BR-A`→`REQ-01`, `BR-B`→`REQ-02`, `BR-C`→`REQ-03`, `BR-D`→`REQ-04`, `BR-E`→`REQ-05` | Toàn bộ; `traceability-matrix.md`, `test-plan.md` đổi mã theo |

### 0.3. Thuật ngữ
Bảng đầy đủ ở [glossary.md](glossary.md). Các từ mới từ FEAT-018 đến 038:
| Thuật ngữ | Định nghĩa theo ngữ cảnh nghiệp vụ |
|---|---|
| Mức (Dễ/Vừa/Khó) | Ba bộ bài tập của cùng một bài; đạt một mức thì nhận XP một lần |
| XP | Điểm thưởng học tập; cấu hình được ở `/admin` |
| Khoá học (program) | Một lộ trình học gồm nhóm và bài, soạn ở admin (ADR 0007). Ba khoá hệ thống: Ngữ pháp, CEFR, IELTS |
| Bộ thẻ từ / Khoá từ vựng | Tập thẻ từ (từ, nghĩa, ví dụ) học trước khi làm bài tập (FEAT-031) |
| Kho từ (vocab) | Bảng từ dùng cho các game, server chọn từ theo trình độ người chơi (ADR 0004) |
| Game | Bốn trò từ vựng một người: Lật thẻ, Ghép chữ, Tìm từ, Bắn chữ; ba trò có chế độ đấu online 2 người |
| Đấu online | Hai người đã đăng nhập chơi cùng một ván theo thời gian thực (ADR 0006) |
| IPA | Bảng ký hiệu phiên âm; trang Phát âm có âm thanh mẫu (FEAT-018) |
| CMS / RBAC | Soạn, duyệt, xuất bản nội dung ở `/admin` với vai trò và quyền |

---

## 1. Bối cảnh kinh doanh & Mục tiêu

### 1.1. Hiện trạng, Vấn đề & Trạng thái mục tiêu
- **Bối cảnh hiện tại (As-Is):** Trước app, nội dung là 14 bài HTML tương tác (`content/legacy-html`), tiến độ lưu `localStorage`, không đồng bộ, khó mở rộng. Nay app đã thay thế: 40 bài ngữ pháp trong DB, luyện tập, XP, đăng nhập Google, CMS, game từ vựng, khoá từ vựng CEFR, phát âm IPA; web trên Vercel, API trên Render, mobile Expo chưa kiểm trên máy thật.
- **Vấn đề / Điểm đau cần giải quyết:**
  1. Người Việt trình độ thấp khó hiểu tài liệu giải thích bằng tiếng Anh, nên bỏ học sớm.
  2. Bài tập không phản hồi tức thì, người học không biết sai vì sao.
  3. Không biết học gì trước, học gì sau; khó giữ thói quen học hằng ngày.
  4. Từ vựng và phát âm là chỗ yếu nhưng ngữ pháp thuần túy không giúp.
  5. Người soạn nội dung không thể cập nhật mà không nhờ lập trình viên.
- **Trạng thái mục tiêu (To-Be):** Người học mở app trên điện thoại, bấm một nút để học tiếp, được giải thích tiếng Việt, làm bài chấm ngay, nhận XP, ôn từ bằng game, nghe phát âm; tiến độ theo tài khoản, đổi máy không mất. Người soạn tạo và chỉnh bài, từ, khoá học ở `/admin`, có hiệu lực mà không cần deploy.

### 1.2. Mục tiêu kinh doanh (`BO-xx`)
Chưa có chỉ tiêu số nào do grace chốt; cột KPI dưới đây là **đề xuất** nên đều `[TBD]` cho đến khi grace đặt số (xem `Q-02`). Cách đo lấy từ bảng `progress`, `attempts`, `level_progress`.
| Mã | Mục tiêu kinh doanh | KPI / Target | Thời điểm đánh giá | Trạng thái |
|---|---|---|---|---|
| `BO-01` | Người học hiểu ngữ pháp nhờ giải thích tiếng Việt, ví dụ tiếng Anh | 100% bài có lý thuyết tiếng Việt, ví dụ có dịch (kiểm khi duyệt); mục tiêu số về hiểu bài: `[TBD]` | Mỗi lần duyệt bài | `[CONFIRMED]` (định tính) / `[TBD]` (số) |
| `BO-02` | Làm bài biết đúng sai ngay, kèm giải thích | 100% câu chấm được có `explanation` | Mỗi lần duyệt bài | `[CONFIRMED]` |
| `BO-03` | Lộ trình rõ từ A1 đến C2, có cả từ vựng và IELTS | 6 trình độ, 3 khoá hệ thống; số bài mục tiêu theo `grammar-roadmap.md` (hiện 40 bài) | Mỗi mốc phát hành | `[CONFIRMED]` |
| `BO-04` | Giữ chân học viên bằng tiến bộ nhìn thấy được và game ôn từ | Bài hoàn thành/tuần/người, giữ chân ngày 7, số ván game/tuần: chưa đặt số | Sau 1 tháng có người dùng thật | `[TBD]` |
| `BO-05` | Dùng tốt trên điện thoại, mỗi lần 10 đến 15 phút | Bố cục không vỡ ở 360 px; một mức bài hoặc một ván game dưới 5 phút `[ASSUMPTION]` | Mỗi lần phát hành | `[CONFIRMED]` (bố cục) / `[ASSUMPTION]` |
| `BO-06` | Người soạn cập nhật nội dung không cần lập trình hay deploy | Soạn, duyệt, xuất bản bài, từ, khoá học ở `/admin`, có hiệu lực ngay | Mỗi lần phát hành | `[CONFIRMED]` |
| `BO-07` | Chi phí vận hành thấp | 0 đến 40 USD/tháng (ADR 0001); chi phí thực tế chưa theo dõi | Hằng quý | `[CONFIRMED]` (trần) |
| `BO-08` | Bảo vệ dữ liệu cá nhân tối thiểu | Chỉ lưu email, tên; không lưu mật khẩu học viên; `/privacy` hoàn chỉnh | Trước khi có người dùng thật | `[CONFIRMED]` (nguyên tắc); `/privacy` còn nháp |

---

## 2. Phạm vi, Ràng buộc & Phụ thuộc

### 2.1. Phạm vi triển khai
- **Trong phạm vi (In Scope):** `[CONFIRMED]` (đã có trên `main` trừ khi ghi khác)
  - Lộ trình 3 khoá hệ thống, 6 trình độ A1 đến C2; 40 bài ngữ pháp (A1 16, A2 11, B1 10, B2 1, C1 1, C2 1).
  - Bài học: lý thuyết tiếng Việt, 3 mức Dễ/Vừa/Khó, 7 dạng bài tập, chấm ngay, giới hạn thời gian mỗi câu, làm lại câu sai.
  - XP theo mức, chuỗi ngày học, trang "Của tôi", cổng đăng nhập, Google Login, gộp tiến độ khách, âm thanh, Cài đặt.
  - Khoá từ vựng CEFR: học thẻ rồi làm bài tập (FEAT-031, 034, 035, 037). Dữ liệu gốc trong repo: `content/courses/cefr-a1-basic.json` (92 bài, 1.092 thẻ); kho từ game `content/vocab` (A1 308, A2 86 từ). Số liệu trên DB đang chạy: `[TBD]`.
  - Game từ vựng: Lật thẻ, Ghép chữ, Tìm từ, Bắn chữ (web; mobile đủ trên iOS, Bắn chữ chưa bật trên Android); cấu hình thưởng XP game và thưởng ván đầu ngày (FEAT-019, 021, 022, 032).
  - Đấu online 2 người: Ghép chữ, Lật thẻ, Tìm từ (FEAT-024, 029, 030; ADR 0006).
  - Phát âm và bảng IPA với âm thanh mẫu giọng Mỹ (FEAT-018).
  - CMS: soạn, duyệt an toàn, xuất bản, nhập/xuất JSON, quản trị từ vựng, khoá học và thang cấp độ, phân quyền, nhật ký (FEAT-013, 016, 017, 023, 027, 028, 038; ADR 0003, 0007).
  - Giao diện: Trang chủ và menu mới, menu "Của tôi", sửa Lộ trình và header mobile web (FEAT-025, 026, 033, 036).
- **Ngoài phạm vi (Out of Scope):** `[OUT OF SCOPE]`
  - Đưa app lên App Store/Google Play (không trong MVP).
  - Thanh toán; quảng cáo; mua gợi ý bằng tiền hay XP.
  - Bảng xếp hạng, giải đấu, nhiệm vụ, gem, "tim" trong bài học (lưu ý: Bắn chữ có 3 tim trong ván, FEAT-021).
  - Chấm tự luận bằng AI; luyện nghe và nói đầy đủ (chỉ có nghe mẫu phát âm).
  - Thông báo đẩy; chế độ offline đầy đủ; analytics hành vi.
  - Vai trò giáo viên và lớp học; ghép trận với người lạ, chat, xem trận, chia đội trong đấu online.
  - Game ngữ pháp và đấu với máy (grace loại ngày 2026-12-21).

### 2.2. Điểm chạm & Tác động hệ thống hiện tại
- **Điểm vào (Entry Point):** Lộ trình/Trang chủ cho bài và khoá từ; tab Game cho game; `/admin` cho soạn; `/phat-am` cho IPA.
- **Tác động lên hệ thống cũ (Impact):**
  - 14 bài HTML cũ (`content/legacy-html`) đã chuyển sang JSON và giờ chỉ là nguồn tham khảo (FEAT-006).
  - Ba giá trị `tracks` cố định được thay bằng bảng khoá học (ADR 0007): tiến độ, lượt làm, `id` bài giữ nguyên, API cho người học giữ hình dạng cũ.
  - Loại nội dung mới (từ vựng, thẻ) làm **riêng**, không đổi `lessonSchema`, để mobile bản cũ không hỏng (ADR 0004).
  - Tiến độ lưu `localStorage` của khách được gộp lên tài khoản khi đăng nhập (FEAT-005).

### 2.3. Giả định, Ràng buộc & Phụ thuộc
- **Giả định:** `[ASSUMPTION]`
  - Người dùng chính ở Việt Nam, múi giờ UTC+7, giao diện chỉ tiếng Việt.
  - Quy mô giai đoạn đầu dưới vài trăm người dùng đồng thời; chưa có số đo tải.
  - Nội dung bài cần rà chéo bởi giáo viên trước khi mở cho đông người dùng.
- **Ràng buộc:**
  - Ngân sách thấp, dùng gói miễn phí (Vercel Hobby, Render free, Neon free) nên API ngủ khi rảnh và khởi động nguội chậm.
  - Một người duyệt PR (grace). Stack theo ADR 0001; nội dung ở DB theo ADR 0003.
  - Game nào cũng phải có cả web và mobile, và là bản học tập của một game đã có (CLAUDE.md).
  - Đấu online chạy một instance API, không Redis; deploy hoặc khởi động lại sẽ ngắt kết nối (ADR 0006).
  - Từ vựng dùng nguồn mở không buộc chia sẻ lại giấy phép, tiếng Anh Mỹ (FEAT-034).
  - Store: khi làm phải theo chính sách Apple/Google; chưa có kế hoạch.
- **Phụ thuộc bên ngoài:** Google OAuth (grace tạo client web, Android, iOS); Vercel (web), Render hoặc Fly.io (API), Neon (PostgreSQL); Expo/EAS (mobile); GitHub Actions (CI, deploy, keepalive); nguồn từ điển mở và bộ tạo âm thanh TTS cho IPA.

---

## 3. Các bên liên quan & Nhóm người dùng

### 3.1. Các bên liên quan
| Họ tên / Bộ phận | Tổ chức | Vai trò trong dự án | Trách nhiệm chính |
|---|---|---|---|
| grace | Chủ sản phẩm | Sponsor, Product Owner, duyệt PR, cấu hình hạ tầng và bí mật | Chốt phạm vi, duyệt nội dung và thiết kế, phê duyệt ADR |
| Học viên (persona "Minh", 18 đến 35 tuổi, A1–A2, học buổi tối trên điện thoại) | Người dùng cuối | Người dùng | Phản hồi (chưa có kênh, xem `Q-06`) |
| Biên tập, Duyệt bài, Quản trị | Nội bộ | Người dùng `/admin` | Soạn, duyệt, xuất bản, cấu hình |
| Agent AI (pm, tech-lead, frontend, backend, content, reviewer) | Đội thực thi | Lập kế hoạch và thực thi theo `tasks.md` | Spec, hợp đồng API, code, nội dung, review |

### 3.2. Vai trò người dùng (`ROLE-xx`)
| Role ID | Tên | Mô tả & nhu cầu | Phạm vi dữ liệu | Quyền mức cao | Giới hạn đặc biệt |
|---|---|---|---|---|---|
| `ROLE-01` | Khách | Chưa đăng nhập; xem trước | Cá nhân (máy) | Web: `/welcome`, `/privacy`, `/data-sources` (phần còn lại bị cổng đăng nhập chặn, FR-50); mobile: học bài, khoá từ, IPA với dữ liệu trên máy | Không chơi game, không đấu online, không đồng bộ |
| `ROLE-02` | Học viên | Đăng nhập Google; học, làm bài, chơi game | Cá nhân | Xem, làm bài, nhận XP, chơi, đấu, Cài đặt | Không sửa nội dung |
| `ROLE-03` | Biên tập | Soạn và sửa bài, từ, thẻ | Nội dung nháp | Xem, Tạo, Sửa, gửi duyệt | Vai trò mặc định không có quyền xuất bản |
| `ROLE-04` | Duyệt bài | Kiểm và xuất bản | Nội dung chờ duyệt | Xem, Duyệt, Xuất bản | Chỉ xuất bản bản đã gửi duyệt |
| `ROLE-05` | Quản trị | Email trong `ADMIN_EMAILS` hoặc tài khoản tên/mật khẩu (FEAT-016) | Toàn hệ thống | Mọi quyền: gán vai trò, cấu hình XP/game, khoá học, xem nhật ký | Không gỡ được Quản trị cuối cùng; đổi mật khẩu quản trị nếu đã lộ (`RSK-04`) |
| `ROLE-06` | Vai trò tùy chỉnh | Quản trị tạo | Theo quyền được cấp | Tập con 14 quyền | `[N/A]` |

Không có vai trò giáo viên, lớp học hay thanh toán `[OUT OF SCOPE]`.

---

## 4. Quy trình nghiệp vụ & Phân rã Phân hệ

### 4.1. Quy trình nghiệp vụ tổng thể

#### `BP-01` Học một bài ngữ pháp
- **Trigger:** Học viên chọn bài ở Trang chủ hoặc Lộ trình.
- **Outcome:** Mức được đánh dấu đạt, nhận XP lần đầu, chuỗi ngày cập nhật, tiến độ lưu theo tài khoản.
```mermaid
flowchart LR
  A[Chọn bài] --> B[Đọc lý thuyết] --> C[Chọn mức Dễ/Vừa/Khó] --> D[Làm bài, chấm ngay] --> E{Đạt 100%?}
  E -- Có --> F[Nhận XP lần đầu, lưu tiến độ] --> G[Bài kế tiếp]
  E -- Chưa --> H[Làm lại câu sai] --> D
```
| Bước | Tên bước | Actor | Input | Output | Ngoại lệ |
|---|---|---|---|---|---|
| 1 | Chọn bài | `ROLE-01/02` | Lộ trình | Bài mở | Bài chưa xuất bản thì không hiện |
| 2 | Đọc lý thuyết | `ROLE-01/02` | Nội dung bài | Hiểu | `[N/A]` |
| 3 | Làm một mức | `ROLE-01/02` | Câu hỏi của mức | Điểm %, câu sai | Hết giờ một câu tính là sai |
| 4 | Lưu kết quả | Hệ thống | Lần làm | XP, tiến độ, chuỗi | Mất mạng: xếp hàng gửi lại; khách lưu trên máy |

#### `BP-02` Đăng nhập và gộp tiến độ
- **Trigger:** Người dùng bấm đăng nhập Google. **Outcome:** Phiên đăng nhập, tiến độ khách gộp lên tài khoản.
| Bước | Tên bước | Actor | Input | Output | Ngoại lệ |
|---|---|---|---|---|---|
| 1 | Qua cổng đăng nhập | `ROLE-01` | Tài khoản Google | Phiên | Từ chối quyền: ở lại cổng |
| 2 | Gộp tiến độ khách | Hệ thống | Tiến độ trên máy | Tiến độ tài khoản | Xung đột: giữ trạng thái và điểm cao hơn (`packages/shared/src/merge.ts`); tiến độ khoá từ của khách trên mobile không được gộp |

#### `BP-03` Học khoá từ vựng CEFR
- **Trigger:** Học viên mở tab CEFR. **Outcome:** Học hết thẻ và làm bài tập của một bài từ.
Luồng: tab CEFR → đường học của bộ từ → chọn chế độ → học thẻ → bài tập → kết quả → xem lại (FEAT-035).
| Bước | Tên bước | Actor | Input | Output | Ngoại lệ |
|---|---|---|---|---|---|
| 1 | Chọn bộ và bài | `ROLE-02` | Khoá CEFR | Bài thẻ | Bộ không có cấp CEFR thì không hiện cho người học (ADR 0007) |
| 2 | Học thẻ | `ROLE-02` | Thẻ từ, ví dụ | Đã xem | `[N/A]` |
| 3 | Làm bài tập | `ROLE-02` | Câu hỏi | Đạt từ 80%, XP một lần mỗi mức | Chưa học hết thẻ thì chưa làm được |

#### `BP-04` Chơi game từ vựng một người
- **Trigger:** Học viên chọn game ở tab Game. **Outcome:** Hoàn tất ván, nhận XP game và thưởng ván đầu ngày.
| Bước | Tên bước | Actor | Input | Output | Ngoại lệ |
|---|---|---|---|---|---|
| 1 | Chọn game và chủ đề | `ROLE-02` | Kho từ | Ván (server chọn từ theo trình độ) | Kho thiếu từ: thông báo, không bắt đầu |
| 2 | Chơi | `ROLE-02` | Luật từng game | Kết quả ván | Bắn chữ: hết 3 tim thì kết thúc |
| 3 | Thưởng | Hệ thống | Kết quả | XP theo cấu hình; +5 XP ván đầu ngày `[CONFIRMED]` FEAT-032 | Quá trần XP game/ngày (mặc định 20): không cộng thêm; thưởng ván đầu ngày mặc định nằm ngoài trần |

#### `BP-05` Đấu online 2 người
- **Trigger:** Người chơi tạo phòng và mời bạn. **Outcome:** Có người thắng, ghi lịch sử trận, XP.
| Bước | Tên bước | Actor | Input | Output | Ngoại lệ |
|---|---|---|---|---|---|
| 1 | Tạo phòng, gửi mời | `ROLE-02` | Game đã bật | Phòng | Chỉ người đã đăng nhập; công tắc từng game có thể tắt |
| 2 | Bạn vào phòng | `ROLE-02` | Mã 6 ký tự / liên kết | Hai người sẵn sàng | Phòng hết hạn sau 10 phút không hoạt động |
| 3 | Chơi thời gian thực | `ROLE-02` x2 | Bộ từ do server chia | Điểm từng người | Rớt mạng: giữ chỗ 30 giây. Server khởi động lại: phòng được nạp lại, chờ hai bên nối lại, quá hạn thì huỷ, không ai thua vì lỗi server |
| 4 | Kết thúc | Hệ thống | Điểm | Người thắng, XP | Bỏ trận khi đã có nước đi: người ở lại thắng; chưa có: huỷ |

#### `BP-06` Soạn, duyệt và xuất bản nội dung
- **Trigger:** Biên tập tạo hoặc sửa bài, từ, thẻ, khoá. **Outcome:** Nội dung xuất bản hiển thị ngay cho học viên.
```mermaid
flowchart LR
  A[Nháp] --> B[Chờ duyệt] --> C[Đã xuất bản]
  B -- Sửa --> A
  C -- Sửa --> A
```
| Bước | Tên bước | Actor | Input | Output | Ngoại lệ |
|---|---|---|---|---|---|
| 1 | Soạn hoặc nhập file (bài, thẻ: JSON; từ: CSV) | `ROLE-03` | Nội dung | Bản nháp | Sai schema: báo lỗi, không lưu |
| 2 | Gửi duyệt | `ROLE-03` | Bản nháp | Chờ duyệt | Bản bị sửa chen giữa: từ chối theo `rowVersion` (FEAT-023) |
| 3 | Duyệt và xuất bản | `ROLE-04` | Bản chờ | Đã xuất bản | Bài: bản nháp chưa gửi duyệt thì không xuất bản được. Chặn tự duyệt chưa có trong code. Từ, bài thẻ xuất bản thẳng được |

#### `BP-07` Cấu hình XP, game và khoá học
- **Trigger:** Quản trị đổi cấu hình. **Outcome:** Lần đạt kế tiếp dùng giá trị mới; lịch sử cũ không đổi.
Bước: `ROLE-05` mở `/admin/xp`, `/admin/games` hoặc `/admin/courses` → sửa → lưu (khoá lạc quan) → có hiệu lực ngay.

### 4.2. Phân rã Phân hệ / Tính năng
| Mã | Phân hệ | BO | ROLE | Ưu tiên | Phase | Mô tả nghiệp vụ cốt lõi | FEAT | Trạng thái |
|---|---|---|---|---|---|---|---|---|
| `MOD-01` | Lộ trình và khoá học | BO-03 | 01,02 | Must | 1 | Khoá Ngữ pháp/CEFR/IELTS, nhóm, cấp độ, Trang chủ, menu | 008, 025, 026, 033, 036, 038 | Có; tab IELTS chưa có bài |
| `MOD-02` | Bài học ngữ pháp và luyện tập | BO-01,02 | 01,02 | Must | 1 | Lý thuyết tiếng Việt, 7 dạng bài, 3 mức, chấm ngay | 004, 006, 014 | Có |
| `MOD-03` | Tiến độ, XP, chuỗi, "Của tôi" | BO-04 | 02 | Must | 1 | Lưu tiến độ, XP một lần mỗi mức, chuỗi ngày | 007, 014, 015 (một phần) | Có; XP lặp lại, mục tiêu ngày, đóng băng chuỗi chưa làm |
| `MOD-04` | Tài khoản và đăng nhập | BO-08 | 01,02,05 | Must | 1 | Google, cổng đăng nhập, gộp tiến độ khách, đăng nhập quản trị | 005, 015, 016 | Có; học viên chưa đăng ký bằng email (`Q-01`) |
| `MOD-05` | Từ vựng: kho từ và khoá thẻ CEFR | BO-03,04 | 02,03 | Should | 2 | Kho từ cho game; bộ thẻ A1 đến B2 | 027, 031, 034, 035, 037 | Có (web); mobile giữ giao diện cũ |
| `MOD-06` | Game một người | BO-04 | 02 | Should | 2 | Lật thẻ, Ghép chữ, Tìm từ, Bắn chữ; thưởng XP game | 019, 021, 022, 032 | Có (web và mobile; Bắn chữ mobile chỉ iOS); chưa thử trên máy thật |
| `MOD-07` | Đấu online 2 người | BO-04 | 02 | Could | 2 | Ghép chữ, Lật thẻ, Tìm từ đấu thời gian thực | 024, 029, 030 | Có code; chưa có số liệu dùng thật `[ASSUMPTION]` |
| `MOD-08` | Phát âm và IPA | BO-01 | 02 | Should | 2 | Bảng IPA, âm thanh mẫu giọng Mỹ | 018 | Có (web và mobile) |
| `MOD-09` | CMS và quản trị | BO-06 | 03,04,05 | Must | 1 | Soạn, duyệt, xuất bản, nhập/xuất, RBAC, nhật ký, khoá học, từ vựng | 013, 017, 023, 027, 028, 038 | Có; FEAT-023 T3 chưa code; FEAT-017 làm một phần; FEAT-038 đã có code trên `main` |
| `MOD-10` | Ôn lỗi sai | BO-01,04 | 02 | Should | 3 | Gom câu sai để ôn lại | 010 | Chưa |
| `MOD-11` | Nội dung IELTS | BO-03 | 02,03 | Should | 3 | Bài cho tab IELTS | 011 | Chưa |
| `MOD-12` | Kiểm tra đầu vào | BO-03 | 02 | Could | 3 | Gợi ý trình độ | 012 | Chưa |
| `MOD-13` | Mobile | BO-05 | 01,02 | Must | 1 | App Expo song song web; cổng đăng nhập, âm thanh, Cài đặt mobile còn thiếu | 009 | Một phần; chưa kiểm máy thật |

*Ưu tiên: **Must** = bắt buộc có; **Should** = quan trọng; **Could** = mong muốn.* `[ASSUMPTION]` các mức ưu tiên do người lập đề xuất, grace chốt (`Q-03`).

---

## 5. Yêu cầu Nghiệp vụ & Quy tắc cốt lõi

### 5.1. Yêu cầu nghiệp vụ mức cao (`REQ-xx`)
| Req ID | MOD | BP | Mô tả | Actor | Ưu tiên | Trạng thái | Mã cũ |
|---|---|---|---|---|---|---|---|
| `REQ-01` | 01,02 | BP-01 | Học viên cần học ngữ pháp bằng lời giải thích tiếng Việt, ví dụ tiếng Anh, để hiểu mà không cần giỏi tiếng Anh | ROLE-02 | Must | `[CONFIRMED]` | BR-A |
| `REQ-02` | 02,03 | BP-01 | Học viên cần được thưởng XP khi đạt một mức, và quản trị chỉnh được điểm, để có động lực | ROLE-02, 05 | Must | `[CONFIRMED]` | BR-B |
| `REQ-03` | 03,04 | BP-02 | Học viên cần giữ tiến độ khi đổi thiết bị để không học lại | ROLE-02 | Must | `[CONFIRMED]` | BR-C |
| `REQ-04` | 09 | BP-06 | Người soạn cần đổi nội dung mà học viên không bị gián đoạn | ROLE-03,04 | Must | `[CONFIRMED]` | BR-D |
| `REQ-05` | 09 | BP-06,07 | Chỉ người được cấp quyền mới sửa nội dung và cấu hình | ROLE-05 | Must | `[CONFIRMED]` | BR-E |
| `REQ-06` | 01 | BP-01 | Học viên cần thấy lộ trình và bài kế tiếp ngay ở Trang chủ để bấm một nút là học | ROLE-02 | Must | `[CONFIRMED]` | |
| `REQ-07` | 05 | BP-03 | Học viên cần học từ vựng theo bộ thẻ CEFR rồi làm bài tập để nhớ từ | ROLE-02 | Should | `[CONFIRMED]` | |
| `REQ-08` | 06 | BP-04 | Học viên cần ôn từ bằng game học tập dựa trên game có thật, có trên cả web và mobile | ROLE-02 | Should | `[CONFIRMED]` | |
| `REQ-09` | 07 | BP-05 | Hai học viên cần chơi cùng nhau theo thời gian thực để có thêm động lực | ROLE-02 | Could | `[CONFIRMED]` | |
| `REQ-10` | 08 | BP-01 | Học viên cần nghe phát âm mẫu và xem IPA để đọc đúng âm | ROLE-02 | Should | `[CONFIRMED]` | |
| `REQ-11` | 09 | BP-06 | Người soạn cần nhập và xuất bài, từ, bộ thẻ bằng JSON ngay ở admin | ROLE-03,05 | Should | `[CONFIRMED]` | |
| `REQ-12` | 09,01 | BP-07 | Quản trị cần tạo khoá mới (ví dụ TOEIC) và cấu hình nhóm, cấp độ mà không sửa code | ROLE-05 | Should | `[CONFIRMED]`, đã có code (FEAT-038) | |
| `REQ-13` | 10 | | Học viên cần ôn lại các câu hay sai | ROLE-02 | Should | `[TBD]` chưa lên lịch | |
| `REQ-14` | 04 | | Học viên cần đăng ký bằng email và mật khẩu | ROLE-02 | Could | `[TBD]` (`Q-01`) | |

### 5.2. Quy tắc nghiệp vụ cốt lõi (`BR-xx`)
Chi tiết ở [srs.md](srs.md) (FR) và phụ lục quy tắc chấm.
| Rule ID | Áp dụng | Điều kiện | Quy tắc | Ngoại lệ | Trạng thái |
|---|---|---|---|---|---|
| `BR-01` | REQ-02 | Người học đạt một mức ở chế độ đầy đủ | XP chỉ cộng **một lần** cho mỗi cặp (bài, mức), lần đầu đạt; bài ngữ pháp đạt = 100%. Khoá từ vựng: một lần mỗi (bài thẻ, phần), bài tập đạt từ 80% | Chế độ "làm lại câu sai" không đổi trạng thái, không cộng XP | `[CONFIRMED]` |
| `BR-02` | REQ-02 | Quản trị đổi XP | XP là số nguyên 0 đến 1000; mặc định Dễ 10, Vừa 20, Khó 30; XP của lần đạt lưu cùng lần làm, đổi cấu hình không viết lại lịch sử | `[N/A]` | `[CONFIRMED]` |
| `BR-03` | REQ-01 | Bài được xuất bản | Mọi bài có lý thuyết tiếng Việt; mọi câu chấm được có giải thích | `[N/A]` | `[CONFIRMED]` |
| `BR-04` | REQ-03 | Khách đăng nhập | Tiến độ khách được gộp lên tài khoản; không mất dữ liệu đã có | `[N/A]` | `[CONFIRMED]` |
| `BR-05` | REQ-04,05 | Xuất bản bài | Bản nháp chỉ được xuất bản sau khi gửi duyệt; lưu, gửi duyệt, xuất bản kiểm `rowVersion`; người viết không tự duyệt bài mình (FEAT-023 R4, **chưa code**) | Quản trị được tự duyệt; quay lui bản cũ không cần duyệt | `[CONFIRMED]` (yêu cầu); phần tự duyệt chưa thực thi |
| `BR-06` | REQ-08,09 | Bắt đầu ván game | Server chọn từ của ván theo trình độ người học (cấp cao nhất trong bài đã mở, mặc định A1); chỉ từ đã xuất bản | Thiếu từ thì lấy cấp kế trên; vẫn không đủ thì không bắt đầu | `[CONFIRMED]` (ADR 0004) |
| `BR-07` | REQ-08 | Ván game hoàn thành | Thưởng XP game theo cấu hình, trần ngày mặc định 20; ván đầu tiên trong ngày (giờ Việt Nam) thưởng thêm mặc định 5 XP, mặc định ngoài trần | Ghép chữ giữ quà gợi ý riêng | `[CONFIRMED]` (FEAT-032) |
| `BR-08` | REQ-09 | Đấu online | Chỉ người đã đăng nhập; đúng 2 người; không ghép trận người lạ, không chat; mỗi game có công tắc bật/tắt | `[N/A]` | `[CONFIRMED]` |
| `BR-09` | REQ-07,12 | Hiển thị cho người học | Bộ thẻ không có cấp CEFR không hiện; một bài đứng tối đa một vị trí mỗi khoá; đổi vị trí có hiệu lực ngay | `[N/A]` | `[CONFIRMED]` (ADR 0007) |
| `BR-10` | REQ-11 | Nhập nội dung vào admin | Sai schema bị từ chối; xem trước rồi nhập; nội dung nhập thành bản nháp, không tự xuất bản | Bài giống hệt, đang có nháp hoặc đã lưu trữ: từ chối. Quy tắc `version` chỉ áp cho lệnh CLI `content update` | `[CONFIRMED]` (code) |
| `BR-11` | Toàn hệ thống | Mọi game mới | Phải có cả web và mobile, trừ khi grace chỉ định khác; là phiên bản học tập của một game đã có trên thị trường | Theo chỉ định của grace (hiện Bắn chữ chưa bật trên Android, FEAT-021 Q13) | `[CONFIRMED]` (CLAUDE.md) |

### 5.3. Vòng đời trạng thái nghiệp vụ
| Đối tượng | Chuỗi trạng thái | Điều kiện và vai trò |
|---|---|---|
| Bài, từ, bài thẻ (nội dung) | Bài: `draft` → `in_review` → `published` → `superseded`. Từ: `draft` → `in_review` → `published` (ẩn = về `draft`). Bài thẻ: thêm `hidden` | ROLE-03 gửi duyệt; ROLE-04 xuất bản (BR-05) |
| Mức của một bài (mỗi học viên) | `Chưa làm` → `Đã đạt` | Đạt khi 100% ở chế độ đầy đủ; một chiều |
| Bài (tiến độ) | `Chưa học` → `Đang học` → `Đã hoàn thành` | Theo mức đã đạt `[ASSUMPTION]` quy tắc hoàn thành bài xem SRS |
| Phòng đấu online | Phòng: `waiting`/`ready` → `in_match`; `closed`, `expired`. Trận: `countdown` → `in_progress` → `completed`/`cancelled` | `packages/shared/src/games/duel/engine.ts`; luật ở `docs/research/multiplayer-rules-v1.2.md` |

### 5.4. Công thức tính toán & Chỉ số (`CALC-xx`)
| Calc ID | Tên | Công thức | Đơn vị, làm tròn | REQ |
|---|---|---|---|---|
| `CALC-01` | Điểm một mức | số câu đúng / số câu chấm được (trừ `open`) x 100 | %, làm tròn gần nhất (`scoreOf`, `practice.ts`); đạt xét "không câu nào sai", không theo số đã làm tròn | REQ-01 |
| `CALC-02` | XP một mức | cấu hình XP của mức (Dễ/Vừa/Khó), cộng một lần | XP nguyên | REQ-02 |
| `CALC-03` | Chuỗi ngày học | số ngày liên tiếp có lượt làm bài ngữ pháp; chưa làm hôm nay thì đếm từ hôm qua; theo `tzOffsetMinutes` máy khách, mặc định UTC+7 (`computeStreak`) | ngày | REQ-02 |
| `CALC-04` | XP game | mặc định: Ghép chữ, Tìm từ 1 XP/từ; Lật thẻ 1 XP mỗi 2 cặp (theo `pairsPerXp`), tối đa 6; Bắn chữ 1 XP/từ, tối đa 8; đấu đôi 1 XP/điểm; cắt theo trần ngày 20; cộng thưởng ván đầu ngày (`games/xp-config.ts`) | XP nguyên | REQ-08 |
| `CALC-05` | Trình độ người học (để chọn từ) | cấp cao nhất trong các bài đã mở, mặc định A1; khoảng 70% số từ ở cấp hiện tại (`currentLevelShare = 0.7`), còn lại cấp thấp hơn | cấp | REQ-08 |

Công thức chưa có: XP lặp lại 25%, mục tiêu ngày, XP tuần (FEAT-015, chưa làm).

---

## 6. Yêu cầu Dữ liệu, Báo cáo, Thông báo & Tích hợp

### 6.1. Dữ liệu cốt lõi (`DATA-xx`)
Mô hình kỹ thuật ở [data-model.md](data-model.md) (Prisma hiện có 36 model; `schema.prisma` là nguồn đúng, xem `Q-08`).
| Data ID | Đối tượng | Thông tin nghiệp vụ chính | Quan hệ | Nguồn | Lưu trữ / Xoá |
|---|---|---|---|---|---|
| `DATA-01` | Người dùng | email, tên, vai trò | 1-N với tiến độ, lượt làm | Google Login | Lưu tối thiểu; chức năng tự xoá tài khoản chưa có `[TBD]` |
| `DATA-02` | Bài học | mã, tên, trình độ, lý thuyết, câu hỏi theo mức, phiên bản, trạng thái | N-N với khoá qua vị trí | File gốc `content/lessons` nhập vào DB; soạn ở admin | Giữ phiên bản; xuất JSON để sao lưu |
| `DATA-03` | Tiến độ và lượt làm | bài, mức, trạng thái, điểm, XP đã nhận | N-1 người dùng | Phát sinh khi học; khách lưu trên máy | Lưu lâu dài |
| `DATA-04` | Cấu hình XP và game | XP từng mức, cấu hình thưởng từng game, công tắc game | 1 dòng cấu hình | Quản trị nhập | Có phiên bản `rowVersion` |
| `DATA-05` | Kho từ | từ, loại từ, nghĩa Việt, cấp, chủ đề, ví dụ, trạng thái | Dùng bởi game | `content/vocab` và admin | Chỉ từ đã xuất bản vào game |
| `DATA-06` | Bộ thẻ từ vựng | bộ, bài, thẻ (từ, nghĩa, IPA, 1-3 ví dụ) | Gắn vào khoá, nhóm | Nhập JSON, tạo từ nguồn mở, thêm tay | Xuất JSON |
| `DATA-07` | Khoá học, nhóm, cấp độ, vị trí | khoá, nhóm, thang cấp, bài đặt ở đâu | N-N với bài và bộ thẻ | Quản trị; 3 khoá hệ thống có sẵn | Giữ id bài, tiến độ |
| `DATA-08` | Phòng và trận đấu | người chơi, game, từ được chia, hành động, kết quả | N-1 người dùng | Phát sinh khi đấu | Ghi vào DB; thời hạn lưu `[TBD]` |
| `DATA-09` | Âm thanh và IPA | bảng IPA, mp3 mẫu, từ ví dụ | Gắn với thẻ, trang Phát âm | `content/ipa`, TTS tạo sẵn | Tệp tĩnh |
| `DATA-10` | Nhật ký thao tác | ai, làm gì, lúc nào | N-1 người dùng | Phát sinh ở admin | Theo chính sách `[TBD]` |

- **Master Data:** thang cấp độ và chủ đề từ vựng (cấu hình được, FEAT-038); ba khoá hệ thống; danh sách 14 quyền.
- **Chuyển đổi dữ liệu:** 14 bài HTML cũ đã chuyển (FEAT-006); ba giá trị `tracks` chuyển sang bảng khoá học (ADR 0007).

### 6.2. Báo cáo & Xuất dữ liệu (`RPT-xx`)
| Report ID | Báo cáo | Mục đích / người xem | Chỉ số | Tần suất, định dạng |
|---|---|---|---|---|
| `RPT-01` | Trang "Của tôi" | Học viên xem XP, chuỗi, số bài hoàn thành, lịch sử | XP, chuỗi, bài hoàn thành | Xem trực tiếp |
| `RPT-02` | Nhật ký thao tác ở admin | ROLE-05 kiểm soát thay đổi | ai, gì, lúc nào | Xem trực tiếp |
| `RPT-03` | Xuất bài, bộ thẻ | ROLE-03,05 sao lưu | nội dung chọn xuất | Theo yêu cầu, JSON (kho từ chưa có xuất ở admin) |
| `RPT-04` | Chỉ số thành công (BO-04) | grace xem sức khoẻ sản phẩm | xem mục 8.1 | **Chưa có báo cáo** `[TBD]`; hiện chỉ truy vấn DB |

### 6.3. Thông báo (`NTF-xx`)
`[N/A]` Thông báo đẩy, email, SMS nằm ngoài phạm vi. Trong app chỉ có phản hồi tức thì (kết quả, lời cổ vũ, âm thanh).

### 6.4. Tích hợp hệ thống bên ngoài (`INT-xx`)
| Int ID | Hệ thống | Mục đích | Hướng | Dữ liệu | Tần suất, ràng buộc |
|---|---|---|---|---|---|
| `INT-01` | Google OAuth | Đăng nhập học viên | 2 chiều | Email, tên | Mỗi lần đăng nhập; grace tạo client web, Android, iOS |
| `INT-02` | Vercel | Host web, preview PR | Gửi đi | Bản build | Mỗi merge; production chỉ khi merge main |
| `INT-03` | Render / Fly.io | Host API | Gửi đi | Bản build API | Mỗi merge; gói miễn phí ngủ khi rảnh |
| `INT-04` | Neon PostgreSQL | CSDL | 2 chiều | Toàn bộ dữ liệu | Realtime; gói miễn phí giới hạn dung lượng |
| `INT-05` | Socket.IO trong API | Đấu thời gian thực | 2 chiều | Hành động ván đấu | Real-time; một instance, không Redis |
| `INT-06` | Expo / EAS | Build mobile | Gửi đi | Bản build app | Theo phát hành; chưa lên store |
| `INT-07` | GitHub Actions | CI, deploy, keepalive | Gửi đi | Mã nguồn | Mỗi PR; keepalive 10 phút trong 07:00 đến 22:59 |
| `INT-08` | Nguồn từ điển mở và TTS | Tạo thẻ từ và âm thanh IPA | Nhận về | Từ, nghĩa, âm thanh | Chạy một lần khi tạo nội dung; giấy phép không buộc chia sẻ lại |

---

## 7. Định hướng Trải nghiệm & Yêu cầu Phi chức năng mức Nghiệp vụ

### 7.1. Định hướng Thương hiệu & Trải nghiệm sử dụng
- **Nhận diện / Design System:** Theo design tokens ở [ui-ux-spec.md](ui-ux-spec.md); phong cách tham chiếu Duolingo (FEAT-015). Brand guideline riêng: `[N/A]`.
- **Ngôn ngữ & Giao diện:** Tiếng Việt cho mọi lời giải thích; ví dụ tiếng Anh. Không đa ngôn ngữ, không white-label.
- **Bối cảnh & Thiết bị:** Người Việt trình độ thấp, học ngắn (vài phút đến 15 phút), chủ yếu trên điện thoại buổi tối; cần bấm một nút để học tiếp.
- **Năng lực nền tảng:** Phát âm thanh (hiệu ứng, phát âm IPA); lưu tiến độ cục bộ cho khách; kết nối thời gian thực cho đấu online. Không dùng camera, vị trí, sinh trắc. Offline đầy đủ `[OUT OF SCOPE]`.

### 7.2. Yêu cầu Phi chức năng mức nghiệp vụ (`NFR-xx`)
Yêu cầu kỹ thuật đánh số `NFR-xx` chi tiết ở [srs.md](srs.md) (mục 5); bảng dưới là kỳ vọng nghiệp vụ, **cùng mã `NFR-01..06` nhưng khác nghĩa với NFR của SRS (`Q-S08` ở srs.md)**.
| NFR ID | Nhóm | Kỳ vọng nghiệp vụ | Trạng thái |
|---|---|---|---|
| `NFR-01` | Quy mô (Scale) | Dưới vài trăm người dùng đồng thời giai đoạn đầu; chưa có số đo | `[ASSUMPTION]` |
| `NFR-02` | Hiệu năng (SLA) | Chấm bài và mở bài cảm giác tức thì; lần đầu sau khi API ngủ có thể chậm vài giây; đấu online cần độ trễ đủ thấp để chơi theo lượt/nhanh | `[TBD]` chưa đặt số |
| `NFR-03` | Độ sẵn sàng & Offline | Hoạt động 24/7 theo khả năng gói miễn phí, keepalive 07:00 đến 22:59; khách làm bài offline lưu trên máy, tiến độ gửi lại khi có mạng; không có offline đầy đủ | `[CONFIRMED]` (phạm vi) / `[TBD]` (mục tiêu uptime) |
| `NFR-04` | Bảo mật, Phân quyền & Tuân thủ | Không lưu mật khẩu học viên; RBAC cho admin; nhật ký thao tác; server chấm XP và chọn từ (không tin client); `/privacy` hoàn chỉnh trước khi mở rộng; chính sách Store khi lên store | `[CONFIRMED]` (nguyên tắc), `/privacy` còn nháp |
| `NFR-05` | Lưu trữ & Sao lưu | Tiến độ và nội dung giữ lâu dài; sao lưu DB theo nhà cung cấp và `content:export`; thời hạn lưu lịch sử trận, nhật ký chưa quy định | `[TBD]` |
| `NFR-06` | Tương thích | Trình duyệt hiện đại trên điện thoại và máy tính; màn hình từ 360 px; iOS, Android qua Expo; phiên bản OS tối thiểu chưa chốt; mobile bản cũ không được hỏng khi có loại nội dung mới | `[CONFIRMED]` (360 px, tương thích lùi) / `[TBD]` (phiên bản OS) |

---

## 8. Tiêu chí Nghiệm thu, Lộ trình & Quản trị Dự án

### 8.1. Tiêu chí nghiệm thu nghiệp vụ (`BAC-xx`)
Danh sách kiểm tay chi tiết ở [uat-checklist.md](uat-checklist.md).
| BAC | Liên kết | Tiêu chí | Kiểm chứng |
|---|---|---|---|
| `BAC-01` | BO-01,02 / REQ-01 | Mở một bài: thấy lý thuyết tiếng Việt, ví dụ có dịch; trả lời một câu thấy đúng sai và giải thích ngay | UAT |
| `BAC-02` | BO-04 / REQ-02,03 | Người mới mở web, đăng nhập Google, làm đạt một mức, thấy XP và chuỗi; đổi thiết bị vẫn thấy tiến độ | UAT |
| `BAC-03` | BO-06 / REQ-04,05 | Biên tập soạn bài, Duyệt bài xuất bản, học viên thấy ngay mà không deploy; người viết không tự duyệt | UAT |
| `BAC-04` | REQ-02 | Quản trị đổi XP; lần đạt kế tiếp dùng giá trị mới, lịch sử không đổi | UAT |
| `BAC-05` | BO-04 / REQ-08 | Hoàn tất một ván mỗi game, nhận XP game, ván đầu ngày nhận thêm thưởng | UAT, web và mobile |
| `BAC-06` | REQ-09 | Hai tài khoản đấu hết một ván Ghép chữ online; rớt mạng giữa chừng kết nối lại được | UAT hai thiết bị |
| `BAC-07` | BO-03 / REQ-07 | Học trọn một bài từ vựng CEFR: học thẻ, làm bài tập, xem kết quả | UAT |
| `BAC-08` | BO-05 / REQ-10 | Nghe phát âm 10 âm mẫu đúng và rõ | grace nghe thử |
| `BAC-09` | BO-05 | Mọi tính năng chính chạy tốt trên điện thoại thật (iOS, Android) | Vận hành thử; **chưa làm** |
| `BAC-10` | BO-08 | `/privacy` có email liên hệ và mô tả dữ liệu thu thập | Rà soát |
| `BAC-11` | BO-01 | Không có đáp án sai nào được báo trong tuần đầu `[ASSUMPTION]` | Theo phản hồi |

### 8.2. Lộ trình phát hành
| Phase | Phạm vi | Mốc | Điều kiện Go-live | Trạng thái |
|---|---|---|---|---|
| 0. Nền tảng | monorepo, schema, API | Xong | CI xanh | Xong |
| 1. MVP web + mobile | MOD-01, 02, 03, 04, 13 | Xong code | BAC-01, 02; mobile còn BAC-09 | Xong trừ mobile thiết bị thật |
| 1b. Quản trị và động lực | MOD-09, XP, âm thanh, cổng đăng nhập | Xong | BAC-03, 04 | Xong |
| 2. Từ vựng, game, IPA | MOD-05, 06, 07, 08 | Đã có trên `main`, còn tinh chỉnh | BAC-05 đến 08 | Gần xong; còn kiểm tay, FEAT-023 T3 |
| 3. Giữ chân và cá nhân hoá | MOD-10, 11, 12, phần còn lại FEAT-015 | `[TBD]` chưa có ngày | BAC-11 | Chưa |
| 4. Mở rộng | Store, nghe/nói đầy đủ, AI chấm viết, thanh toán | `[TBD]` | Quyết định riêng | Chưa lập kế hoạch |

Ngày mốc: `[TBD]` (grace chưa đặt ngày).

### 8.3. Điểm mở cần chốt (`Q-xx`)
Gom mọi `[TBD]` và `[ASSUMPTION]` của tài liệu này. Người phụ trách mặc định grace; hạn chưa có `[TBD]`.
| ID | Hạng mục | Câu hỏi / giả định | Người | Hạn | Trạng thái |
|---|---|---|---|---|---|
| `Q-01` | REQ-14, MOD-04 | Có cần học viên đăng ký bằng email và mật khẩu không? (cần ADR: bảo mật, quên mật khẩu, gửi email) | grace | `[TBD]` | Open |
| `Q-02` | BO-04, BO-05 | Đặt chỉ tiêu số cho bài hoàn thành/tuần, giữ chân ngày 7, số ván/tuần; có dùng làm nghiệm thu không? | grace | `[TBD]` | Open |
| `Q-03` | Mục 4.2 | Xác nhận mức ưu tiên Must/Should/Could và phase của từng phân hệ, nhất là thứ tự FEAT-010, 011, 012 và hoàn thiện mobile | grace | `[TBD]` | Open |
| `Q-04` | BAC-09, MOD-13 | Khi nào kiểm mobile trên máy thật? Mobile còn thiếu cổng đăng nhập, âm thanh, Cài đặt, giao diện khoá từ vựng mới | grace | `[TBD]` | Open |
| `Q-05` | Mục 2.3 | Khi nào lên store, tài khoản developer nào? (đã chốt: không trong MVP) | grace | `[TBD]` | Open |
| `Q-06` | Stakeholder | Kênh nhận phản hồi và báo lỗi nội dung từ học viên? Có giáo viên rà chéo nội dung không? | grace | `[TBD]` | Open |
| `Q-07` | NFR-01, 02, 03 | Quy mô, SLA, uptime mục tiêu; lên gói trả phí khi nào? | grace | `[TBD]` | Open |
| `Q-08` | DATA, tài liệu | `data-model.md`, `api-overview.md`, `srs.md`, `use-cases.md`, `traceability-matrix.md` chưa có game, từ vựng, khoá học, IPA (FEAT-018 đến 038). Có viết bổ sung tiếp không? | grace | `[TBD]` | Open |
| `Q-09` | Mục 9 | Ngoài grace, ai ký các vai Sponsor, PO, PM, Tech Lead? (có thể một người kiêm) | grace | `[TBD]` | Open |
| `Q-10` | DATA-08, 10 | Thời hạn lưu lịch sử trận đấu và nhật ký thao tác; chức năng tự xoá tài khoản | grace | `[TBD]` | Open |
| `Q-11` | BR-05 | Quản trị được xuất bản bài mình viết (FEAT-023 spec R4, chốt 24/12/2026). Lưu ý code chưa chặn ai: mọi người có `lesson.publish` đều tự xuất bản được (`cms.service.ts` `publish`), việc chặn là T3 (`Q-S06`) | grace | — | Closed |
| `Q-12` | NFR-06 | Phiên bản iOS, Android và trình duyệt tối thiểu | grace | `[TBD]` | Open |
| `Q-13` | BP-05 | Server khởi động lại giữa trận: trận được nạp từ DB, người chơi có 30 giây để nối lại; quá hạn thì huỷ, không tính thua (`duel/match.service.ts` `onApplicationBootstrap`, `duel/engine.ts` `recover`) | grace | — | Closed |

### 8.4. Quản trị Rủi ro (`RSK-xx`)
Bản chấm điểm K×T ở [risk-register.md](risk-register.md) (`R01..R18`, cần bổ sung rủi ro game và đấu online). Người phụ trách mặc định grace.
| Risk ID | Rủi ro | Mức | Giảm thiểu | Sổ rủi ro |
|---|---|---|---|---|
| `RSK-01` | Đáp án, ví dụ hoặc phiên âm sai trong bài, thẻ từ (đã có commit sửa phiên âm thẻ A1) | Cao | Tách quyền soạn/duyệt/xuất bản, test schema, reviewer, rà chéo bởi giáo viên | R01 |
| `RSK-02` | API gói miễn phí ngủ, lần đầu chậm; đấu online bị ngắt khi khởi động lại hoặc deploy | Cao | keepalive; đồng bộ lại sau rớt mạng (ADR 0006); cân nhắc gói trả phí | R03 |
| `RSK-03` | Mobile chưa chạy thử trên máy thật, trong khi game nào cũng phải có mobile | Cao | Kiểm tay thiết bị trước khi tuyên bố xong | R02 |
| `RSK-04` | Lộ bí mật, mật khẩu quản trị từng gõ trong chat | Trung bình | Quét bí mật CI, đổi mật khẩu | R04 |
| `RSK-05` | Nội dung IELTS và B2 đến C2 còn mỏng, lộ trình có chỗ trống | Cao (nội dung) | `grammar-roadmap.md`, FEAT-011 | R08 |
| `RSK-06` | Khoá học động (FEAT-038) nới schema, có thể làm hỏng dữ liệu hoặc làm mobile cũ lỗi | Trung bình | ADR 0007 giữ `id`, tiến độ, API người học; test migration | mới |
| `RSK-07` | Kho từ và thẻ sinh hàng loạt từ nguồn mở: sai nghĩa, giấy phép | Trung bình | Chỉ dùng nguồn không buộc chia sẻ lại; soát trước khi xuất bản | mới |
| `RSK-08` | Quyền riêng tư: `/privacy` nháp; đối kháng online giữa người lạ bị loại để tránh rủi ro người dùng nhỏ tuổi | Trung bình | Chỉ lưu email, tên; đấu chỉ giữa hai người biết nhau | R10 |
| `RSK-09` | Một người duyệt PR gây nghẽn | Thấp | grace cho tự merge khi CI xanh; vẫn hỏi với ADR, secret, deploy production | R09 |
| `RSK-10` | Chưa có giám sát lỗi, uptime, analytics | Trung bình | Thêm giám sát khi có người dùng thật | R16 |

### 8.5. Nhật ký quyết định (`DEC-xx`)
Chi tiết kỹ thuật ở `docs/adr/`.
| DEC | Ngày | Quyết định | Lý do | Phê duyệt |
|---|---|---|---|---|
| `DEC-01` | 11/12/2026 | MVP làm web và mobile song song, không lên store | Không để mobile chậm hơn web | grace |
| `DEC-02` | 11/12/2026 | Stack theo ADR 0001 (pnpm, NestJS, PostgreSQL, Next.js, Expo) | Chi phí thấp, một ngôn ngữ TS | grace |
| `DEC-03` | 12/2026 | Bài học nằm trong DB, soạn ở admin (ADR 0003) | Đổi nội dung không cần deploy | grace |
| `DEC-04` | 13/12/2026 | Thread tự merge PR khi CI xanh và review không chặn | Giảm nghẽn | grace |
| `DEC-05` | 21/12/2026 | Chọn 3 game từ vựng, bỏ game ngữ pháp và đối thủ máy (FEAT-019) | Hợp mục tiêu học từ | grace |
| `DEC-06` | 22/12/2026 | Bảng từ vựng riêng cho game, chọn từ theo trình độ (ADR 0004) | Không đụng `lessonSchema`, mobile cũ không hỏng | grace |
| `DEC-07` | 22/12/2026 | Phát âm giọng Mỹ, TTS tạo sẵn, menu nhỏ trên trang chủ (FEAT-018) | Đơn giản, không tốn chạy lúc dùng | grace |
| `DEC-08` | 24/12/2026 | Đấu online thời gian thực bằng Socket.IO trong API (ADR 0006), game đầu là Ghép chữ | Dùng chung hạ tầng | grace |
| `DEC-09` | 24/12/2026 | Bắn chữ: bỏ giới hạn thời gian, chơi đến hết tim (FEAT-021) | Bản thử trên iPhone | grace |
| `DEC-10` | 24/12/2026 | Duyệt bài an toàn, thêm cột `editor_ids` (FEAT-023; T1, T2 đã code, cột chưa được thêm) | Chặn bản sửa chen và tự duyệt | grace |
| `DEC-11` | 31/12/2026 | Khoá học, nhóm, thang cấp độ cấu hình được (ADR 0007, FEAT-038) | Thêm khoá như TOEIC không sửa code | grace |
| `DEC-12` | 31/12/2026 | Thẻ từ vựng tiếng Anh Mỹ, nguồn không buộc chia sẻ lại (FEAT-034); thưởng ván đầu ngày mặc định 5 XP (FEAT-032) | Nhất quán, tránh nghĩa vụ giấy phép | grace |
| `DEC-13` | 21/12/2026 | Commit và mô tả PR tuyệt đối không có dòng nhắc Claude hay Anthropic | Yêu cầu của grace | grace |
| `DEC-14` | 02/01/2027 | Đổi mã BRD theo mẫu v2.1 (`BR`→`BO`/`REQ`/`BR`) | Theo mẫu grace cung cấp | grace (yêu cầu cập nhật) |

---

## 9. Phê duyệt & Ký xác nhận

> Bằng việc ký xác nhận dưới đây, các bên thống nhất yêu cầu, phạm vi và quy tắc trong tài liệu này làm cơ sở cho SRS và phát triển. Mọi thay đổi sau phê duyệt theo quy trình Change Request (ở đây: spec FEAT mới hoặc ADR, xem CLAUDE.md).

| Vai trò | Họ tên | Bộ phận | Trạng thái | Ngày | Ký |
|---|---|---|---|---|---|
| Đại diện Khách hàng / Sponsor | grace | Chủ sản phẩm | `[ ] Approved` / `[ ] Comments` | `[DD/MM/YYYY]` | |
| Product Owner | grace (kiêm nhiệm) `[ASSUMPTION]` | Chủ sản phẩm | `[ ] Approved` / `[ ] Comments` | `[DD/MM/YYYY]` | |
| Project Manager / BA Lead | `[TBD]` (agent `pm`) | Đội thực thi | `[ ] Approved` / `[ ] Comments` | `[DD/MM/YYYY]` | |
| Tech Lead / Solution Architect | `[TBD]` (agent `tech-lead`) | Đội thực thi | `[ ] Approved` / `[ ] Comments` | `[DD/MM/YYYY]` | |
