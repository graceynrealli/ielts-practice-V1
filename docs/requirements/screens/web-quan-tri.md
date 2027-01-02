# Đặc tả màn hình chi tiết: Web quản trị (`/admin/*`)

**Phiên bản:** 1.0 · **Ngày:** 02/01/2027 · **Code đối chiếu:** `main` tại PR #224 · **Mẫu:** mục 6.5.x (A đến F) của template SRS web · **Tài liệu gốc:** [srs.md](../srs.md) (mục 1.2, 1.3, 3.2, 4, 6.9)

Quy ước: mô tả theo code đang chạy; chữ trong ngoặc kép là nguyên văn trên màn hình; `[TBD]` là chưa xác định được. Chỗ khác với `srs.md` ghi ở mục 2. Màn đơn giản (tối đa 6 trường) chỉ có phần A, C, E. Design Mode của mọi màn: `EXPLORE` `[ASSUMPTION]` (theo srs.md 1.2).

## 0. Danh mục màn hình

| Screen ID | Tên | Route | Quyền để dùng được màn |
|---|---|---|---|
| SCR-30 | Đăng nhập quản trị | `/admin/login` | Công khai |
| SCR-31 | Trang chủ quản trị | `/admin` (chuyển hướng) | Có ít nhất 1 quyền |
| SCR-32 | Tất cả bài học | `/admin/lessons` | `lesson.read_draft` |
| SCR-33 | Trình soạn bài (a Thông tin, b Lý thuyết, c Bài tập, d Xem trước) | `/admin/courses/[courseId]/units/[unitId]/[step]`; `/admin/lessons/new`, `/admin/lessons/[id]` chuyển tới đây | `lesson.read_draft` (xem), `lesson.edit` (sửa) |
| SCR-34 | Nhập bài học | `/admin/lessons/import` (chuyển tới SCR-36d) | `lesson.edit` |
| SCR-35a | Kho từ cho game | `/admin/vocab` | `vocab.read` |
| SCR-35b | Thêm, sửa từ | `/admin/vocab/new`, `/admin/vocab/[id]` | `vocab.read` + `vocab.edit` / `vocab.publish` |
| SCR-35c | Nhập từ từ CSV | `/admin/vocab/import` | `vocab.read` + `vocab.edit` |
| SCR-36a | Khoá học | `/admin/courses` | `lesson.read_draft` hoặc `vocab.read` (API còn nhận `program.manage`) |
| SCR-36b | Nội dung khoá | `/admin/courses/[courseId]` | như SCR-36a |
| SCR-36c | Cài đặt khoá, nhóm | `/admin/courses/[courseId]/settings` | `program.manage` |
| SCR-36d | Nhập file | `/admin/courses/[courseId]/import` | `lesson.edit` hoặc (`vocab.read` + `vocab.edit`) |
| SCR-36e | Bài thẻ mới trong khoá | `/admin/courses/[courseId]/cards/new` | `vocab.read` + `vocab.edit` |
| SCR-36f | Soạn bước của bài | `.../units/[unitId]/[step]` | Xem SCR-33 |
| SCR-37a | Bộ thẻ từ | `/admin/course/decks` | `vocab.read` |
| SCR-37b | Thêm bộ từ | `/admin/course/new` | `vocab.read` + `vocab.edit` |
| SCR-37c | Thêm bài vào bộ | `/admin/course/decks/[deckId]/new` | `vocab.read` + `vocab.edit` |
| SCR-37d | Xem, sửa bài thẻ | `/admin/course/lessons/[id]` | `vocab.read` (sửa: `vocab.edit`) |
| SCR-37e | Địa chỉ cũ | `/admin/course`, `/admin/course/import` | chuyển hướng |
| SCR-38a | Thang trình độ | `/admin/config/levels` | `program.manage` |
| SCR-38b | Chủ đề từ | `/admin/config/topics` | `vocab.read` + `program.manage` |
| SCR-39a | Điểm XP bài học | `/admin/xp/lessons` (`/admin/xp` chuyển tới) | `xp.manage` |
| SCR-39b | Điểm XP trò chơi | `/admin/xp/games` | `xp.manage` |
| SCR-39c | Kiểu thẻ game | `/admin/games` | `game.manage` |
| SCR-40a | Người dùng | `/admin/people` | `user.manage` (+ `role.manage` để gán vai trò) |
| SCR-40b | Vai trò & quyền | `/admin/roles` | `role.manage` |
| SCR-40c | Nhật ký | `/admin/audit` | `audit.read` |

## 1. Khung chung

### 1.1. Quyền (14 quyền)
`lesson.read_draft`, `lesson.edit`, `lesson.submit`, `lesson.publish`, `lesson.archive`, `user.manage`, `role.manage`, `audit.read`, `xp.manage`, `game.manage`, `vocab.read`, `vocab.edit`, `vocab.publish`, `program.manage`.

Vai trò tạo sẵn: **Quản trị** (`admin`, luôn đủ mọi quyền), **Biên tập** (`lesson.read_draft`, `lesson.edit`, `lesson.submit`, `vocab.read`, `vocab.edit`), **Duyệt bài** (`lesson.read_draft`, `lesson.publish`, `vocab.read`, `vocab.publish`).

- Client: `AdminShell` đọc `GET /api/admin/me` (dùng chung 30 giây), lọc menu và nút theo quyền. Đây chỉ là giao diện.
- Server: mọi `/admin/*` của API qua `JwtAuthGuard` + `PermissionGuard`; handler không khai quyền thì bị từ chối (403). Quyền đọc lại từ vai trò ở mỗi yêu cầu.
- Web gọi API qua proxy cùng nguồn `/api/admin/*`: kiểm `Origin` (CSRF), thân yêu cầu tối đa 2 MB (413), token nằm trong cookie.

### 1.2. App shell và menu
Menu trái 232 px nền tối, tiêu đề "IELTS · Quản trị". Dưới 860 px menu thành thanh xuống dòng phía trên, ẩn tên nhóm; bảng rộng cuộn ngang (tối thiểu 640 px). Header và footer của trang học bị ẩn.

| Nhóm | Mục (theo thứ tự) | Route | Hiện khi có |
|---|---|---|---|
| "Nội dung" | "Khoá học" | `/admin/courses` | `lesson.read_draft` hoặc `vocab.read` |
| | "Tất cả bài học" | `/admin/lessons` | `lesson.read_draft` |
| | "Bộ thẻ từ" | `/admin/course` | `vocab.read` |
| | "Kho từ cho game" | `/admin/vocab` | `vocab.read` |
| | "Thang trình độ" | `/admin/config/levels` | `program.manage` |
| | "Chủ đề từ" | `/admin/config/topics` | `program.manage` |
| "Game & thưởng" | "Điểm XP" | `/admin/xp/lessons` | `xp.manage` |
| | "Kiểu thẻ game" | `/admin/games` | `game.manage` |
| "Hệ thống" | "Người dùng" | `/admin/people` | `user.manage` |
| | "Vai trò & quyền" | `/admin/roles` | `role.manage` |
| | "Nhật ký" | `/admin/audit` | `audit.read` |

Nhóm không còn mục nào thì ẩn. Mục đang mở gồm cả các đường dẫn con. Cuối menu: tên (hoặc email) người dùng, link "Về trang học", nút "Đăng xuất". Khi còn kết quả học chưa gửi, đăng xuất hỏi: "Còn {n} kết quả chưa lưu lên máy chủ. Đăng xuất sẽ mất chúng." với "Ở lại" / "Vẫn đăng xuất"; lỗi: "Không đăng xuất được. Hãy kiểm tra mạng rồi thử lại. Dữ liệu của bạn vẫn được giữ."

### 1.3. Trạng thái và mẫu dùng chung
| Tình huống | Hiển thị |
|---|---|
| Chưa có cookie phiên, mở `/admin/*` | Middleware chuyển tới `/admin/login` |
| Đang đọc quyền | "Đang tải…" |
| Phiên hết (401 khi đọc quyền) | "Phiên đăng nhập đã hết." + link "Đăng nhập lại" |
| Lỗi đọc quyền | "Không tải được quyền của bạn. Thử tải lại trang." |
| Không có quyền nào | "Bạn chưa được cấp quyền vào trang quản trị. Nhờ quản trị viên gán vai trò cho bạn." |
| Thiếu quyền của màn | "Bạn chưa được cấp quyền vào mục này." (không phải màn nào cũng có, xem phần E) |
| Tải lỗi (mẫu chung) | "Không tải được {đối tượng}." + "Thử lại" |
| Lưu lỗi (mẫu chung) | Lỗi 400 có `errors`: nối các `message` bằng ". "; 409: lời của API, kèm " ({n} bài)" nếu có; còn lại "Không lưu được. Thử lại." |

- **Đầu trang** (`PageHeader`): route dạng code, H1, một câu mục đích, nút hành động bên phải. Các màn SCR-33, 35b, 35c, 36d, 37b đến 37d không dùng mẫu này.
- **Danh sách:** từ tìm, bộ lọc, số trang nằm trên địa chỉ (`?q=&…&page=`), ghi bằng `replaceState`; đổi lọc thì về trang 1. Phân trang: "Trang {p}/{n} · {total} {đơn vị}", nút "Trước" / "Sau". Mặc định 25 dòng/trang. Lọc rỗng: câu "Không có … khớp." + nút "Xoá bộ lọc". Tìm ở server đợi 300 ms.
- **Không có** toast, phím tắt riêng, skeleton (trừ SCR-39a/b).
- **Hộp thoại** dùng `window.confirm`, trừ hộp tải JSON (SCR-32).

## 2. Khác biệt so với `srs.md` và điểm cần xử lý

### 2.1. Mâu thuẫn với `srs.md`
| # | `srs.md` ghi | Code |
|---|---|---|
| 1 | FR-60: 9 quyền; ROLE-06 là tập con 9 quyền | 14 quyền (mục 1.1) |
| 2 | 4.2: sửa bài, từ, thẻ đều `lesson.edit` | Từ và thẻ dùng `vocab.edit`, `vocab.publish` |
| 3 | 4.2, SCR-39, API-10: cấu hình game thuộc `xp.manage` | `/admin/games` và `/admin/game-config/memory` cần `game.manage` |
| 4 | 1.3: bắt buộc xác nhận khi xuất bản, ẩn | Không hỏi; chỉ hỏi khi xoá khoá, lưu trữ bài, đổi loại cấp, xoá thẻ, rời trang chưa lưu |
| 5 | BR-05: người viết không tự duyệt bài mình | `CmsService.publish` không so tác giả; chỉ cần `lesson.publish`, trạng thái `in_review` và đúng `rowVersion` |
| 6 | 3.2: SCR-32..34 là màn tại `/admin/lessons/new`, `[id]`, `import` | Cả ba chỉ chuyển hướng |
| 7 | 3.2: SCR-37 gồm `/admin/course`, `/admin/course/import` | Hai địa chỉ này chỉ chuyển hướng |
| 8 | 3.2: quyền SCR-35, 36, 37, 38 `[TBD]` | Xác định được, xem mục 0 (đóng được `Q-S02`) |
| 9 | MSG-09 "Bài đã bị người khác sửa. Hãy tải lại." (SCR-32) | Không có chuỗi này; thật là các câu ở SCR-33 E |
| 10 | 1.3: Loading là skeleton; hết phiên về `/welcome` | Admin đa số hiện "Đang tải…"; hết phiên về `/admin/login` |

