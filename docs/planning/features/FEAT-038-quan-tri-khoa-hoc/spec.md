# FEAT-038: Thiết kế lại trang quản trị và quản lý khoá học

Trạng thái: grace đã chốt (31/12/2026), đang thực thi theo `tasks.md`.
Thiết kế: https://claude.ai/artifact/YXqRJKDCDtHbsjGrDUtd9o

## 1. Vấn đề (kiểm chứng trong code)
- Khoá bị ghi cứng: `trackSchema` chỉ có `ielts | cefr | grammar`.
- Bài học bắt buộc có cấp A1–C2 (`lessonSchema.level`); bộ từ cũng vậy (`courseDeckMetaSchema.level`).
- Kho từ cho game chỉ nhận `^[a-z]{3,12}$` (`vocabWordSchema`), 4 loại từ, chủ đề ghi cứng, web chỉ thêm từng từ.
- Ba loại nội dung có ba màn, ba cách nhập.
- Trang admin khó hiểu: menu phẳng, tên dễ nhầm ("Từ vựng" và "Khoá từ vựng"), nhiều nút ngang hàng.

## 2. Mục tiêu và ngoài phạm vi
**Mục tiêu**
1. Tạo khoá mới (ví dụ TOEIC), cấu hình nhóm và thang trình độ mà không sửa code.
2. Bài học và bài thẻ từ nằm chung một khung: khoá → nhóm → bài.
3. Kho từ nhận từ dài và cụm từ, gắn khoá, nhập hàng loạt, chủ đề tự cấu hình.
4. Trang admin theo thiết kế đã duyệt, mọi màn nằm dưới `/admin/*`.

**Ngoài phạm vi (làm sau)**
- Listening, Reading (tải file nghe, đoạn đọc hiện khi làm bài).
- **Giao diện người học cho khoá mới** (web và app). Đợt này người học vẫn thấy ba tab như cũ; khoá mới được tạo và soạn trên admin nhưng chưa hiện cho người học. Đề xuất làm ở FEAT-039.
- Danh sách chủ đề trên màn chơi game (vẫn dùng danh sách cài sẵn đến FEAT-039).

**Anti-goal:** làm mất tiến độ hay XP của người học; làm app mobile đã cài bị lỗi.

## 3. Các cách đã cân nhắc
| Cách | Được | Mất |
|---|---|---|
| A. Thêm nhãn khoá vào bài và bộ từ | Ít việc | Vẫn ba form, ba kiểu file |
| **B. Khung chung, mỗi loại bài giữ mẫu nội dung riêng (chọn)** | Thêm khoá không sửa code; giữ tiến độ, XP, app cũ | Thêm bảng và API |
| C. Một mẫu nội dung cho mọi thứ | Linh hoạt nhất | Viết lại phía người học, rủi ro dữ liệu |

## 4. Khái niệm
| Trên màn hình | Trong code | Ghi chú |
|---|---|---|
| Khoá học | `program` | Không dùng `course` vì tên này đang là khoá từ vựng (`course_decks`, `/course`) |
| Nhóm | `group` | Trình độ, kỹ năng, Part hoặc tự đặt |
| Bài | `unit`: `lesson` hoặc `cards` | `lesson` = bảng `lessons`; `cards` = bảng `course_lessons` |
| Vị trí của bài | `placement` | (khoá, nhóm, trình độ, thứ tự) |
| Thang trình độ | `level scale` | CEFR có sẵn |

Route web: `/admin/courses` (theo thiết kế). API: `/admin/programs`, tránh lẫn với `/admin/course` đang có.

