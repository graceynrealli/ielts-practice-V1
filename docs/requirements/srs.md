# SRS: Software Requirements Specification - IELTS Practice

Phiên bản 1.0, 2026-12-21. Trạng thái: bản nháp chờ grace duyệt. Mô tả hệ thống **như đã có trong code** trên `main`; mục "Chưa" là việc đã lên kế hoạch. Xem quy ước mã và trạng thái ở [README](README.md).

## 1. Giới thiệu
### 1.1 Mục đích và phạm vi
Đặc tả yêu cầu phần mềm cho app học ngữ pháp IELTS Practice gồm web (`apps/web`), mobile (`apps/mobile`), API (`apps/api`) và gói dùng chung (`packages/shared`). Bối cảnh nghiệp vụ xem [BRD](brd.md).

### 1.2 Thuật ngữ
| Từ | Nghĩa |
|---|---|
| Trình độ (level) | A1, A2, B1, B2, C1, C2 |
| Lộ trình (track) | `grammar`, `cefr`, `ielts`: cách nhóm bài thành 3 tab |
| Cấp bài tập (exercise) | Một nhóm câu cùng loại trong bài; có nhãn mức Dễ/Vừa/Khó |
| Mức (difficulty) | `easy` (Dễ), `medium` (Vừa), `hard` (Khó). Trong giao diện học viên gọi là "cấp" khi nói về Dễ/Vừa/Khó |
| Phần | Bước nhỏ trong một lượt luyện ("Phần 1/2") |
| Đạt | Đúng mọi câu chấm được của mức (100%) |
| XP | Điểm thưởng khi đạt một mức lần đầu |
| Khách | Người chưa đăng nhập |
| BFF | Lớp route của Next.js (`apps/web/app/api`) đặt cookie phiên, ẩn token khỏi JavaScript trình duyệt |
| CMS | Trang `/admin` soạn bài |

### 1.3 Tài liệu liên quan
`docs/adr/0001..0003`, `docs/content-schema.md`, `docs/architecture.md`, `docs/planning/features/*`, `docs/deploy.md`.

## 2. Mô tả tổng quan
### 2.1 Kiến trúc
```
Trình duyệt / app Expo  ->  Web Next.js (BFF, cookie httpOnly)  ->  API NestJS  ->  PostgreSQL (Prisma)
                         (mobile gọi API trực tiếp bằng token)
packages/shared: zod schema, chấm bài, luật XP, gộp tiến độ khách, client API
content/lessons/*.json: dữ liệu gốc nhập vào DB lần đầu
```
Hướng phụ thuộc: apps phụ thuộc `packages/shared`; web và mobile không import `apps/api`.

### 2.2 Vai trò
Khách; Học viên đã đăng nhập; Biên tập; Duyệt bài; Quản trị; vai trò tùy chỉnh có tập quyền riêng. Chi tiết ở [use-cases.md](use-cases.md).

### 2.3 Môi trường
Web: Next.js trên Vercel. API: NestJS trong container (Render hoặc Fly.io), PostgreSQL (Neon). Mobile: Expo (chạy qua Expo Go / bản thử nội bộ). Node 22, pnpm monorepo.

### 2.4 Ràng buộc và giả định
Xem BRD mục 7. **[Giả định]** Trình duyệt hỗ trợ: bản mới của Chrome, Safari, Edge, Firefox (repo chưa liệt kê danh sách chính thức).

## 3. Yêu cầu chức năng
Mỗi mục có trạng thái. Nơi kiểm chứng ghi trong [test-plan.md](test-plan.md).

### 3.1 Lộ trình và bài học
| Mã | Yêu cầu | TT |
|---|---|---|
| FR-01 | Hệ thống hiển thị lộ trình theo trình độ A1 đến C2 và theo 3 tab (Ngữ pháp, CEFR, IELTS) qua `GET /roadmap?track=`. Bài không khai báo `tracks` mặc định thuộc `grammar` và `cefr` | Có |
| FR-02 | Trình độ chưa có bài hiển thị "Đang soạn" (tổng 0) | Có |
| FR-03 | Mỗi trình độ hiển thị tiến độ hoàn thành (đã xong/tổng) cho người đã đăng nhập | Có |
| FR-04 | Nút "Học tiếp" chọn bài đang học gần nhất, nếu không có thì bài đầu chưa hoàn thành, nếu hết thì thông báo đã xong | Có |
| FR-05 | Tab IELTS có bài thật | Chưa (FEAT-011) |