### 2.2. Lỗi và điểm chưa hoàn thiện thấy khi đọc code
1. Câu "Chọn đáp án": nhóm radio đặt tên theo `prompt` + số lựa chọn (`components/admin/exercise-editor.tsx`), hai câu trùng cả hai (ví dụ hai câu mới còn trống) dùng chung một nhóm, chọn ở câu này làm câu kia mất dấu chọn trên màn.
2. Lỗi theo khuôn bài (zod) trong trình soạn là tiếng Anh, ví dụ "String must contain at least 1 character(s)", "id must be lowercase kebab-case" (`packages/shared/src/lesson.ts`).
3. `/admin` luôn chuyển tới `/admin/courses`; người chỉ có `xp.manage`, `audit.read`… thấy "Không tải được danh sách khoá học." (`app/admin/page.tsx`).
4. Menu "Chủ đề từ" hiện với `program.manage` nhưng màn còn cần `vocab.read`. Ngược lại, người chỉ có `program.manage` không thấy menu "Khoá học" dù API cho phép (`admin-shell.tsx`).
5. Người có `user.manage` mà không có `role.manage` không gán được vai trò (`GET /admin/roles` cần `role.manage`).
6. Panel "Bài nằm trong khoá nào" vẫn cho bấm "Lưu chỗ xếp" khi thiếu quyền; 403 hiện "Không lưu được. Thử lại." (`placements-panel.tsx`).
7. Trình soạn bài thẻ còn nằm ở `/admin/course/*`, link quay lại về "Bộ thẻ từ" dù đi vào từ trang khoá.
8. SCR-39b không có `xp.manage` thì chỉ còn đầu trang và tab, không có câu từ chối.
9. "Thứ tự" ở cài đặt khoá để trống gửi giá trị 0, server từ chối bằng lời mặc định tiếng Anh.

---

## SCR-30. Đăng nhập quản trị

### A. Screen Info
- Full Page, không menu · Công khai · FR-66, BR-101 · API `POST /api/auth/login`.
- Vào: mở `/admin/*` khi chưa có phiên, link "Đăng nhập lại", link ở trang đăng nhập học viên. Ra: thành công thì tải lại toàn trang tới `/admin` (rồi `/admin/courses`).
- Primary Action: "Đăng nhập". Thấy ngay: tiêu đề, hai ô nhập, nút Google.

### C. Components
| ID | Loại | Nhãn | Ràng buộc | Điều kiện, lỗi |
|---|---|---|---|---|
| CMP-30-01 | Tiêu đề | "Đăng nhập quản trị" | | |
| CMP-30-02 | Input text | "Tên đăng nhập hoặc email" | Bắt buộc, ≤ 254, cắt khoảng trắng | |
| CMP-30-03 | Input password | "Mật khẩu" | Bắt buộc, ≤ 200 | |
| CMP-30-04 | Nút chính | "Đăng nhập" / "Đang đăng nhập…" | Khoá khi đang gửi | |
| CMP-30-05 | Chữ | "hoặc" | | |
| CMP-30-06 | Nút Google (chữ tiếp tục với, `locale vi`); môi trường dev không có client id: "Đăng nhập thử (dev)" | | Chỉ một lần đăng nhập chạy tại một thời điểm | Chưa cấu hình: "Đăng nhập chưa được cấu hình." |

### E. UI States
- Server đang ngủ: "Máy chủ đang thức dậy, bạn đợi khoảng 1 phút nhé."
- 400/401 hoặc để trống: "Tên đăng nhập hoặc mật khẩu không đúng." (MSG-02, không lộ lý do, kể cả khi bị khoá).
- 429: "Bạn thử quá nhiều lần. Chờ một lát rồi thử lại." · Lỗi khác: "Không đăng nhập được. Bạn thử lại nhé."
- Server: sai 5 lần thì khoá 15 phút; API auth giới hạn 10 yêu cầu/phút/IP.

## SCR-31. Trang chủ quản trị

### A. Screen Info
`/admin` không có giao diện riêng: chuyển hướng ngay tới `/admin/courses`. Quyền: phiên hợp lệ; khung admin kiểm có ít nhất 1 quyền. Link "Quản trị" ở header trang học chỉ hiện khi có quyền.

### C. Components
Không có (xem khung chung 1.2).

### E. UI States
Theo mục 1.3; xem lỗi 2.2 số 3.

---

## SCR-32. Tất cả bài học

### A. Screen Info
- `/admin/lessons` · Full Page · Xem: `lesson.read_draft` (client và `GET /admin/lessons`); tạo, nhập: `lesson.edit`; tải: `lesson.read_draft` · FR-67, 70, 79.
- Vào: menu. Ra: SCR-33 (tên bài → `/admin/lessons/[id]`), SCR-34, bài mới (`/admin/courses/grammar/units/new/info`).
- Primary Action: "+ Tạo bài mới". Thấy ngay: bộ tìm/lọc, trạng thái từng bài, bản đang xuất bản.

### B. Layout
Đầu trang ("Tất cả bài học", "Soạn, gửi duyệt và xuất bản bài học.") → thanh lọc → bảng → phân trang → thanh chọn dính đáy.

### C. Components
| ID | Loại | Nhãn / Placeholder | Nguồn | Ràng buộc, điều kiện |
|---|---|---|---|---|
| CMP-32-01 | Nút phụ | "Nhập từ file" | | `lesson.edit` |
| CMP-32-02 | Nút chính | "+ Tạo bài mới" | | `lesson.edit` |
| CMP-32-03 | Tìm | "Tìm theo tên hoặc mã bài…" | Input | |
| CMP-32-04 | Lọc | "Trình độ: Tất cả", A1–C2 | Input | |
| CMP-32-05 | Lọc | "Trạng thái: Tất cả", "Bản nháp", "Chờ duyệt", "Đã xuất bản", "Bản cũ", "Đã lưu trữ" | Input | Lọc theo bản mới nhất |
| CMP-32-06 | Bảng | "Mã", "Tên bài", "Cấp", "Trạng thái", "Bản" | Display | Xếp theo cấp rồi thứ tự; thêm "(đã lưu trữ)", "· đang xuất bản v{n}" |
| CMP-32-07 | Checkbox dòng và cả trang | | Input | `lesson.read_draft` |
| CMP-32-08 | Thanh chọn | "Đã chọn {n} bài"; "Chọn cả {m} bài khớp"; "Bỏ chọn"; "Tải JSON" | | Quá 200 bài: "(tối đa 200 bài mỗi lần)", khoá nút |
| CMP-32-09 | Modal | "Tải {n} bài"; "Bản đang xuất bản" ("Đúng như học viên đang thấy.") mặc định / "Bản mới nhất" ("Gồm cả bản nháp và bản chờ duyệt."); "Hủy"; "Tải {m} bài" | | "{mã} chưa từng xuất bản nên sẽ không có trong file."; khoá khi m = 0; Esc đóng |

Tên file: một bài `{mã}.json`, nhiều bài `bai-hoc-yyyy-MM-dd.json`.

### D. Sample Data
| Mã | Tên bài | Cấp | Trạng thái | Bản |
|---|---|---|---|---|
| a1-01-to-be | Động từ to be | A1 | Đã xuất bản | v3 |
| a2-05-past-simple | Quá khứ đơn: kể chuyện cuối tuần của bạn | A2 | Chờ duyệt · đang xuất bản v1 | v2 |
| b1-02-present-perfect | Hiện tại hoàn thành | B1 | Bản nháp | v1 |
| b2-09-passive (đã lưu trữ) | Câu bị động trong IELTS Writing Task 1 | B2 | Đã xuất bản | v4 |

### E. UI States
Tải: "Đang tải…" · Lỗi: "Không tải được danh sách bài." (không có nút thử lại) · Trống: "Chưa có bài nào. Tạo bài đầu tiên." · Lọc rỗng: "Không có bài khớp." · Tải file xong: "Đã tải {tên}." (+ "Không có trong file: {mã} (chưa từng xuất bản | không tìm thấy).") · Không có file: "Chưa tải file nào." · Lỗi tải: "Phiên đăng nhập đã hết. Đăng nhập lại rồi tải tiếp." / "Không tải được. Kiểm tra mạng rồi thử lại."

### F. Interaction & Responsive
Lọc và phân trang tại trình duyệt (25/trang). Lựa chọn giữ qua các trang. Bảng cuộn ngang trên điện thoại.

---

## SCR-33. Trình soạn bài học

### A. Screen Info
- `/admin/courses/[courseId]/units/[unitId]/{info|theory|exercises|preview}`; `unitId=new` là bài chưa lưu; `?v={n}` chọn phiên bản. Bước khác → 404.
- `/admin/lessons/new` → `.../courses/grammar/units/new/info`. `/admin/lessons/[id]?v=` → khoá đầu tiên chứa bài (không có thì `grammar`), hiện "Đang mở bài…".
- Bản nháp giữ ở layout nên đổi bước không mất nội dung.
- Quyền: xem `lesson.read_draft`; lưu, tạo nháp `lesson.edit`; gửi duyệt `lesson.submit`; xuất bản, khôi phục `lesson.publish`; lưu trữ `lesson.archive` (client và server trùng nhau).
- FR-70 đến 75. Primary Action: "Lưu" / "Gửi duyệt" / "Xuất bản". Thấy ngay: trạng thái và số bản, số chỗ cần sửa, bốn bước.

### B. Layout
Thanh trên (link "← Nội dung khoá", H1 = tên bài hoặc "Bài mới", badge, nút) → "Phiên bản" → thông báo → hộp "{n} chỗ cần sửa" (đóng ở bước Xem trước) → tab "Thông tin", "Lý thuyết", "Bài tập", "Xem trước" → nội dung bước.

### C. Components

**Thanh trên và chung**
| ID | Loại | Nhãn | Điều kiện |
|---|---|---|---|
| CMP-33-01 | Badge | "Bản nháp / Chờ duyệt / Đã xuất bản / Bản cũ v{n}"; "Chưa lưu" | |
| CMP-33-02 | Nút | "Tải JSON" (title "Lưu trước khi tải") | Bản đang xuất bản hoặc bản mới nhất; khoá khi chưa lưu |
| CMP-33-03 | Nút | "Lưu" | Bài mới, hoặc bản `draft`/`in_review`; khoá khi không có thay đổi (trừ bài mới) |
| CMP-33-04 | Nút | "Gửi duyệt" | `draft`, `lesson.submit`; khoá khi còn lỗi |
| CMP-33-05 | Nút | "Xuất bản" + gợi ý "Cần gửi duyệt trước" / "Lưu rồi gửi duyệt lại trước" | `draft`/`in_review`, `lesson.publish`; chỉ bật với `in_review` đã lưu và không lỗi |
| CMP-33-06 | Nút | "Sửa (tạo bản nháp mới)" | `published`/`superseded`, `lesson.edit` |
| CMP-33-07 | Nút | "Khôi phục bản này" | `superseded`, `lesson.publish`; tạo bản mới rồi xuất bản, không cần duyệt lại |
| CMP-33-08 | Nút | "Lưu trữ" | `lesson.archive`; xác nhận "Lưu trữ bài này? Bài sẽ biến khỏi lộ trình của học viên." rồi về trang khoá |
| CMP-33-09 | Select | "Phiên bản:" "v{n} · {trạng thái}" | Khi có > 1 bản; chưa lưu thì hỏi |
| CMP-33-10 | Danh sách lỗi | "Phần lý thuyết {i}: …", "Cấp {i}, câu {j}: …" | Bấm thì tới bước và ô tương ứng |