## 5. Quy tắc
- R1. Một bài học có thể nằm trong **nhiều khoá**, mỗi khoá tối đa một vị trí (dữ liệu cũ: một bài thuộc cả `grammar` và `cefr`). Bài thẻ từ cũng vậy.
- R2. Trình độ thuộc về **vị trí**, không bắt buộc, và phải nằm trong thang của khoá đó. Khoá không dùng thang thì không có trình độ.
- R3. Vị trí **không** nằm trong phiên bản nội dung, có hiệu lực ngay khi lưu. Đổi vị trí của bài đang xuất bản cần `lesson.publish` (bài học) hoặc `vocab.publish` (thẻ từ); bài nháp cần `lesson.edit` hoặc `vocab.edit`.
- R4. `level`, `tracks`, `order` trong file JSON thành không bắt buộc, chỉ dùng để tạo vị trí khi **tạo mới** bài. File xuất ghi `level`, `tracks`, `order` lấy từ vị trí để file cũ và mới đều nhập được.
- R5. Không xoá được khoá, nhóm, mức trình độ, chủ đề khi còn nội dung dùng nó (kể cả bản đã lưu trữ).
- R6. Mã khoá, mã nhóm, mã mức không đổi sau khi tạo.
- R7. Ba khoá `grammar`, `cefr`, `ielts` là khoá hệ thống: không xoá, không đổi mã.
- R8. Bài thẻ từ theo quy trình nháp → chờ duyệt → đã xuất bản như bài học. Sửa thẻ sau khi gửi duyệt đưa bài về nháp.
- R9. Từ cho game: chữ cái a-z, dấu cách, gạch nối, dấu nháy; 1–40 ký tự. Lưu nháp chỉ cần từ và nghĩa; xuất bản cần thêm loại từ, trình độ CEFR, chủ đề. Câu ví dụ và phiên âm không bắt buộc.
- R10. Ghép chữ, Tìm từ, Bắn chữ (cả đấu) chỉ lấy từ khớp `^[a-z]{3,12}$` ("ghép chữ được"). Lật thẻ lấy mọi từ đang đăng dài tối đa 16 ký tự (con số đề xuất, phải thử trên thẻ 360px ở T13).
- R12. Database bắt buộc bài thẻ thuộc một bộ (`course_decks`). Mỗi nhóm có tối đa một bộ (`program_groups.deck_id`): dữ liệu cũ trỏ tới bộ đang có; nhóm chưa có thì server tự tạo bộ `<mã khoá>-<mã nhóm>` khi thêm bài thẻ đầu tiên. `course_decks.level` cho phép null; bộ không có cấp CEFR không hiện cho người học. Bài thẻ chỉ có **một** vị trí gốc (nhóm quyết định bộ), các vị trí khác chỉ là liên kết.
- R13. Mọi danh sách quản trị có **tìm, lọc và phân trang** (grace yêu cầu 31/12/2026). 25 dòng một trang; đổi từ tìm hoặc bộ lọc thì về trang 1; bộ lọc và số trang nằm trên địa chỉ để bấm Quay lại còn nguyên.

  | Danh sách | Tìm theo | Lọc theo | Phân trang ở |
  |---|---|---|---|
  | Bài học (đến khi có T10) | tên, mã | trình độ, trạng thái | web |
  | Khoá từ vựng (đến khi có T10) | tên bộ, tên bài | trình độ, trạng thái | web, theo bộ (10 bộ một trang) |
  | Khoá học | tên, mã | trạng thái | web |
  | Nội dung một khoá | tên, mã | nhóm, loại, trạng thái, trình độ | web (đổi thứ tự chỉ khi đang xem một nhóm, không tìm, không lọc khác) |
  | Người dùng | tên, email | vai trò | server |
  | Nhật ký | mã đối tượng | loại việc, từ ngày, đến ngày | server |
  | Kho từ (đã có) | từ, nghĩa | khoá, trình độ, chủ đề, trạng thái | server |
  | Chủ đề, thang trình độ | tên, mã | | web |

- R11. Quyền mới `program.manage` (khoá, nhóm, thang, chủ đề). Vai trò Quản trị có sẵn quyền này.

## 6. Chuyển dữ liệu cũ
- Tạo khoá `grammar` (Ngữ pháp), `cefr` (Từ vựng CEFR), `ielts` (IELTS), đều dùng thang CEFR.
- Nhóm của `grammar`, `cefr`: theo trình độ A1–C2. Nhóm của `ielts`: Listening, Reading, Writing, Speaking, và "Chung".
- Mỗi giá trị trong `lessons.tracks` thành một vị trí; nhóm = cấp của bài (`ielts`: "Chung"); thứ tự = `lessons.order`.
- Mỗi `course_lessons` thành một vị trí trong `cefr`, nhóm = cấp của bộ.
- Mã bài, mã thẻ, `progress`, `attempts`, `level_progress`, `course_progress` **không đổi**.
- Chủ đề: nạp từ `VOCAB_TOPIC_LABELS`. Từ cũ gắn vào khoá `ielts`.
- Cột `lessons.level`, `lessons.tracks`, `lessons.order` giữ lại một đợt phát hành (expand, contract).

## 7. Tương thích người học
- `GET /roadmap`, `GET /lessons/:slug`, `GET /course/*`, `/me/*`: giữ nguyên hình dạng.
- `/roadmap` chỉ trả bài có vị trí trong khoá đó **và** có trình độ CEFR. Bài chỉ nằm trong khoá mới không xuất hiện ở API cũ.
- `GET /lessons/:slug` điền `level`, `tracks`, `order` từ vị trí. Bài không có vị trí CEFR nào trả 404.
- `GET /course/decks` chỉ trả bộ có trình độ CEFR.