### 3.2 Trang bài và nội dung
| Mã | Yêu cầu | TT |
|---|---|---|
| FR-20 | Trang bài học (`/lessons/[slug]`) hiển thị lý thuyết gồm bốn loại khối: `text`, `table`, `example` (en, vi, ghi chú), `tip` (mẹo hoặc cảnh báo) | Có |
| FR-21 | Mở bài từ lộ trình vào trang lý thuyết trước; chỉ vào bài tập khi bấm "Luyện tập" rồi chọn mức | Có |
| FR-22 | Lời giải thích bằng tiếng Việt, ví dụ bằng tiếng Anh; bài từ A2 trở lên dùng ngữ cảnh thi IELTS/TOEIC (theo `grammar-roadmap.md`) | Có |
| FR-23 | Trang bài công khai hiển thị phía server để chia sẻ và tìm kiếm | **[Giả định]** Có một phần: cổng đăng nhập (FR-50) chuyển khách về `/welcome`, nên trang bài không còn mở công khai cho khách. Cần grace xác nhận ưu tiên |
| FR-24 | Bài mới nhất bản xuất bản được phục vụ qua `GET /lessons/:slug`; học viên chỉ thấy bản `published` | Có |

### 3.3 Luyện tập và chấm bài
| Mã | Yêu cầu | TT |
|---|---|---|
| FR-30 | Hỗ trợ 7 loại bài: `choice`, `tap`, `fill`, `fix`, `order`, `translate`, `open` (cấu trúc ở `docs/content-schema.md`) | Có |
| FR-31 | Chấm tức thì ở máy khách bằng `packages/shared`; chữ gõ chấm không phân biệt hoa thường và bỏ dấu câu (`isTextAnswerCorrect`) | Có |
| FR-32 | Mỗi câu có thời gian tối đa: choice/tap 20s, fill 30s, fix/order 45s, translate 90s, open không giới hạn. Hết giờ tính là sai | Có |
| FR-33 | Sau mỗi câu hiển thị đúng/sai và lời giải thích; đúng/sai không chỉ dựa vào màu | Có |
| FR-34 | Câu `open` không tính điểm; người học tự đối chiếu mẫu và gợi ý chấm | Có |
| FR-35 | Câu `fix` chấp nhận chạm một trong các từ sai hợp lý khác (`alsoWrong`), chấm theo đáp án riêng của từ đó | Có |
| FR-36 | Câu `order` chấp nhận các đáp án đúng khác (`alsoAccept`) | Có |
| FR-37 | "Đạt" = đúng mọi câu chấm được (`PASS_SCORE = 100`). Mức chỉ có câu `open` thì đạt khi làm xong | Có |
| FR-38 | Màn kết quả cho điểm %, câu sai, và nút "Làm lại câu sai" (chế độ `retry` không đổi trạng thái mức, không cộng XP) | Có |
| FR-39 | Chọn mức Dễ/Vừa/Khó sau trang lý thuyết; thẻ mức hiện số câu và trạng thái chữ "Chưa làm / Chưa đạt / Đạt". Mức không có câu thì ẩn | Có |
| FR-39a | Màn kết thúc mức cho chọn "làm cấp khác" (khó hơn, dễ hơn, làm lại) hoặc "sang bài tiếp theo" | Có |