**33a. Thông tin**
| ID | Trường | Bắt buộc, ràng buộc |
|---|---|---|
| CMP-33-11 | "Mã bài (không đổi sau khi tạo)" | `^[a-z0-9]+(-[a-z0-9]+)*$`, không trùng |
| CMP-33-12 | "Slug (đường dẫn)" | Cùng mẫu, không trùng |
| CMP-33-13 | "Tên bài" | ≥ 1 ký tự |
| CMP-33-14 | "Phiên bản nội dung" | Số nguyên ≥ 1 |
| CMP-33-15 | "Trình độ" (A1–C2) | Chỉ bài mới |
| CMP-33-16 | "Thứ tự trong trình độ" | Số nguyên ≥ 1, không trùng trong trình độ; chỉ bài mới |
| CMP-33-17 | "Nhóm trong khoá" | Bài mới trong khoá khác `grammar`, `cefr` |
| CMP-33-18 | "Lộ trình": chip `grammar`, `cefr`, `ielts` | Bài mới trong `grammar`/`cefr`; ≥ 1 |
| CMP-33-19 | Panel "Bài nằm trong khoá nào": "Khoá {i}", "Nhóm trong {khoá}", "Trình độ trong {khoá}" ("Không ghi trình độ"), "Bỏ", "Thêm vào khoá khác", "Lưu chỗ xếp" | Chỉ bài đã lưu; tối đa 20, mỗi khoá một chỗ; lưu riêng, hiệu lực ngay |

Ghi chú panel: "Đổi ở đây có hiệu lực ngay, không cần tạo phiên bản mới. Lộ trình của học viên chỉ lấy bài có trình độ CEFR." Trống: "Bài chưa nằm trong khoá nào." Đổi chỗ bài đã xuất bản cần `lesson.publish`, bài nháp cần `lesson.edit` ("Đổi vị trí bài đang xuất bản cần quyền xuất bản").

**33b. Lý thuyết** (tối thiểu 1 khối)
| ID | Khối (nút thêm "+ …") | Trường |
|---|---|---|
| CMP-33-20 | "Văn bản" | "Tiêu đề (tùy chọn)"; "Nội dung (dùng **đậm** để nhấn mạnh)" bắt buộc |
| CMP-33-21 | "Bảng" | "Tiêu đề (tùy chọn)"; "Tiêu đề cột" (≥ 1, "+ Thêm cột"); "Các hàng" (≥ 1, "+ Thêm hàng"), số ô bằng số cột |
| CMP-33-22 | "Ví dụ" | "Câu tiếng Anh", "Nghĩa tiếng Việt" bắt buộc; "Ghi chú (tùy chọn)" |
| CMP-33-23 | "Mẹo / cảnh báo" | "Loại": "Mẹo" / "Cảnh báo lỗi hay gặp"; "Tiêu đề (tùy chọn)"; "Nội dung" |
| CMP-33-24 | Khối phát âm (chỉ hiện nếu bài đã có) | "Khối phát âm chưa có mẫu soạn trong trang này; sửa bằng JSON." |

Mỗi khối có nút ↑ ↓ × ("Chuyển lên", "Chuyển xuống", "Xóa").

**33c. Bài tập** (tối thiểu 1 cấp, mỗi cấp ≥ 1 câu)
| ID | Thành phần | Nội dung |
|---|---|---|
| CMP-33-25 | Tóm tắt mức | "Dễ: cấp 1 · 3 câu" hoặc "{mức}: chưa có cấp nào (học viên sẽ không thấy mức này)" |
| CMP-33-26 | Đầu cấp | "Cấp {n}"; "Mức độ (bắt buộc)": Dễ, Vừa, Khó; cờ "Mức này được điền sẵn theo quy tắc chia đều ({mức}). Hãy kiểm tra, rồi chọn lại mức hoặc bấm" "Giữ mức này" |
| CMP-33-27 | "Loại bài tập" | "Chọn đáp án", "Điền từ", "Sửa lỗi", "Xếp câu", "Chạm từ", "Dịch", "Viết tự do"; đổi loại hỏi "Đổi loại sẽ xóa các câu hiện có của cấp này. Tiếp tục?" |
| CMP-33-28 | "Tiêu đề cấp", "Hướng dẫn cho học viên" | Bắt buộc |
| CMP-33-29 | Câu "Chọn đáp án" | "Câu hỏi"; "Lựa chọn" (≥ 2, khác nhau: "Hai lựa chọn giống nhau"); "Đáp án đúng"; "Giải thích" |
| CMP-33-30 | "Điền từ" | "Câu (dùng ___ cho chỗ trống)"; "Đáp án chấp nhận" (≥ 1); "Giải thích" |
| CMP-33-31 | "Sửa lỗi" | "Câu có từ sai (tách từ bằng dấu cách)"; "Từ sai chính (chạm để chọn)"; "Từ sai khác cũng được chấp nhận (tùy chọn)"; "Chỉ cần chạm từ sai, không gõ lại (câu bỏ từ)"; "Từ đúng (hoặc ghi chú như “bỏ a”)" ("Đáp án sửa trùng với từ sai"); "Cách gõ khác được chấp nhận (tùy chọn)"; "Từ đúng khi chạm “…”"; "Gợi ý (tùy chọn)"; "Giải thích" |
| CMP-33-32 | "Xếp câu" | "Yêu cầu / nghĩa tiếng Việt"; "Các từ (thứ tự tùy ý)" (≥ 2); "Câu đúng chuẩn"; "Câu đúng khác (tùy chọn)" ("Câu \"…\" không dùng đúng các từ đã cho"); "Giải thích" |
| CMP-33-33 | "Chạm từ" | "Câu (tách từ bằng dấu cách)"; "Từ đúng (chạm để chọn)"; "Giải thích" |
| CMP-33-34 | "Dịch" | "Câu tiếng Việt cần dịch"; "Bản dịch được chấp nhận" (≥ 1); "Bản dịch mẫu (hiển thị)" (gợi ý "Nên có trong danh sách chấp nhận ở trên."); "Gợi ý (tùy chọn)" |
| CMP-33-35 | "Viết tự do" | "Đề bài", "Tiêu chí tự đối chiếu" bắt buộc; "Bài mẫu (tùy chọn)" |
| CMP-33-36 | Nút thêm | "+ Thêm câu"; "+ Cấp {loại}"; "Các cấp hiện có: …" |

**33d. Xem trước:** CMP-33-37: "Xem trước như học viên thấy. Làm bài ở đây không ghi tiến độ, lần làm hay điểm XP."; lý thuyết; "Chọn mức để chạy thử."; thẻ mức "{n} câu"; "← Chọn mức khác"; "Đang xem mức {mức}." Còn lỗi khuôn: "Sửa hết lỗi trước khi xem trước."

### D. Sample Data
Bài `a2-05-past-simple` (slug `past-simple`, "Quá khứ đơn", A2, thứ tự 5, khoá `grammar` + `cefr`); khối Ví dụ "I visited my grandma last Sunday." / "Chủ nhật tuần trước tôi đã thăm bà." (không có ghi chú); Cấp 1 Dễ "Chọn đáp án": "She ___ to school yesterday." lựa chọn `go`, `went`, `goes`, đáp án `went`; Cấp 2 Vừa "Sửa lỗi": "He goed home." từ sai `goed` → `went`; Cấp 3 Khó "Viết tự do" đề 250 từ.

### E. UI States
| Trạng thái | Hiển thị |
|---|---|
| Tải | "Đang tải…" |
| Không mở được / khuôn cũ | "Không tải được bài này, hoặc nội dung đã lưu không còn khớp khuôn bài. Không mở để tránh ghi đè." |
| Chỉ đọc | Các ô bị khoá khi bản `published`/`superseded` hoặc thiếu `lesson.edit` |
| Thành công | "Đã lưu." · "Đã gửi duyệt." · "Đã xuất bản. Học viên thấy ngay." · "Đã khôi phục bản này." · "Đang có bản nháp mở sẵn, đã chuyển tới đó." |
| Thiếu mức | "Chưa xuất bản được: bài chưa có mức nào có cấp bài tập. Hãy chọn mức Dễ, Vừa hoặc Khó cho ít nhất một cấp." |
| Mức chưa xác nhận | "Chưa {gửi duyệt/xuất bản} được: mức của cấp {n} được điền sẵn và chưa xác nhận. Hãy chọn lại mức hoặc bấm \"Giữ mức này\" ở từng cấp đó. Bạn vẫn có thể bấm Lưu để lưu bản nháp." (chuyển tới bước Bài tập) |
| 400 | "Nội dung chưa hợp lệ, xem các lỗi bên dưới."; ví dụ lỗi server: "Không đổi mã bài sau khi tạo", "Mã bài \"…\" đã có", "Slug \"…\" đã có", "Thứ tự {n} ở trình độ {L} đã có" |
| 409 `rowVersion` | "Bài này vừa được người khác sửa." + "Người khác đã lưu bản mới hơn." nút "Tải bản mới (bỏ thay đổi của bạn)". Nội dung đang gõ được giữ tới khi bấm |
| 409 khác | Lời API: "Bản này đã xuất bản, hãy tạo bản nháp mới", "Chỉ bản nháp mới gửi duyệt được", "Bản này đang được xuất bản", "Cần gửi duyệt trước khi xuất bản", "Mã bài hoặc slug đã có" |
| Bài mới | "Không tải được các nhóm của khoá, hãy tải lại trang." · "Khoá này chưa có nhóm nào để xếp bài." |
| Lỗi khác | "Có lỗi, thử lại sau." |

### F. Interaction & Responsive
- Lưu bản `in_review` đưa bản về `draft`, phải gửi duyệt lại. "Gửi duyệt" và "Xuất bản" tự lưu thay đổi trước.
- Rời bài khi chưa lưu (link ngoài bài, đóng tab): "Bạn có thay đổi chưa lưu. Rời đi sẽ mất chúng. Tiếp tục?" hoặc hộp của trình duyệt.
- Bài tạo xong chuyển sang địa chỉ có mã bài, giữ bước đang mở.
- Responsive theo khung chung; không có bố cục riêng.

---

## SCR-34. Nhập bài học

### A. Screen Info
`/admin/lessons/import` chuyển hướng tới `/admin/courses/grammar/import` (SCR-36d). Phần xem trước và tạo nháp bài học dưới đây chạy bên trong SCR-36d. Quyền `lesson.edit` (client; server `POST /admin/lessons/import/preview`, `/import`) · FR-79, BR-10 · Primary: "Tạo {n} bản nháp".

### B. Layout
Bước "1 Chọn file", "2 Xem trước", "3 Kết quả" → bảng → nút.