## 8. Tiêu chí chấp nhận
**Khung và giao diện**
- AC1: Menu chia Nội dung, Game & thưởng, Hệ thống; chỉ hiện mục người dùng có quyền.
- AC2: Địa chỉ cũ (`/admin`, `/admin/lessons/[id]`, `/admin/course`, `/admin/xp`) chuyển hướng đúng tới địa chỉ mới.
- AC3: `/admin/xp/lessons`, `/admin/xp/games`: hiện giá trị đang dùng và tóm tắt thay đổi trước khi lưu.
- AC4: Kiểu thẻ game chỉ đổi sau khi bấm "Áp dụng".
- AC5: `/admin/people` tìm và lọc theo vai trò; đổi vai trò phải bấm "Lưu".
- AC6: `/admin/roles`: quyền là dòng gom nhóm, vai trò là cột; lưu một lần; vai trò Quản trị khoá.
- AC7: Nhật ký hiện tên người làm, lọc theo loại việc, có liên kết tới đối tượng; mọi mã hành động (kể cả `course.*`) có tên tiếng Việt.

**Khoá, nhóm, trình độ**
- AC8: Tạo được khoá mới với mã, tên, mô tả, thang (hoặc không dùng), thứ tự, trạng thái; trùng mã báo lỗi tại ô.
- AC9: Thêm, sửa, sắp xếp, xoá nhóm; lấy mẫu CEFR, kỹ năng IELTS, TOEIC Part 1–7.
- AC10: Thêm và sửa thang, mức; xoá mức đang dùng bị từ chối, nêu số bài.
- AC11: Migration trên bản sao dữ liệu thật: số bài theo từng tab trước và sau bằng nhau; phản hồi `/roadmap` ba tab và `/course/decks` không đổi.

**Nội dung**
- AC12: `/admin/courses/[id]` liệt kê bài học và bài thẻ theo nhóm; lọc theo trạng thái, loại, trình độ, tên; đổi thứ tự được.
- AC13: Soạn bài qua 4 route `info`, `theory`, `exercises`, `preview`; chuyển bước không mất nội dung chưa lưu; rời khỏi bài khi chưa lưu thì hỏi.
- AC14: Bài học thêm được vào nhiều khoá; đổi vị trí theo R2, R3.
- AC15: Lỗi nội dung viết bằng lời ("Cấp 1, câu 3: …"), bấm vào tới đúng ô.
- AC16: Một màn nhập nhận file bài học hoặc file bộ thẻ, chọn khoá và nhóm; xem trước từng bài; chỉ tạo bản nháp.
- AC17: Bài thẻ từ thêm, sửa bằng tay (dùng lại trình sửa FEAT-037), có gửi duyệt và xuất bản.

**Kho từ**
- AC18: Lưu được "environmental", "get along with", "well-known"; lọc theo khoá, trình độ, chủ đề, trạng thái.
- AC19: Danh sách và form cho biết từ chơi được ở game nào theo R10.
- AC20: Test: ván Ghép chữ, Tìm từ, Bắn chữ không bao giờ chứa từ không ghép chữ được; Lật thẻ không chứa từ dài hơn giới hạn.
- AC21: Nhập CSV (UTF-8) tối đa 500 dòng: xem trước, báo lỗi theo dòng, bỏ qua từ đã có, tạo bản nháp.
- AC22: Thêm, sửa chủ đề trên admin; xoá chủ đề đang dùng bị từ chối.

**Danh sách**
- AC23: Mỗi danh sách ở R13 tìm, lọc, chuyển trang được; kết quả rỗng nói rõ là không khớp và có nút "Xoá bộ lọc"; tải lại trang giữ nguyên bộ lọc.

## 9. Trạng thái màn hình (mọi màn danh sách và form)
| Trạng thái | Hiển thị |
|---|---|
| Đang tải | Khung chờ |
| Rỗng | Một câu nói thiếu gì và nút tạo (nếu có quyền) |
| Lỗi tải | Thông báo và nút "Thử lại" |
| Không có quyền | "Bạn chưa được cấp quyền vào mục này." |
| Người khác vừa sửa (409) | Thông báo, tải bản mới, giữ nội dung đang gõ |

## 10. Điểm tôi tự quyết, grace kiểm khi đọc
1. Một bài nằm được trong nhiều khoá (R1). Thiết kế đã duyệt chỉ vẽ một ô Khoá; form thật là danh sách vị trí.
2. Nhập hàng loạt chỉ CSV, không đọc trực tiếp `.xlsx` (tránh thêm thư viện; Excel lưu được CSV).
3. Giới hạn 16 ký tự cho Lật thẻ (R10).
4. Khoá mới chưa hiện cho người học trong đợt này.
5. Đổi vị trí có hiệu lực ngay, không qua phiên bản nội dung (R3).

## 11. Liên quan
- Thay phần "bảng cấp, bảng lộ trình" của FEAT-017 (chưa làm) và trường `skill` của FEAT-011 (nhóm thay thế).
- Dùng lại FEAT-027 (kho từ), FEAT-028 (nhập xuất bài), FEAT-031, FEAT-037 (khoá từ vựng).
- Khi làm, ghi ADR 0007 cho mô hình khoá học (skill `write-adr`).