### 3.4 XP, chuỗi ngày và "Của tôi"
| Mã | Yêu cầu | TT |
|---|---|---|
| FR-40 | XP mỗi mức là số nguyên 0 đến 1000, mặc định Dễ 10, Vừa 20, Khó 30; lưu trong DB, không cứng trong client | Có |
| FR-41 | XP chỉ cộng **một lần** cho mỗi cặp (bài, mức), ở lần đầu đạt ở chế độ đầy đủ; lần làm lại hoặc `retry` không cộng | Có |
| FR-42 | XP của lần đạt lấy theo cấu hình tại thời điểm đạt và lưu cùng lần làm; đổi cấu hình không viết lại lịch sử | Có |
| FR-43 | Máy chủ tự kiểm lại điều kiện đạt từ đáp án gửi lên (`verify-pass`), không tin cờ `passed` của client khi đủ dữ liệu | Có |
| FR-44 | Khách tích XP trên máy theo cùng luật; khi đăng nhập được gộp lên tài khoản | Có |
| FR-45 | Người có quyền `xp.manage` xem và sửa XP ba mức ở `/admin/xp`, có khóa lạc quan `rowVersion` | Có |
| FR-46 | Cấu hình XP công khai cho client qua `GET /xp-config` | Có |
| FR-47 | Chuỗi ngày học (hiện tại và dài nhất) tính theo ngày địa phương (`tzOffsetMinutes`) có ít nhất một lần làm | Có |
| FR-48 | Trang "Của tôi" hiển thị XP, chuỗi, số bài hoàn thành, lịch sử làm bài | Có |
| FR-49 | XP lặp lại 25%, mục tiêu ngày 10/20/30/50, đóng băng chuỗi, XP tuần | Chưa (FEAT-015) |

### 3.5 Tài khoản, đăng nhập và tiến độ
| Mã | Yêu cầu | TT |
|---|---|---|
| FR-50 | Web có cổng đăng nhập: chưa đăng nhập chỉ mở được `/welcome` và `/privacy`, mọi trang khác chuyển về `/welcome`. Cổng là UX; API vẫn kiểm token ở mọi lệnh gọi dữ liệu | Có |
| FR-51 | Học viên đăng nhập bằng **Google** (`POST /auth/google` đổi ID token lấy token của app) | Có |
| FR-52 | Đăng nhập bằng email + mật khẩu cho học viên | **Chưa, chưa có kế hoạch** (xem BRD mục 9) |
| FR-53 | Token: access 15 phút, refresh 30 ngày, xoay vòng (`/auth/refresh`), thu hồi khi `/auth/logout` (luôn trả 204) | Có |
| FR-54 | Web giữ token trong cookie `httpOnly` (đường dẫn `/api`) do BFF đặt; cookie đánh dấu `ielts_s` chỉ để middleware biết đã đăng nhập, không chứa bí mật | Có |
| FR-55 | Tiến độ khách ở máy được gộp lên tài khoản khi đăng nhập (giữ mức cao hơn, không hạ) | Có |
| FR-56 | Kết quả làm bài lưu lên server (`POST /me/attempts`), idempotent theo `clientAttemptId`; lỗi mạng thì xếp hàng chờ gửi lại | Có |
| FR-57 | Đăng nhập thử (mock) chỉ khi `AUTH_MOCK=true` và `NODE_ENV` là development hoặc test; production từ chối khởi động nếu sai | Có |
| FR-58 | Mobile: đăng nhập Google, gộp khách, đồng bộ | Một phần (có code, chưa chạy trên máy thật) |
| FR-59 | Cổng đăng nhập, âm thanh, Cài đặt trên mobile | Chưa |