### C. Components
| ID | Thành phần | Nội dung |
|---|---|---|
| CMP-34-01 | File JSON (chọn ở SCR-36d) | Một bài hoặc mảng bài; mỗi bài ≤ 2 MB: "Bài lớn hơn 2 MB." |
| CMP-34-02 | Chip tổng | "{n} bài mới / thay đổi / giống hệt / đang có nháp / đã lưu trữ / lỗi" |
| CMP-34-03 | Bảng xem trước | "Chọn", "Bài", "Kết quả", "Sẽ làm gì": "Bài mới" → "Tạo bài và bản nháp v1"; "Thay đổi" → "Tạo bản nháp mới"; "Giống hệt" → "Không làm gì"; "Đang có nháp" → "Xử lý bản nháp trước" + "Mở bản nháp" (tab mới); "Đã lưu trữ" → "Bỏ qua"; "Lỗi" → "Không nhập". Chỉ chọn được "Bài mới", "Thay đổi" (chọn sẵn) |
| CMP-34-04 | Chi tiết | "Xem {n} lỗi" + "Sao chép danh sách lỗi"; "Xem khác biệt ({n})" (Thêm/Bỏ/Sửa); cảnh báo "Trường lạ \"x\" sẽ không được lưu" |
| CMP-34-05 | Nút | "Chọn file khác"; "Tạo {n} bản nháp" |
| CMP-34-06 | Bảng kết quả | "Đã tạo" / "Chưa tạo. {lý do}"; "Mở để kiểm tra", "Mở bài đó"; "Kiểm tra lại file này", "Nhập file khác", "Về danh sách bài" |

### D. Sample Data
| Bài | Kết quả |
|---|---|
| a1-99-bai-mau | Bài mới |
| a2-05-past-simple | Thay đổi (3) |
| a1-01-to-be | Giống hệt |
| b1-02-present-perfect | Đang có nháp |
| Bài thứ 5 (không có id) | Lỗi |

### E. UI States
- File hỏng: "File này không phải JSON hợp lệ (dòng {n}). Sửa file rồi chọn lại." · "File không có bài nào."
- Đang chạy: "Giữ trang này mở. File nhiều bài có lúc phải chờ khoảng một phút."; "Đang kiểm tra bài {i}/{n}…"; "Đang tạo bản nháp {i}/{n}…"; bấm link thì hỏi "Đang xử lý file. Rời trang sẽ dừng giữa chừng. Vẫn rời?". Gặp 429 thì chờ 10 giây, thử lại tối đa 7 lần.
- "{n} bài chưa kiểm tra được." + "Kiểm tra lại" · "Chọn ít nhất một bài." / "Không có bài nào nhập được."
- Xong: "Đã tạo {n} bản nháp. {m} bài chưa tạo được. Học viên chưa thấy thay đổi nào."
- Lỗi từng bài: "Bài đã đổi sau khi xem trước, hãy kiểm tra lại file" (409 so `expectedLatest`), "Bài này đã lưu trữ", "Bài này đang có bản nháp, xử lý bản đó trước", "Nội dung giống hệt bản mới nhất", "Phiên đăng nhập đã hết. Đăng nhập lại rồi thử tiếp.", "Bạn không còn quyền nhập bài.", "Gửi quá nhiều yêu cầu. Đợi một phút rồi thử lại.", "Máy chủ báo lỗi ({mã}). Thử lại sau.", "Không gửi được. Kiểm tra mạng rồi thử lại." · Thiếu quyền: "Bạn không có quyền nhập bài."

### F. Interaction & Responsive
Kiểm từng bài một; trùng id/slug/thứ tự giữa các bài trong cùng file đánh dấu lỗi cả hai. Bảng cuộn ngang.

---

## SCR-35a. Kho từ cho game

### A. Screen Info
- `/admin/vocab` · `vocab.read` (client, `GET /admin/vocab`); thêm, nhập: `vocab.edit`; thao tác hàng loạt: `vocab.publish` (`POST /admin/vocab/bulk`) · FR-130.
- Ra: SCR-35b, SCR-35c. Primary: "+ Thêm từ". Thấy ngay: số từ đang đăng theo cấp, bộ lọc, trạng thái.

### B. Layout
Đầu trang ("Kho từ cho game", "Từ dùng trong các trò chơi từ vựng.") → chip theo cấp → lọc → bảng → thanh hàng loạt → phân trang.

### C. Components
| ID | Thành phần | Nhãn / nội dung |
|---|---|---|
| CMP-35a-01 | Nút | "Nhập CSV", "+ Thêm từ" (`vocab.edit`) |
| CMP-35a-02 | Chip | "{cấp}: {n} đang đăng" (A1–C2) |
| CMP-35a-03 | Tìm | "Tìm theo từ hoặc nghĩa…" (≤ 80) |
| CMP-35a-04 | Lọc | "Khoá: Tất cả", "Cấp: Tất cả", "Chủ đề: Tất cả", "Trạng thái: Tất cả" ("Nháp", "Chờ duyệt", "Đang đăng"), checkbox "Chưa rà" |
| CMP-35a-05 | Bảng | "Từ", "Nghĩa", "Loại", "Cấp", "Chủ đề", "Câu ví dụ" (chỉ khi lọc "Chưa rà"), "Trạng thái", "Đã rà" (tên người rà / "Đã rà" / "Chưa"), "Chơi trong" |
| CMP-35a-06 | Chọn + thanh | "Đã chọn {n} từ"; "Ẩn", "Xuất bản", "Đánh dấu đã rà" (`vocab.publish`) |

"Chơi trong": từ khớp `^[a-z]{3,12}$` → "Ghép chữ, Tìm từ, Bắn chữ, Lật thẻ"; khác và ≤ 16 ký tự → "Lật thẻ"; còn lại "Không game nào".

### D. Sample Data
| Từ | Nghĩa | Loại | Cấp | Trạng thái | Chơi trong |
|---|---|---|---|---|---|
| house | ngôi nhà | danh từ | A1 | Đang đăng | cả bốn |
| get along with | hoà thuận với | cụm từ | B1 | Chờ duyệt | Lật thẻ |
| environmental sustainability | bền vững môi trường | cụm từ | C1 | Nháp | Không game nào |
| well-known | nổi tiếng | — | — | Nháp (chưa rà) | Lật thẻ |

### E. UI States
Tải: "Đang tải…" · Lỗi: "Không tải được danh sách từ." + "Thử lại" · Trống: "Không có từ nào." · Lọc rỗng: "Không có từ khớp." · Kết quả hàng loạt: "Đã rà/Đã xuất bản/Đã ẩn {n} từ." và "Không làm được {m} từ:" với lý do "không còn từ này", "vừa được người khác sửa", "trạng thái hiện tại không cho phép", "thiếu loại từ, cấp hoặc chủ đề" · Gián đoạn: "Thao tác bị gián đoạn, một số từ có thể đã được xử lý. Kiểm tra danh sách rồi thử lại."

### F. Interaction & Responsive
Server lọc, 50 từ/trang. Đổi lọc/trang bỏ lựa chọn. Hàng loạt gửi `rowVersion` từng từ, mỗi từ thành bại riêng, không hỏi xác nhận. Khi đang tải lại, checkbox và nút bị khoá.

## SCR-35b. Thêm, sửa từ

### A. Screen Info
- `/admin/vocab/new` (cần `vocab.read` + `vocab.edit`), `/admin/vocab/[id]` (`vocab.read`).
- Server: tạo, gửi duyệt `vocab.edit`; xuất bản, ẩn `vocab.publish`; sửa từ nháp/chờ duyệt `vocab.edit`, sửa từ đang đăng `vocab.publish`.
- Từ mới lưu xong địa chỉ đổi sang `/admin/vocab/{id}` không tải lại. Ra: "← Từ vựng", "Hủy"/"Đóng". FR-130.

### B. Layout
Link quay lại → H1 (từ hoặc "Thêm từ") + badge, "Đã rà: {tên|có}" / "Chưa rà" → ghi chú → form (rộng tối đa 640 px) → nút phải.

### C. Components
| ID | Trường | Mặc định | Ràng buộc và lời lỗi |
|---|---|---|---|
| CMP-35b-01 | "Từ" (chỉ khi thêm; tự chuyển chữ thường; gợi ý "Chữ a-z viết thường, được có dấu cách, gạch nối, dấu nháy; tối đa 40 ký tự. Không sửa được sau khi lưu.") | | Bắt buộc: "Từ gồm chữ thường a-z, có thể có dấu cách, gạch nối hoặc dấu nháy, tối đa 40 ký tự." |
| CMP-35b-02 | "Nghĩa tiếng Việt" | | Bắt buộc, ≤ 80: "Nhập nghĩa của từ.", "Nghĩa tối đa 80 ký tự." |
| CMP-35b-03 | "Loại": "Chưa chọn", danh từ, động từ, tính từ, trạng từ, đại từ, giới từ, liên từ, cụm từ | danh từ | Cần để gửi duyệt/xuất bản: "Chọn từ loại." |
| CMP-35b-04 | "Cấp": "Chưa chọn", A1–C2 | A1 | "Chọn cấp độ." |
| CMP-35b-05 | "Chủ đề": "Chọn chủ đề" + danh sách | trống | "Chọn chủ đề.", "Không có chủ đề này." |
| CMP-35b-06 | "Câu ví dụ tiếng Anh (có thể bỏ)" | | ≤ 160: "Câu ví dụ tối đa 160 ký tự." |
| CMP-35b-07 | "Phiên âm IPA (có thể bỏ)" | | ≤ 80: "Phiên âm tối đa 80 ký tự." |
| CMP-35b-08 | "Thuộc khoá" (checkbox các khoá) | không chọn | ≤ 20: "Không có khoá này." |
| CMP-35b-09 | "Để xuất bản cần loại từ, cấp và chủ đề. Chơi được trong: …" | | |
| CMP-35b-10 | Nút "Lưu nháp"/"Lưu", "Gửi duyệt", "Xuất bản", "Ẩn khỏi game" | | Xem bảng dưới |

| Trạng thái từ | Sửa được | Nút (khi đủ quyền) |
|---|---|---|
| Mới | `vocab.edit` | Lưu nháp, Gửi duyệt, Xuất bản |
| Nháp | `vocab.edit` | Lưu nháp, Gửi duyệt, Xuất bản |
| Chờ duyệt | `vocab.edit` | Lưu nháp, Xuất bản |
| Đang đăng | `vocab.publish` | Ẩn khỏi game, Lưu |

"Lưu" khoá khi không đổi gì. "Gửi duyệt", "Xuất bản" lưu thay đổi trước rồi đổi trạng thái.

### D. Sample Data
`get along with` · "hoà thuận với" · cụm từ · B1 · feelings · "I get along with my sister." · IPA trống · khoá IELTS.

### E. UI States
- "Đang tải…" · "Không có từ này." + "Về danh sách" · "Không tải được từ này." + "Thử lại".
- Ghi chú: "Lưu là các ván mới hiện nội dung mới ngay." (đang đăng); "Lưu thay đổi sẽ đưa từ về nháp, cần gửi duyệt lại." (chờ duyệt).
- Thành công: "Đã lưu nháp.", "Đã lưu.", "Đã gửi duyệt.", "Đã xuất bản.", "Đã ẩn khỏi game."
- Trùng từ: "Từ này đã có." + link "Mở từ “…”".
- 409 `rowVersion`: "Từ này vừa được người khác sửa." + "Tải bản mới" (thay chữ đang gõ). 409 khác: "Trạng thái hiện tại của từ không cho làm thao tác này."
- "Bạn không có quyền làm thao tác này." · "Phiên đăng nhập đã hết. Đăng nhập lại rồi thử lại." · "Đã lưu nội dung nhưng chưa đổi được trạng thái. Thử lại." · "Không thực hiện được. Kiểm tra mạng rồi thử lại."

