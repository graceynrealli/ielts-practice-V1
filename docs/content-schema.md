# Schema bài học
**Nơi soạn bài:** từ FEAT-013, nội dung bài nằm trong database và được soạn, duyệt, xuất bản ở trang `/admin` (cần được gán vai trò; xem `docs/adr/0003-lesson-content-in-database.md`). Thư mục `content/lessons/*.json` giữ vai trò **dữ liệu gốc**: API tự nhập các bài này vào database mỗi lần Render deploy (bài mới thêm, file có `version` cao hơn thì cập nhật, xem `docs/deploy.md` Phần 7; hoặc chạy `pnpm --filter @ielts/api content:seed`, bài đã có thì bỏ qua), và `pnpm --filter @ielts/api content:export <thư mục>` xuất mọi bài đã xuất bản ra JSON để sao lưu. Sửa file JSON sau khi đã nhập **không** đổi bài đang chạy.

## Nhập và xuất ở trang quản trị (FEAT-028)

- **Xuất:** ở `/admin` chọn bài rồi "Tải JSON" (bản đang xuất bản hoặc bản mới nhất), hoặc bấm "Tải JSON" ở trang soạn bài. Cần quyền `lesson.read_draft`.
- **Nhập:** `/admin/lessons/import`, cần quyền `lesson.edit`. File là một bài (object) hoặc nhiều bài (mảng), mỗi bài tối đa 512 KB (hiện `c1-39` và `c2-40` lớn hơn mức này nên xuất được nhưng chưa nhập lại được). Có "Tải file mẫu" trên màn đó.
- Nhập chỉ tạo **bản nháp**; gửi duyệt và xuất bản như bình thường. Bài đang có nháp, đã lưu trữ hoặc giống hệt bản mới nhất thì bị bỏ qua.
- So sánh theo nội dung, không theo số `version`. Trường lạ được cảnh báo và không được lưu.

Nguồn sự thật: zod trong `packages/shared/src/lesson.ts`. Bài nằm ở `content/lessons/<id>.json`, test `lesson.test.ts` kiểm tra mọi file.

Trường bắt buộc: `id` (kebab-case, trùng tên file, vd `a1-05-so-huu`), `slug`, `title`, `level` (A1|A2|B1|B2|C1|C2), `order`, `version`, `sections`, `exercises`.

Trường tùy chọn: `tracks` (mảng không rỗng, giá trị `grammar` | `cefr` | `ielts`): các lộ trình bài thuộc về, dùng để lọc `GET /roadmap?track=`. Thiếu thì mặc định `["grammar", "cefr"]`; mảng rỗng hoặc giá trị lạ bị từ chối.

## sections (mảng khối nội dung)
- `text`: `title?`, `body` (văn bản, `**đậm**`).
- `table`: `title?`, `headers`, `rows` (mỗi hàng đủ số ô bằng headers).
- `example`: `en`, `vi`, `note?`.
- `tip`: `kind` (`tip` | `warning`), `title?`, `body`.

## exercises (mỗi phần tử là một cấp, mọi câu trong cấp cùng loại)
Cấp có `type`, `title`, `instruction`, `items`. Loại và dạng câu:
- `choice`: `prompt`, `options`, `answer` (chỉ số), `explanation`.
- `fill`: `prompt`, `answers` (các đáp án chấp nhận), `explanation`.
- `fix`: `sentence` (tách từ bằng dấu cách), `wrongIndex` (phải trỏ vào chữ/số, không phải dấu câu), `correction`, `explanation`, `hint?`, `remove?`, `accepted?`.
  - `alsoWrong`: mảng `{ index, correction, accepted? }` cho các từ sai hợp lý khác của câu; chạm vào một trong các từ này cũng đúng và được chấm với đáp án riêng của từ đó. `index` là chỉ số từ (cùng cách đếm với `wrongIndex`), không trùng `wrongIndex` hay nhau, phải là chữ/số.
  - `remove` (true/false): true thì người học chỉ cần chạm đúng từ sai, không có ô gõ; `correction` chỉ để hiển thị (vd "bỏ a").
  - `accepted`: mảng các cách gõ được chấp nhận; thiếu thì mặc định `[correction]`. Bị bỏ qua khi `remove` là true.
- `order`: `prompt`, `words`, `answer`, `explanation`, `alsoAccept?`.
  - `answer` là câu chuẩn để hiển thị; `alsoAccept` là mảng các câu đúng khác (so sau khi bỏ hoa thường và dấu câu, như `answer`).
- `tap`: `sentence` (tách từ bằng dấu cách), `answerIndex` (chỉ số từ đúng, tính theo tách bằng dấu cách; phải là chữ/số, không phải dấu câu, và nằm trong câu), `explanation`. Câu hỏi nằm ở `instruction` của cấp (vd "Chạm vào động từ"). Chấm đúng khi chạm đúng chỉ số; điểm tính như `choice`. Giá trị lưu trong `answers` là số nguyên chỉ số từ đã chạm.
- `translate`: `prompt`, `answers`, `hint?`, `modelAnswer`.
- `open`: `prompt`, `rubric` (gợi ý chấm), `sample?`.

Chấm câu gõ chữ dùng `isTextAnswerCorrect` trong `packages/shared/src/grading.ts` (không phân biệt hoa thường, bỏ dấu câu).

## Quy tắc nội dung (ngoài khuôn zod)
`lessonContentIssues` và các kiểm tra khi lưu ở admin: hai lựa chọn của câu `choice` không được giống nhau; câu `order` (kể cả `alsoAccept`) phải dùng đúng các từ đã cho; đáp án sửa của `fix` không trùng từ sai; mã, slug không trùng bài khác; `order` không trùng trong cùng trình độ; `id` không đổi sau khi tạo.