### 3.6 Quản trị, phân quyền
| Mã | Yêu cầu | TT |
|---|---|---|
| FR-60 | Quyền: `lesson.read_draft`, `lesson.edit`, `lesson.submit`, `lesson.publish`, `lesson.archive`, `user.manage`, `role.manage`, `audit.read`, `xp.manage` | Có |
| FR-61 | Vai trò mặc định: Quản trị (mọi quyền, luôn đủ), Biên tập (`read_draft`, `edit`, `submit`), Duyệt bài (`read_draft`, `publish`). Tạo và sửa vai trò tùy chỉnh được | Có |
| FR-62 | Email trong `ADMIN_EMAILS` tự thành Quản trị khi đăng nhập Google lần đầu | Có |
| FR-63 | Tài khoản quản trị đăng nhập bằng tên và mật khẩu (`ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`). Không có đăng ký mở. Khóa 15 phút sau 5 lần sai, thông báo lỗi chung không lộ lý do | Có |
| FR-64 | Trang người dùng và quyền (`/admin/people`): gán vai trò. Không cho xóa quản trị cuối cùng | Có |
| FR-65 | Nhật ký thao tác (`/admin/audit`) cho người có `audit.read` | Có (chưa ghi chi tiết thay đổi) |
| FR-66 | Mọi điểm cuối `/admin/*` kiểm quyền ở server (`PermissionGuard`); chỉ ẩn nút ở giao diện là chưa đủ | Có |
| FR-67 | Phân trang admin, bảng cấp độ và lộ trình | Chưa (FEAT-017) |

### 3.7 Soạn và xuất bản bài (CMS)
| Mã | Yêu cầu | TT |
|---|---|---|
| FR-70 | Tạo bài, tạo phiên bản nháp, sửa nháp bằng form riêng cho từng loại bài | Có |
| FR-71 | Vòng đời phiên bản: `draft` -> `in_review` -> `published` -> `superseded`; gửi duyệt cần `lesson.submit`, xuất bản cần `lesson.publish` | Có |
| FR-72 | Xuất bản có hiệu lực ngay, không deploy; học viên đang học bản cũ không bị lỗi | Có (cache vài chục giây nếu nhiều instance) |
| FR-73 | Khóa lạc quan `rowVersion` khi sửa nháp để nhiều người không ghi đè nhau | Có (xuất bản chưa có khóa) |
| FR-74 | Kiểm tra bằng zod `lessonSchema` và quy tắc nội dung: hai lựa chọn không giống nhau, `order` dùng đúng các từ cho, `fix` có đáp án khác từ sai, mã/slug không trùng, `order` không trùng trong cùng trình độ, `id` không đổi sau khi tạo | Có |
| FR-75 | Mỗi cấp bài tập gắn nhãn mức; xuất bản bị chặn nếu bài không có mức nào có câu | Có |
| FR-76 | Lưu trữ (archive) bài | Có |
| FR-77 | Nhập bài từ `content/lessons/*.json` khi DB trống; `content:seed` bỏ qua bài đã có; `content:update` đưa bản mới hơn lên; `content:export` xuất sao lưu | Có |
| FR-78 | Âm thanh và lời cổ vũ cấu hình ở admin | Chưa (FEAT-015) |

### 3.8 Âm thanh và cài đặt (web)
| Mã | Yêu cầu | TT |
|---|---|---|
| FR-80 | 9 sự kiện âm thanh: tap, correct, wrong, timeout, combo5, combo10, levelPass, levelFail, perfect; mặc định bật, âm lượng 80 | Có |
| FR-81 | Trang `/settings`: bật tắt âm thanh, âm lượng, chế độ chuyển động (hệ thống/bật/tắt) lưu trên máy | Có |
| FR-82 | Tôn trọng `prefers-reduced-motion` khi chế độ là "hệ thống" | Có |

## 4. Yêu cầu giao diện
- Web: Next.js App Router. Trang: `/welcome`, `/roadmap`, `/lessons/[slug]` (và luyện tập), `/me`, `/settings`, `/privacy`, `/admin` (lessons, people, xp, audit, login).
- Mobile: Expo Router, hai tab (Lộ trình, Của tôi), màn bài học.
- Thiết kế đồng bộ qua `packages/shared/src/design-tokens.ts` (kiểm bằng `tokens.test.ts`).
- API: REST JSON, tổng quan ở [api-overview.md](api-overview.md); hợp đồng chi tiết ở `docs/planning/features/*/api-contract.yaml`.