### F. Interaction & Responsive
Kiểm dữ liệu khi bấm nút (trừ "Ẩn"), lỗi hiện dưới ô. Form một cột. Không cảnh báo rời trang khi chưa lưu.

## SCR-35c. Nhập từ từ CSV

### A. Screen Info
`/admin/vocab/import` · `vocab.read` + `vocab.edit` (client, `POST /admin/vocab/import`) · vào từ "Nhập CSV", ra "← Kho từ", "Xem các từ nháp" (`?status=draft`) · Primary: "Tạo {n} từ nháp" · FR-130.

### C. Components
| ID | Thành phần | Nội dung |
|---|---|---|
| CMP-35c-01 | Mô tả | H1 "Nhập từ từ file CSV"; "File UTF-8, dòng đầu là tên cột, tối đa 500 dòng. Từ mới được tạo thành bản nháp." |
| CMP-35c-02 | Select "Gắn vào khoá" | "Không gắn khoá" (mặc định) + các khoá |
| CMP-35c-03 | "File CSV" | Cột: `word`, `meaningVi` (bắt buộc), `pos`, `level`, `topic`, `exampleEn`, `ipa`; `pos` dùng mã `n, v, adj, adv, pron, prep, conj, phrase` |
| CMP-35c-04 | "Tải file mẫu" | `tu-mau.csv` |
| CMP-35c-05 | Xem trước | "{n} dòng: {a} từ mới, {b} dòng lỗi."; cột "Dòng", "Từ", "Kết quả": "Sẽ tạo nháp", "Đã có, bỏ qua", "Trùng trong file, bỏ qua", "Lỗi: {trường}: {lời}"; 25 dòng/trang |
| CMP-35c-06 | Nút | "Chọn file khác", "Tạo {n} từ nháp" (khoá khi n = 0) |

### E. UI States
"Dòng đầu phải có cột word và meaningVi." · "Không có cột: …." · "File không có dòng nào." · "Mỗi lần nhập tối đa 500 dòng." · Lỗi server: lời của API, hoặc "Không gửi được file, hãy thử lại." · Xong: "Đã tạo {n} từ nháp." · Thiếu quyền: "Bạn chưa được cấp quyền vào mục này."

---

## SCR-36a. Khoá học

### A. Screen Info
- `/admin/courses` · Xem: `lesson.read_draft` hoặc `vocab.read` hoặc `program.manage` (server); tạo: `program.manage` (client, `POST /admin/programs`) · FR-131, FR-08.
- Ra: SCR-36b, 36c. Primary: "Tạo khoá". Thấy ngay: tên, trạng thái, số bài.

### B. Layout
Đầu trang ("Khoá học", "Mỗi khoá gom bài học và bài thẻ theo nhóm riêng của nó.") → form tạo (khi mở) → lọc → bảng → phân trang.

### C. Components
| ID | Thành phần | Nhãn, ràng buộc |
|---|---|---|
| CMP-36a-01 | Nút "Tạo khoá" / "Đóng" | `program.manage` |
| CMP-36a-02 | "Mã khoá (không đổi được sau khi tạo)" (placeholder `toeic`) | Bắt buộc, ≤ 40, kebab-case: "Chỉ gồm chữ thường không dấu, số và gạch nối"; trùng: "Mã khoá đã có" |
| CMP-36a-03 | "Tên khoá" | Bắt buộc, ≤ 60: "Chưa nhập tên" |
| CMP-36a-04 | "Mô tả" | ≤ 300 |
| CMP-36a-05 | "Thang trình độ" | "Không dùng thang" mặc định |
| CMP-36a-06 | "Trạng thái" | "Đang soạn" (mặc định), "Đang mở", "Ẩn" |
| CMP-36a-07 | Nút "Tạo khoá" (form "Khoá mới") | Thứ tự tự lấy lớn nhất + 1 |
| CMP-36a-08 | Lọc | "Tìm theo tên hoặc mã…"; "Trạng thái: Tất cả" |
| CMP-36a-09 | Bảng | "Khoá" (+ "· có sẵn"), "Mã", "Thang" (—), "Số bài", "Trạng thái", link "Cài đặt" |

### D. Sample Data
| Khoá | Mã | Thang | Số bài | Trạng thái |
|---|---|---|---|---|
| Ngữ pháp · có sẵn | grammar | CEFR | 42 | Đang mở |
| Từ vựng CEFR · có sẵn | cefr | CEFR | 58 | Đang mở |
| IELTS · có sẵn | ielts | CEFR | 12 | Đang mở |
| TOEIC cho người mới bắt đầu đi làm | toeic | — | 0 | Đang soạn |

### E. UI States
"Đang tải…" · "Không tải được danh sách khoá học." + "Thử lại" · "Chưa có khoá nào." · "Không có khoá nào khớp."

### F. Interaction & Responsive
Lọc, phân trang tại trình duyệt. Khoá mới chưa hiện cho học viên (FEAT-039).

## SCR-36b. Nội dung khoá

### A. Screen Info
- `/admin/courses/[courseId]` · Xem như SCR-36a; server chỉ trả loại bài người dùng đọc được (`lesson.read_draft` cho bài học, `vocab.read` cho bài thẻ).
- Đổi thứ tự (`PUT …/groups/{groupId}/order`): bài đã xuất bản cần `lesson.publish`/`vocab.publish`, bài chưa xuất bản cần `lesson.edit`/`vocab.edit`.
- Ra: bài học → SCR-33 bước Thông tin; bài thẻ → SCR-37d; SCR-36c, 36d, 36e. Primary: "+ Bài học mới". FR-131.

### B. Layout
Đầu trang (tên khoá, "Bài học và bài thẻ của khoá, theo nhóm.") → tab "← Mọi khoá", "Nội dung", "Nhóm và cài đặt" → 5 bộ lọc → mỗi nhóm một bảng "{tên} ({số})" → phân trang.

### C. Components
| ID | Thành phần | Nội dung |
|---|---|---|
| CMP-36b-01 | "Nhập file" | `lesson.edit` hoặc (`vocab.edit` + `vocab.read`) |
| CMP-36b-02 | "+ Bài thẻ mới" | `vocab.edit` + `vocab.read` |
| CMP-36b-03 | "+ Bài học mới" | `lesson.edit` |
| CMP-36b-04 | Lọc | "Tìm theo tên bài…" (tìm cả mã); "Nhóm: Tất cả"; "Loại: Tất cả" ("Bài học", "Bài thẻ"); "Trạng thái: Tất cả" ("Nháp", "Chờ duyệt", "Đã xuất bản", "Có bản nháp mới", "Đang ẩn", "Đã lưu trữ"); "Trình độ: Tất cả" |
| CMP-36b-05 | Bảng | "Bài", "Loại", "Trình độ" (—), "Trạng thái", "Thứ tự" |
| CMP-36b-06 | Nút ↑ ↓ ("Đưa {bài} lên/xuống") | Chỉ hiện khi không tìm và không lọc loại, trạng thái, trình độ; lưu ngay |

### D. Sample Data
Nhóm "A1 (3)": "Động từ to be" (Bài học, A1, Đã xuất bản) · "Gia đình, bài 1" (Bài thẻ, A1, Chờ duyệt) · "Mạo từ a/an" (Bài học, —, Có bản nháp mới). Nhóm "A2 (1)": "Quá khứ đơn" (Nháp).

### E. UI States
"Đang tải…" · "Không tải được nội dung khoá." + "Thử lại" · "Khoá chưa có bài nào." · "Không có bài nào khớp." · Lỗi đổi thứ tự: 409 "Danh sách bài trong nhóm đã đổi, hãy tải lại trang" (trang tự đọc lại); 403 và lỗi khác hiện "Không lưu được. Thử lại."

### F. Interaction & Responsive
Phân trang 25 bài tính trên cả khoá, rồi chia theo nhóm. Nhóm không có bài ở trang đó bị ẩn. Bảng cuộn ngang.

## SCR-36c. Cài đặt khoá và nhóm

### A. Screen Info
- `/admin/courses/[courseId]/settings` · `program.manage` (client; server `PUT`/`DELETE programs/:id`, `PUT …/groups`) · Vào: tab hoặc link "Cài đặt" · FR-131.
- Primary: "Lưu cài đặt" / "Lưu nhóm". Thấy ngay: tên, trạng thái, danh sách nhóm kèm số bài.

### B. Layout
Đầu trang ("Tên, thang trình độ và các nhóm của khoá.") → tab → thẻ "Cài đặt" → thẻ "Nhóm".

### C. Components
| ID | Thành phần | Ràng buộc |
|---|---|---|
| CMP-36c-01 | "Tên khoá" | Bắt buộc, ≤ 60 |
| CMP-36c-02 | "Mô tả" | ≤ 300 |
| CMP-36c-03 | "Thang trình độ" | Không đổi được khi còn bài xếp theo thang: "Khoá còn bài đang xếp theo trình độ của thang hiện tại" |
| CMP-36c-04 | "Thứ tự" (số, ≥ 1) | |
| CMP-36c-05 | "Trạng thái" | "Đang soạn", "Đang mở", "Ẩn" |
| CMP-36c-06 | "Xoá khoá" (đỏ), "Lưu cài đặt" | Khoá hệ thống không có nút xoá; xác nhận "Xoá khoá \"{tên}\"?" |
| CMP-36c-07 | Dòng nhóm: "Mã" (chỉ đọc nếu đã lưu), "Tên", "Mô tả", "{n} bài", ↑ ↓, "Bỏ" | Mã ≤ 40 kebab-case, không trùng; tên ≤ 60; mô tả ≤ 200; tối đa 100 nhóm; "Bỏ" khoá khi còn bài (title "Chuyển bài đi trước khi bỏ nhóm") |
| CMP-36c-08 | "Thêm nhóm"; "Lấy từ mẫu…": "Trình độ CEFR (A1–C2)", "Kỹ năng IELTS", "TOEIC Part 1–7" | Mẫu chỉ thêm mã chưa có |
| CMP-36c-09 | "Lưu nhóm" | Lưu cả danh sách |

### D. Sample Data
Khoá TOEIC: "TOEIC", mô tả trống, "Không dùng thang", thứ tự 4, "Đang soạn". Nhóm: `part-1` "Part 1" 0 bài … `part-5` "Part 5: Hoàn thành câu" 12 bài (nút Bỏ bị khoá).

### E. UI States
"Đang tải…" · "Không tải được khoá học." + "Thử lại" · "Chưa có nhóm nào. Thêm từng nhóm hoặc lấy từ mẫu." · "Đã lưu." · "Đã lưu nhóm." · 409 `rowVersion`: "Người khác vừa sửa, hãy tải lại trang" (không có nút tải lại, giữ chữ đang gõ) · "Không xoá được khoá có sẵn của hệ thống" · "Khoá còn bài, hãy chuyển bài đi trước ({n} bài)" · "Nhóm còn bài, hãy chuyển bài đi trước ({n} bài)" · "Có hai nhóm trùng mã", "Không đổi được mã nhóm" · Thiếu quyền: "Bạn chưa được cấp quyền vào mục này."

### F. Interaction & Responsive
Lưu cài đặt và lưu nhóm dùng chung `rowVersion` của khoá; lưu thành công thì cập nhật cho cả hai form. Xoá xong về `/admin/courses`.

## SCR-36d. Nhập file

### A. Screen Info
`/admin/courses/[courseId]/import` · `lesson.edit` (file bài) hoặc `vocab.read` + `vocab.edit` (file bộ thẻ) · vào từ "Nhập file", ra "← {tên khoá}" · FR-79, 131. Phần xem trước bài học: SCR-34.

### B. Layout
Link quay lại → H1 "Nhập vào {khoá}" → "Nhận file bài học hoặc file bộ thẻ. Nhập chỉ tạo bản nháp." → chọn nhóm, trình độ, file → phần xem trước.

### C. Components
| ID | Thành phần | Nội dung |
|---|---|---|
| CMP-36d-01 | "Nhóm" | "Theo nội dung file" + nhóm; khoá sau khi chọn file |
| CMP-36d-02 | "Trình độ" | Chỉ khi khoá có thang; cần chọn nhóm trước |
| CMP-36d-03 | Ghi chú | "Nhóm chọn ở đây chỉ áp dụng cho bài tạo mới; bài đã có giữ nguyên chỗ xếp. Với file bộ thẻ, bài vào bộ thẻ của nhóm; số bài (order) đã có bài khác thì file bị từ chối." |
| CMP-36d-04 | "File JSON" (chọn nhiều) | File có khoá `deck` là bộ thẻ, còn lại là bài học |
| CMP-36d-05 | Xem trước bộ thẻ | "{tên bộ} · {cấp \| không có trình độ}"; "Bài", "Số thẻ", "Kết quả": "Bài mới", "Có thay đổi", "Giống hệt, bỏ qua" |
| CMP-36d-06 | Nút | "Nhập {n} bài" / "Cập nhật thông tin bộ"; "Chọn file khác" |

File bộ thẻ: `deck {id (≤ 60, kebab), level?, title (≤ 80), order (1–999)}`, `lessons` 1–200, mỗi bài theo giới hạn ở SCR-37b; mỗi file < 2 MB.

### D. Sample Data
File `cefr-a1-family.json`: "Gia đình · A1"; "Bài 1" 8 thẻ "Bài mới"; "Bài 2" 10 thẻ "Có thay đổi".

### E. UI States
"Đang tải…" · "Không tải được khoá." + "Thử lại" · "Bạn chưa có quyền nhập bộ thẻ." / "Bạn chưa có quyền nhập bài học." · "Khi đã chọn nhóm, mỗi lần chỉ nhập một file bộ thẻ." · "Mỗi lần một file bài học (một file có thể chứa nhiều bài)." · "{file} lớn hơn 2 MB. Hãy chia bộ thành nhiều file." · "{file} không phải JSON hợp lệ." · "{file}: {đường dẫn}: {lời}" · "Không gửi được {file}, hãy thử lại." · "Đã nhập thành bản nháp: …" (khi file sau lỗi) · "Bộ mới cần trình độ, hoặc chọn khoá và nhóm" · "Tên, cấp và thứ tự của bộ đã có chỉ đổi khi người có quyền xuất bản nhập file." · Xong: "Đã nhập {n} bài thành bản nháp." + "Xem và xuất bản" (`/admin/course/decks`) · Không có quyền nào: "Bạn chưa được cấp quyền vào mục này."

### F. Interaction & Responsive
Mọi file được kiểm (`dryRun`) trước, rồi mới nhập lần lượt theo tên file. Server nhập bộ thẻ cần `vocab.read` + `vocab.edit`.

## SCR-36e. Bài thẻ mới trong khoá

### A. Screen Info
`/admin/courses/[courseId]/cards/new` · `vocab.read` + `vocab.edit` · vào từ "+ Bài thẻ mới" · lưu xong mở SCR-37d · FR-131, AC17 (FEAT-038). Primary: "Lưu nháp".

### B. Layout
Form bài thẻ chung (SCR-37b) với thẻ đầu "Chỗ xếp trong {khoá}".

### C. Components
| ID | Thành phần | Ràng buộc |
|---|---|---|
| CMP-36e-01 | "Nhóm" | Mặc định nhóm đầu |
| CMP-36e-02 | "Trình độ" | Khi khoá có thang; mặc định mức đầu |
| CMP-36e-03 | Form bài | CMP-37b-03 đến 09 |

### D. Sample Data
Khoá IELTS, nhóm "Writing", trình độ B2, bài "Từ nối Task 2" gồm 4 thẻ: however, moreover, therefore, whereas.

### E. UI States
"Đang tải…" · "Không tải được khoá." + "Thử lại" · "Khoá chưa có nhóm nào. Thêm nhóm trong phần cài đặt khoá trước." · còn lại như SCR-37b.

### F. Interaction & Responsive
Nhóm chưa có bộ thẻ thì server tự tạo bộ cho nhóm; bài nhận số kế tiếp trong bộ.

## SCR-36f. Soạn bước của bài
Route `/admin/courses/[courseId]/units/[unitId]/[step]` chính là SCR-33 (33a đến 33d).

---

## SCR-37. Nhóm màn "Khoá từ vựng" cũ (`/admin/course/*`)

| Route | Tình trạng |
|---|---|
| `/admin/course` | Chuyển hướng tới `/admin/courses/cefr` |
| `/admin/course/import` | Chuyển hướng tới `/admin/courses/cefr/import` |
| `/admin/course/decks` | **Còn chạy** (SCR-37a), nhưng menu "Bộ thẻ từ" trỏ `/admin/course` nên không dẫn tới màn này; vào bằng link quay lại hoặc gõ địa chỉ |
| `/admin/course/new` | **Còn chạy** (SCR-37b) |
| `/admin/course/decks/[deckId]/new` | **Còn chạy** (SCR-37c) |
| `/admin/course/lessons/[id]` | **Còn chạy và đang là nơi sửa bài thẻ** (SCR-37d), được SCR-36b, 36e, 40c trỏ tới |

Nút "Nhập file" trên SCR-37a đi qua địa chỉ chuyển hướng. Việc gộp hẳn vào SCR-36 chưa làm.

## SCR-37a. Bộ thẻ từ

### A. Screen Info
`/admin/course/decks` · `vocab.read` (client, `GET /admin/course`); thêm: `vocab.edit`; xuất bản, ẩn: `vocab.publish`; gửi duyệt: `vocab.edit` · Primary: "Thêm bộ". Thấy ngay: trạng thái từng bài, số bản nháp chờ.

### B. Layout
Đầu trang ("Bộ thẻ từ", "Bộ thẻ từ theo trình độ trong lộ trình.") → lọc → mỗi bộ một thẻ có bảng → phân trang (10 bộ/trang).

### C. Components
| ID | Thành phần | Nội dung |
|---|---|---|
| CMP-37a-01 | "Nhập file", "Thêm bộ" | `vocab.edit` |
| CMP-37a-02 | Lọc | "Tìm theo tên bộ hoặc tên bài…"; "Trình độ: Tất cả"; "Trạng thái: Tất cả" ("Nháp", "Chờ duyệt", "Đang đăng", "Đang đăng, có bản sửa", "Đã ẩn") |
| CMP-37a-03 | Đầu bộ | "{tên} · {cấp \| không có trình độ}"; "Thêm bài"; "Tải JSON" (`{mã bộ}.json`); "Xuất bản mọi bản nháp" / "Xuất bản cả bộ: {n} bản nháp" |
| CMP-37a-04 | Bảng | "Bài", "Số thẻ", "Trạng thái"; "Gửi duyệt" (nháp / có bản sửa), "Xuất bản" (chưa "Đang đăng"), "Ẩn" (học viên đang thấy) |

### D. Sample Data
Bộ "Gia đình · A1": "Bài 1" 8 thẻ Đang đăng; "Bài 2" 10 thẻ Đang đăng, có bản sửa; "Bài 3" 4 thẻ Nháp. Bộ "TOEIC part-5 · không có trình độ": "Từ loại" 40 thẻ Chờ duyệt.

### E. UI States
"Đang tải…" · "Không tải được danh sách." · "Chưa có bộ từ nào. Bấm “Thêm bộ” để soạn bằng tay, hoặc “Nhập file”." · "Không có bộ hay bài khớp." · 409: "Bài này vừa được người khác sửa." / "Bài này chưa đăng nên không ẩn được." / "Không có bản nháp để gửi duyệt." · "Không làm được, hãy thử lại." · Thiếu quyền: "Bạn chưa được cấp quyền vào mục này."

### F. Interaction & Responsive
Mọi thao tác gửi `rowVersion`, xong đọc lại danh sách; không hỏi xác nhận. "Xuất bản cả bộ" bỏ qua bài đang ẩn.

## SCR-37b. Thêm bộ từ (kèm bài đầu)

### A. Screen Info
`/admin/course/new` · `vocab.read` + `vocab.edit` · lưu xong mở SCR-37d · Primary: "Lưu nháp" · FR-131.

### B. Layout
"← Bộ thẻ từ" → H1 "Thêm bộ từ" → "Lưu chỉ tạo bản nháp. Người học thấy bài sau khi bạn xuất bản." → thẻ "Bộ từ" → "Tên bài" → các thẻ "Thẻ {n}" → "+ Thêm thẻ" → nút.

### C. Components
| ID | Trường | Bắt buộc, ràng buộc |
|---|---|---|
| CMP-37b-01 | "Tên bộ", "Mã bộ" (gợi ý "Chữ thường không dấu, số và gạch ngang. Không đổi được sau khi tạo."; tự sinh `cefr-{cấp}-{tên}`) | Tên ≤ 80; mã ≤ 60: "Chỉ chữ thường, số và dấu gạch ngang" |
| CMP-37b-02 | "Cấp" (A1 mặc định), "Thứ tự" (1) | Thứ tự 1–999 |
| CMP-37b-03 | "Tên bài" | ≤ 80 |
| CMP-37b-04 | "Từ", "Loại từ" (Danh từ mặc định; 13 loại: Danh từ, Động từ, Tính từ, Trạng từ, Đại từ, Giới từ, Liên từ, Mạo từ, Từ hạn định, Số từ, Động từ khuyết thiếu, Thán từ, Cụm từ) | Từ ≤ 40 |
| CMP-37b-05 | "Phiên âm (IPA)" | ≤ 80; dấu `/` hai đầu được tự bỏ; "IPA có ký tự ngoài bộ cho phép (không ghi dấu /)" |
| CMP-37b-06 | "Nghĩa" | ≤ 120 |
| CMP-37b-07 | "Ghi chú (có thể bỏ)" | ≤ 400 |
| CMP-37b-08 | "Ví dụ {k} (tiếng Anh)", "Ví dụ {k} (nghĩa)"; "+ Thêm ví dụ"; × | 1–3 ví dụ, mỗi ô ≤ 200 |
| CMP-37b-09 | Thẻ: ↑ ↓ ×; "+ Thêm thẻ" | 4–40 thẻ; trùng từ cùng loại: "Trùng thẻ \"{từ}\"" |
| CMP-37b-10 | "Huỷ" (chỉ khi sửa), "Lưu nháp" | |

### D. Sample Data
Bộ "Gia đình", mã `cefr-a1-gia-dinh`, A1, thứ tự 2. Thẻ: mother · Danh từ · ˈmʌðɚ · "mẹ" · "My mother cooks well." / "Mẹ tôi nấu ăn ngon." (+ father, sister, brother).