## 5. Yêu cầu phi chức năng
| Mã | Nhóm | Yêu cầu | TT |
|---|---|---|---|
| NFR-01 | Hiệu năng | Trang bài tải nội dung chính trong 2 giây trên 4G trung bình | **[Giả định]** Mục tiêu, chưa đo |
| NFR-02 | Hiệu năng | API khởi động nguội trên gói miễn phí có thể chậm; lịch `keepalive` gọi `/health/db` để giảm | Có (giảm thiểu) |
| NFR-03 | Bảo mật | Không lưu mật khẩu học viên; mật khẩu admin lưu dạng hash (`password-hash.ts`), chỉ nhận hash hợp lệ từ lệnh `admin:hash` | Có |
| NFR-04 | Bảo mật | Giới hạn tần suất: toàn cục và 10 yêu cầu/phút/IP cho `/auth/*` (`@nestjs/throttler`) | Có |
| NFR-05 | Bảo mật | Token không để trong `localStorage` ở web thật (cookie httpOnly) | Có |
| NFR-06 | Bảo mật | Kích thước `answers` tối đa 64 KB (413 nếu vượt) | Có |
| NFR-07 | Bảo mật | Bí mật chỉ qua biến môi trường; không commit `.env`; hook chặn ghi file bí mật | Có |
| NFR-08 | Riêng tư | Chỉ lưu email và tên từ Google; có trang `/privacy` (email liên hệ còn để trống chờ grace) | Một phần |
| NFR-09 | Tin cậy | Lỗi API không làm mất bài đang làm; kết quả xếp hàng gửi lại | Có |
| NFR-10 | Tin cậy | Migration Prisma có ràng buộc CHECK (vd XP 0..1000, một dòng cấu hình) | Có |
| NFR-11 | Dễ tiếp cận | Tương phản đủ rõ, dùng được bàn phím trên web, nút chạm tối thiểu 44 px trên mobile, không chỉ dùng màu | **[Giả định]** Mục tiêu; chưa kiểm audit |
| NFR-12 | Bảo trì | TypeScript strict, không `any`; lint, typecheck, test chạy trong CI cho mỗi PR | Có |
| NFR-13 | Nội dung | Mỗi đáp án và ví dụ được reviewer kiểm; test kiểm schema mọi file bài | Có |
| NFR-14 | Triển khai | Preview cho PR; production chỉ khi merge vào `main`; hook chặn deploy production bằng tay | Có |
| NFR-15 | Khả năng mở rộng | Nội dung có thể xuất ra JSON để sao lưu hoặc đổi nguồn đọc (ADR 0003) | Có |
| NFR-16 | Tương thích | Hợp đồng API giữ ổn định; trường mới là tùy chọn để client cũ (mobile chưa cập nhật) không hỏng | Có (quy ước) |
| NFR-17 | Dung lượng | Ảnh/âm thanh admin tải lên tối đa 100 KB | Chưa (cùng FEAT-015) |

## 6. Truy vết
Bảng truy vết yêu cầu -> tính năng -> kiểm thử ở [test-plan.md](test-plan.md) mục 7. Mỗi FR ứng với một hoặc nhiều FEAT: FR-01..05 (FEAT-008, 011), FR-20..24 (FEAT-006, 008), FR-30..39 (FEAT-004, 014, 015), FR-40..49 (FEAT-014, 015), FR-50..59 (FEAT-005, 015, 016, 009), FR-60..78 (FEAT-013, 014, 016, 017), FR-80..82 (FEAT-015).