### E. UI States
"Không được để trống", "Tối đa {n} ký tự", "Cần ít nhất 4 thẻ" · "Còn {n} ô chưa đúng, xem chữ đỏ ở từng ô." · "Mã bộ này đã có, hãy chọn mã khác." · "Không còn bộ này." · "Không lưu được. Kiểm tra mạng rồi thử lại." · Thiếu quyền: "Bạn chưa được cấp quyền vào mục này."

### F. Interaction & Responsive
Kiểm khi bấm lưu, sau đó kiểm khi gõ. Xoá thẻ đã gõ hỏi "Xóa thẻ \"{từ}\"?" hoặc "Xóa thẻ {n}?". Rời trang (đóng tab, link, nút Back) khi chưa lưu: "Bạn có thay đổi chưa lưu. Rời đi sẽ mất chúng. Tiếp tục?"; huỷ: "Bạn có thay đổi chưa lưu. Huỷ sẽ mất chúng. Tiếp tục?". Ô trong `.adm-inline` xuống dòng trên màn hẹp.

## SCR-37c. Thêm bài vào bộ

### A. Screen Info
`/admin/course/decks/[deckId]/new` · `vocab.read` + `vocab.edit` · vào từ "Thêm bài" · lưu xong mở SCR-37d. H1 "Thêm bài".

### C. Components
Dùng CMP-37b-03 đến 10. Mở đầu với 4 thẻ trống.

### E. UI States
Như SCR-37b. Bộ không còn: "Không còn bộ này." (báo khi lưu).

## SCR-37d. Xem và sửa bài thẻ

### A. Screen Info
`/admin/course/lessons/[id]` · Xem `vocab.read` (`GET /admin/course/lessons/:id`); sửa, gửi duyệt `vocab.edit` · ra "← Bộ thẻ từ" · Primary: "Sửa bài".

### B. Layout
Link → H1 tên bài + nút → "{trạng thái} · {n} thẻ · đang xem bản nháp" → bảng thẻ → panel chỗ xếp.

### C. Components
| ID | Thành phần | Nội dung |
|---|---|---|
| CMP-37d-01 | "Gửi duyệt" | `vocab.edit`, trạng thái nháp hoặc có bản sửa |
| CMP-37d-02 | "Sửa bài" | `vocab.edit`; mở form CMP-37b-03 đến 10 với H1 "Sửa bài" |
| CMP-37d-03 | Bảng | "Từ" (từ, /IPA/, loại), "Nghĩa", "Ghi chú và ví dụ"; ưu tiên bản nháp |
| CMP-37d-04 | Panel "Bài nằm trong khoá nào" | Như CMP-33-19; server: "Không đổi được nhóm và trình độ gốc của bài thẻ" |

Màn này không có nút xuất bản, ẩn (ở SCR-37a).

### D. Sample Data
"Gia đình, bài 1" · "Đang đăng, có bản sửa · 8 thẻ · đang xem bản nháp"; thẻ mother /ˈmʌðɚ/ Danh từ "mẹ".

### E. UI States
"Đang tải…" · "Không tải được bài này." · Gửi lỗi: lời 409 hoặc "Không gửi được, hãy thử lại." · Sửa trùng lúc người khác (so `rowVersion` trước khi ghi, ở client): "Bài này vừa được người khác sửa. Hãy chép lại phần vừa gõ rồi tải lại trang."

### F. Interaction & Responsive
Lưu đi qua endpoint nhập (chỉ ghi bài đó), tạo bản nháp; sửa bài đã gửi duyệt đưa về nháp. Cảnh báo rời trang như SCR-37b.

---

## SCR-38a. Thang trình độ

### A. Screen Info
`/admin/config/levels` · `program.manage` (client; server `POST`/`PUT level-scales`; `GET` mở cho người đọc nội dung) · FR-67, 131 · Primary: "Thêm thang".

### B. Layout
Đầu trang ("Thang trình độ", "Các mức dùng để xếp bài trong khoá.") → form thang mới (khi mở) → tìm → mỗi thang một form → phân trang.

### C. Components
| ID | Thành phần | Ràng buộc |
|---|---|---|
| CMP-38a-01 | "Thêm thang" / "Đóng" | |
| CMP-38a-02 | "Tìm theo tên thang hoặc mã mức…" | Tìm cả mã thang |
| CMP-38a-03 | "Mã thang" (thang mới, placeholder `toeic-band`) | ≤ 40: "Mã thang chỉ gồm chữ thường không dấu, số và gạch nối"; trùng "Mã thang đã có" |
| CMP-38a-04 | "Tên thang" | Bắt buộc, ≤ 60 |
| CMP-38a-05 | "Mã mức {i}" (chỉ đọc khi đang dùng), "Tên mức {i}" (trống lấy mã), "{n} bài", "Bỏ" | Mã 1–12 ký tự, không trùng ("Có hai mức trùng mã"); 1–30 mức; "Bỏ" khoá khi đang dùng hoặc còn 1 mức |
| CMP-38a-06 | "Thêm mức", "Lưu thang" | |

### D. Sample Data
"CEFR": A1 (12 bài), A2 (20), B1 (18), B2 (9), C1 (0), C2 (0). "TOEIC band": `450` "Cơ bản 450+", `650`, `850`.

### E. UI States
"Đang tải…" · "Không tải được thang trình độ." + "Thử lại" · "Không có thang nào khớp." · "Người khác vừa sửa, hãy tải lại trang" · "Mức đang được dùng, hãy chuyển bài sang mức khác trước ({n} bài)" · Thiếu quyền: "Bạn chưa được cấp quyền vào mục này." Không có nút xoá cả thang và không có câu báo đã lưu (danh sách tự tải lại).

### F. Interaction & Responsive
Mỗi thang lưu riêng, có `rowVersion`. Không đổi thứ tự mức được trên màn này.

## SCR-38b. Chủ đề từ

### A. Screen Info
`/admin/config/topics` · client cần `vocab.read` + `program.manage`; server `GET topics` cần `vocab.read`, `PUT` cần `program.manage` · FR-130 · Primary: "Lưu danh sách chủ đề".

### C. Components
| ID | Thành phần | Ràng buộc |
|---|---|---|
| CMP-38b-01 | "Mã (chữ a-z)" | 1–30: "Mã chủ đề gồm 1-30 chữ thường a-z, không dấu."; "Mã chủ đề bị trùng." |
| CMP-38b-02 | "Tên chủ đề mới" + "Thêm vào danh sách" | 1–40: "Nhập tên chủ đề." |
| CMP-38b-03 | "Tìm theo tên hoặc mã…" | |
| CMP-38b-04 | Bảng "Mã", "Tên" (sửa tại chỗ, ≤ 40), "Số từ", "Bỏ" | "Bỏ" khoá khi số từ > 0 |
| CMP-38b-05 | "Lưu danh sách chủ đề" | Khoá khi chưa đổi; tối đa 200 chủ đề |

### E. UI States
Đầu trang "Chủ đề từ", "Chủ đề dùng để xếp từ trong kho."; ghi chú "Chủ đề đang có từ thì không bỏ được." · "Đang tải…" · "Không tải được chủ đề." + "Thử lại" · "Không có chủ đề nào khớp." · 409: "Danh sách chủ đề vừa được người khác sửa, hãy tải lại." / "Không bỏ được chủ đề đang có từ: …." · Thiếu quyền: "Bạn chưa được cấp quyền vào mục này." Không cảnh báo rời trang.

---

## SCR-39a. Điểm XP bài học

### A. Screen Info
`/admin/xp/lessons` (`/admin/xp` chuyển tới) · `xp.manage` (client; `GET`/`PUT /admin/xp-config`) · tab "XP bài học" / "XP trò chơi" · FR-132 · Primary: "Lưu".

### C. Components
| ID | Thành phần | Ràng buộc |
|---|---|---|
| CMP-39a-01 | Đầu trang "Điểm XP bài học", "XP người học nhận khi qua một mức của bài."; ghi chú "Điểm nhận được khi đạt một mức lần đầu của mỗi bài. Đổi giá trị chỉ áp dụng cho các lần đạt sau đó." | |
| CMP-39a-02 | "Đang dùng: Dễ 10 · Vừa 20 · Khó 30" | |
| CMP-39a-03 | "Dễ", "Vừa", "Khó" | Số nguyên 0–1000: "Nhập số nguyên từ 0 đến 1000"; bằng 0: "Mức này sẽ không thưởng XP." |
| CMP-39a-04 | "Sẽ đổi" ("Dễ: 10 → 15") | |
| CMP-39a-05 | "Lưu" / "Đang lưu…", "Đã lưu", "Chưa có thay đổi." | |
| CMP-39a-06 | "Cập nhật lần cuối: {giờ vi-VN}. Học viên thấy giá trị mới trong tối đa 30 giây." | |

### E. UI States
- Skeleton 3 dòng · "Không tải được điểm XP." + "Thử lại" · "Bạn chưa được cấp quyền xem điểm XP." · Thiếu quyền: "Bạn chưa được cấp quyền vào mục này."
- 409: "Có người vừa sửa cấu hình XP." + "Giá trị mới: …" + "Tải giá trị mới (bỏ thay đổi của bạn)" / "Giữ giá trị của tôi và lưu lại" (nút này chỉ nhận `rowVersion` mới, còn phải bấm "Lưu").
- "Cấu hình đã đổi từ lúc bạn mở trang. Tải lại rồi nhập lại giá trị." + "Tải lại" · "Giá trị chưa hợp lệ." · "Chưa đọc được phản hồi của máy chủ, nên chưa rõ đã lưu hay chưa. Đang tải lại giá trị hiện tại, hãy kiểm tra." · "Không lưu được. Kiểm tra mạng rồi thử lại. Giá trị bạn nhập vẫn còn đó."
- Giá trị không đổi thì server trả 200, không ghi nhật ký.

## SCR-39b. Điểm XP trò chơi

### A. Screen Info
`/admin/xp/games` · `xp.manage` (`GET`/`PUT /admin/game-xp-config`) · FR-132, BR-07 · Primary: "Lưu XP trò chơi". Thấy ngay: trần ngày, thưởng ván đầu, cách tính từng game.

### B. Layout
Đầu trang ("Điểm XP trò chơi", "XP người học nhận khi chơi game, và trần mỗi ngày.") → tab → ghi chú "…Thay đổi áp dụng cho ván kết thúc sau khi lưu (chậm nhất 30 giây), các ván đã chơi giữ nguyên." → thẻ chung → 4 thẻ game → "Sẽ đổi" → nút.

### C. Components
| ID | Thành phần | Ràng buộc |
|---|---|---|
| CMP-39b-01 | "Trần XP game mỗi ngày" | 0–1000 |
| CMP-39b-02 | "Thưởng ván đầu ngày (XP)" ("Mỗi người nhận một lần mỗi ngày, chung cho mọi game. Nhập 0 để tắt.") | 0–1000 |
| CMP-39b-03 | "Tính thưởng vào trần ngày" | checkbox |
| CMP-39b-04 | Thẻ game "Ghép chữ", "Lật thẻ", "Tìm từ" (có "Chơi một mình" và "Đấu"), "Bắn chữ" (chỉ một mình) | |
| CMP-39b-05 | "Cách tính": "Theo từ/cặp", "Một lần mỗi ván", "Theo level" (chỉ Lật thẻ và Tìm từ chơi một mình) | |
| CMP-39b-06 | Theo từ/cặp: "Số XP mỗi lần cộng"; "Cứ đúng bao nhiêu {từ/cặp} thì được cộng XP"; "XP tối đa một ván (để trống là không giới hạn)" | 0–1000; "every" 1–1000; tối đa trống hoặc 0–1000 |
| CMP-39b-07 | Một lần mỗi ván: "Số XP mỗi ván đạt yêu cầu" | 0–1000 |
| CMP-39b-08 | Lật thẻ theo level: "Bàn 1..5 ({số} cặp)" = 4, 6, 8, 8, 8 | 0–1000 |
| CMP-39b-09 | Tìm từ theo level: "Dễ", "Vừa", "Khó" | 0–1000 |
| CMP-39b-10 | "Sẽ đổi", "Lưu XP trò chơi", "Đã lưu", "Chưa có thay đổi.", "Cập nhật lần cuối: …" / "Chưa lưu lần nào, đang dùng giá trị mặc định." | |

Lỗi ô: "Nhập số nguyên từ 0 đến 1000" (ô "every": "từ 1 đến 1000").

### D. Sample Data
Mặc định: trần 20; thưởng 5, không tính vào trần; Ghép chữ, Tìm từ 1 XP mỗi 1 từ; Lật thẻ một mình 1 XP mỗi 3 cặp, tối đa 6; Lật thẻ đấu 1 XP mỗi cặp. Bắn chữ: XP mỗi từ và trần theo `BAN_CHU.xp` trong `packages/shared`. Ví dụ đổi: "Trần XP mỗi ngày: 20 → 30".

### E. UI States
Skeleton · "Không tải được XP trò chơi." + "Thử lại" · "Bạn chưa được cấp quyền xem XP trò chơi." · "Có ô chưa hợp lệ, chưa lưu gì." · "Giá trị chưa hợp lệ, chưa lưu gì." · 409: "Có người vừa sửa XP trò chơi." + "Người đó đã đổi:" (danh sách) + "Nếu giữ giá trị của bạn rồi lưu, các thay đổi trên sẽ bị ghi đè." + "Tải giá trị mới (bỏ thay đổi của bạn)" / "Giữ giá trị của tôi" · "Cấu hình đã đổi từ lúc bạn mở trang. Tải lại rồi nhập lại giá trị." · "Chưa đọc được phản hồi của máy chủ, nên chưa rõ đã lưu hay chưa. Đã tải lại giá trị đang dùng, hãy kiểm tra." · "Không lưu được. Kiểm tra mạng rồi thử lại. Giá trị bạn nhập vẫn còn đó."

### F. Interaction & Responsive
Đổi "Cách tính" qua lại giữ số đã gõ. Form khoá khi đang lưu. Các thẻ xếp một cột.

## SCR-39c. Kiểu thẻ game

### A. Screen Info
`/admin/games` · `game.manage` (`GET`/`PUT /admin/game-config/memory`) · FR-132 · Primary: "Áp dụng".

### C. Components
| ID | Thành phần | Nội dung |
|---|---|---|
| CMP-39c-01 | Đầu trang "Kiểu thẻ game", "Kiểu màn chơi Lật thẻ trên web và app, áp dụng từ ván mới tiếp theo." | |
| CMP-39c-02 | Radio "Kiểu thẻ Lật thẻ", mỗi kiểu có hình mẫu 3 thẻ | "Lá bài" ("Lá bài viền trắng, lưng chấm bi, có mặt Mầm.", mặc định), "Hạt tròn" ("Hạt mầm tròn, bóng. Chỗ cho chữ hẹp hơn."), "Tổ ong" ("Ô lục giác xếp so le."), "Bàn bài" ("Bài rải hơi nghiêng trên bàn gỗ."); nhãn "Đang dùng" |
| CMP-39c-03 | "Áp dụng" | Khoá khi chưa chọn kiểu khác |

### E. UI States
"Đang tải…" · "Không tải được cài đặt game." + "Thử lại" · "Đã lưu. Ván mới sẽ dùng kiểu này." · "Không lưu được. Kiểm tra mạng rồi thử lại." · Thiếu quyền: "Bạn chưa được cấp quyền vào mục này." Không có `rowVersion`: người lưu sau ghi đè.

---

## SCR-40a. Người dùng

### A. Screen Info
`/admin/people` · `user.manage` (`GET /admin/users`, `PUT /admin/users/:userId/roles`); danh sách vai trò cần `role.manage` · FR-62, 64 · Primary: "Lưu" (trong panel).

### B. Layout
Đầu trang ("Người dùng", "Ai được vào trang quản trị và với vai trò gì.") → lọc → bảng + panel bên phải (xuống dưới khi hẹp) → phân trang.

### C. Components
| ID | Thành phần | Nội dung |
|---|---|---|
| CMP-40a-01 | Tìm | "Tìm theo tên hoặc email…" (≤ 80) |
| CMP-40a-02 | Lọc | "Vai trò: Tất cả" |
| CMP-40a-03 | Bảng | "Tên", "Email", "Vai trò" (badge; "Không có quyền quản trị"; "Vai trò khác"), "Đổi vai trò" |
| CMP-40a-04 | Panel "Vai trò của {tên}" | Checkbox vai trò; "Mỗi vai trò làm được gì?"; "Huỷ", "Lưu" |

### D. Sample Data
| Tên | Email | Vai trò |
|---|---|---|
| Nguyễn Thị Hà | ha.nguyen@example.com | Quản trị |
| Trần Minh | minh.tran@example.com | Biên tập, Duyệt bài |
| Lê Quốc Bảo | bao.le@example.com | Không có quyền quản trị |

### E. UI States
"Đang tải…" · "Không tải được danh sách người dùng." + "Thử lại" · "Chưa có người dùng nào." · "Không có người khớp." · "Bạn chưa được xem danh sách vai trò." ("Lưu" bị khoá) · 409 "Phải còn ít nhất một Quản trị" · "Không lưu được. Thử lại." Thiếu `user.manage`: hiện lỗi tải.

### F. Interaction & Responsive
Server tìm, lọc, 25 người/trang. Không gửi gì trước khi bấm "Lưu". Đổi trang/lọc đóng panel. Không hỏi xác nhận. Email trong `ADMIN_EMAILS` được cấp lại vai trò Quản trị khi đăng nhập.

## SCR-40b. Vai trò & quyền

### A. Screen Info
`/admin/roles` · `role.manage` (`GET`/`POST /admin/roles`, `PUT /admin/roles/:roleId`) · FR-60, 61 · Primary: "Lưu quyền".

### B. Layout
Đầu trang ("Vai trò & quyền", "Mỗi cột là một vai trò, mỗi dòng là một việc được làm.") → tạo vai trò → ma trận → thanh lưu.

### C. Components
| ID | Thành phần | Nội dung |
|---|---|---|
| CMP-40b-01 | "Tên vai trò mới" + "+ Tạo vai trò" | 1–60 ký tự, không trùng ("Tên vai trò đã có"); vai trò mới không có quyền; ô không giới hạn độ dài ở giao diện |
| CMP-40b-02 | Ma trận, cột đầu "Được làm gì" | Cột vai trò; "Quản trị (khoá)" tích đủ, không sửa được |
| CMP-40b-03 | Dòng theo nhóm | "Bài học": Xem bản nháp, Sửa bài, Gửi duyệt, Xuất bản, Lưu trữ bài · "Từ vựng": Xem từ vựng, Sửa từ vựng, Xuất bản từ vựng · "Khoá học": Quản lý khoá học và trình độ · "Game & thưởng": Quản lý điểm XP, Quản lý game · "Hệ thống": Quản lý người dùng, Quản lý vai trò, Xem nhật ký |
| CMP-40b-04 | Thanh lưu "Đã đổi quyền của {vai trò}" + "Huỷ", "Lưu quyền" | Khi có thay đổi |
| CMP-40b-05 | "Vai trò Quản trị luôn đủ mọi quyền." | |

### D. Sample Data
Cột: Quản trị (khoá), Biên tập, Duyệt bài, "Cộng tác viên nội dung" (mới tạo, chưa tích quyền nào).

### E. UI States
"Đang tải…" · "Không tải được vai trò." + "Thử lại" · Lỗi: "Tên vai trò đã có" hoặc "Không lưu được. Thử lại." · Thiếu quyền: "Bạn chưa được cấp quyền vào mục này." Không đổi tên, không xoá vai trò trên màn này.

### F. Interaction & Responsive
Gửi một yêu cầu cho mỗi vai trò đã đổi; lỗi giữa chừng chỉ giữ phần chưa lưu. Không có `rowVersion`, người lưu sau ghi đè. Ma trận cuộn ngang.

## SCR-40c. Nhật ký

### A. Screen Info
`/admin/audit` · `audit.read` (`GET /admin/audit`) · FR-65 · Chỉ đọc. Thấy ngay: lúc, người, việc.

### B. Layout
Đầu trang ("Nhật ký", "Ai đã đổi gì, lúc nào.") → lọc → bảng → phân trang.

### C. Components
| ID | Thành phần | Nội dung |
|---|---|---|
| CMP-40c-01 | Loại việc | "Mọi loại việc", "Bài học", "Kho từ", "Bộ thẻ từ", "Khoá học", "Trình độ", "Chủ đề từ", "Người dùng", "Vai trò", "Điểm XP", "Game" |
| CMP-40c-02 | "Tìm theo mã đối tượng…" | ≤ 80 |
| CMP-40c-03 | "Từ", "Đến" (ngày) | `yyyy-MM-dd`, tính theo giờ Việt Nam, gồm cả ngày "Đến" |
| CMP-40c-04 | Bảng | "Lúc" (vi-VN), "Người làm" ("Không rõ"), "Việc", "Đối tượng" (link tới màn liên quan, hoặc mã), "Thay đổi" (chỉ cho XP, XP trò chơi, kiểu thẻ) |

Tên việc: Tạo bài, Tạo bản nháp, Lưu bản nháp, Gửi duyệt, Xuất bản, Quay lại bản cũ, Lưu trữ bài, Tải bài, Nhập bài; Thêm từ, Sửa từ, Gửi duyệt từ, Xuất bản từ, Ẩn từ, Rà từ; Nhập bộ từ, Xuất bản bài từ vựng, Ẩn bài từ vựng, Gửi duyệt bài từ vựng; Sửa chủ đề từ; Sửa điểm XP, Đổi kiểu màn game, Sửa XP trò chơi; Tạo/Sửa/Xoá khoá học, Sửa nhóm trong khoá, Đổi thứ tự bài, Đổi chỗ xếp bài; Tạo/Sửa thang trình độ; Tạo vai trò, Sửa vai trò, Đổi vai trò người dùng.

### D. Sample Data
| Lúc | Người làm | Việc | Đối tượng | Thay đổi |
|---|---|---|---|---|
| 14:05:12 2/1/2027 | Trần Minh | Xuất bản | a2-05-past-simple | |
| 10:30:00 2/1/2027 | Nguyễn Thị Hà | Sửa điểm XP | 1 | Dễ: 10 → 15 |
| 09:00:41 1/1/2027 | Không rõ | Nhập bộ từ | cefr-a1-family | |

### E. UI States
"Đang tải…" · "Không tải được nhật ký." + "Thử lại" · "Chưa có thao tác nào." · "Không có thao tác khớp." Thiếu quyền: hiện lỗi tải.

### F. Interaction & Responsive
Server lọc, 25 dòng/trang. Bảng cuộn ngang. Không xuất file.