## 7. Phụ lục A: quy tắc chấm từng loại bài
| Loại | Dữ liệu câu | Cách trả lời | Chấm đúng khi | Giới hạn giờ |
|---|---|---|---|---|
| `choice` | `prompt`, `options`, `answer` (chỉ số), `explanation` | chọn một phương án | chỉ số chọn = `answer` | 20 s |
| `tap` | `sentence`, `answerIndex`, `explanation`; câu hỏi ở `instruction` của cấp | chạm một từ | chỉ số từ chạm = `answerIndex` | 20 s |
| `fill` | `prompt`, `answers[]`, `explanation` | gõ chữ | khớp một trong `answers` (không phân biệt hoa thường, bỏ dấu câu) | 30 s |
| `fix` | `sentence`, `wrongIndex`, `correction`, `accepted?`, `remove?`, `alsoWrong?`, `hint?` | chạm từ sai, rồi gõ sửa (trừ khi `remove`) | chạm đúng từ sai (hoặc từ trong `alsoWrong`) **và** gõ khớp đáp án sửa tương ứng | 45 s |
| `order` | `prompt`, `words`, `answer`, `alsoAccept?` | sắp xếp từ | câu ghép khớp `answer` hoặc `alsoAccept` (sau chuẩn hóa) | 45 s |
| `translate` | `prompt`, `answers[]`, `hint?`, `modelAnswer` | gõ bản dịch | khớp một đáp án chấp nhận; không khớp thì xem `modelAnswer` | 90 s |
| `open` | `prompt`, `rubric`, `sample?` | viết tự do | không chấm; người học tự đối chiếu | không giới hạn |

Điểm bài = tỷ lệ % câu đúng trên các câu chấm được. `open` không nằm trong mẫu số.

## 8. Phụ lục B: danh sách màn hình
| Nền tảng | Đường dẫn / màn | Mục đích | Cần đăng nhập |
|---|---|---|---|
| Web | `/welcome` | giới thiệu và đăng nhập | không |
| Web | `/privacy` | chính sách riêng tư | không |
| Web | `/roadmap` | lộ trình 3 tab | có |
| Web | `/lessons/[slug]` | lý thuyết, chọn mức | có |
| Web | `/lessons/[slug]/practice` | luyện tập, kết quả, kết thúc mức | có |
| Web | `/me` | XP, chuỗi, lịch sử | có |
| Web | `/settings` | âm thanh, chuyển động | có |
| Web | `/admin` | trang chủ quản trị | quyền |
| Web | `/admin/lessons`, `/admin/lessons/new`, `/admin/lessons/[id]` | danh sách và soạn bài | `lesson.*` |
| Web | `/admin/people` | người dùng và vai trò | `user.manage`, `role.manage` |
| Web | `/admin/xp` | cấu hình XP | `xp.manage` |
| Web | `/admin/audit` | nhật ký | `audit.read` |
| Web | `/admin/login` | đăng nhập tên và mật khẩu | không |
| Mobile | tab Lộ trình, tab Của tôi, màn bài học | học và xem tiến độ | **[Giả định]** theo trạng thái đăng nhập của app |

## 9. Phụ lục C: ma trận quyền
| Hành động | Quyền | Quản trị | Biên tập | Duyệt bài |
|---|---|---|---|---|
| Xem nháp | `lesson.read_draft` | Có | Có | Có |
| Tạo, sửa bài và nháp | `lesson.edit` | Có | Có | Không |
| Gửi duyệt | `lesson.submit` | Có | Có | Không |
| Xuất bản | `lesson.publish` | Có | Không | Có |
| Lưu trữ bài | `lesson.archive` | Có | Không | Không |
| Gán vai trò cho người | `user.manage` | Có | Không | Không |
| Tạo, sửa vai trò | `role.manage` | Có | Không | Không |
| Xem nhật ký | `audit.read` | Có | Không | Không |
| Sửa XP | `xp.manage` | Có | Không | Không |

## 10. Phụ lục D: điểm đã biết chưa hoàn thiện
1. Xuất bản bài chưa có khóa lạc quan (FR-73).
2. Nhật ký kiểm toán chưa ghi chi tiết thay đổi (FR-65).
3. `user.manage` và `role.manage` hiện gần như tương đương quyền quản trị.
4. Cache nội dung có thể lệch vài chục giây khi chạy nhiều instance API.
5. Chưa có chức năng tự xóa tài khoản trong app; hiện xóa theo yêu cầu qua email (cần trước khi lên store).
6. Mobile chưa kiểm trên thiết bị, chưa có cổng đăng nhập, âm thanh, Cài đặt.
7. `/privacy` còn thiếu email liên hệ.
8. Chưa có e2e trình duyệt trong CI.
