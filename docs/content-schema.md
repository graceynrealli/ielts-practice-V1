# Schema bài học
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
  - `remove` (true/false): true thì người học chỉ cần chạm đúng từ sai, không có ô gõ; `correction` chỉ để hiển thị (vd "bỏ a").
  - `accepted`: mảng các cách gõ được chấp nhận; thiếu thì mặc định `[correction]`. Bị bỏ qua khi `remove` là true.
- `order`: `prompt`, `words`, `answer`, `explanation`, `alsoAccept?`.
  - `answer` là câu chuẩn để hiển thị; `alsoAccept` là mảng các câu đúng khác (so sau khi bỏ hoa thường và dấu câu, như `answer`).
- `tap`: `sentence` (tách từ bằng dấu cách), `answerIndex` (chỉ số từ đúng, tính theo tách bằng dấu cách; phải là chữ/số, không phải dấu câu, và nằm trong câu), `explanation`. Câu hỏi nằm ở `instruction` của cấp (vd "Chạm vào động từ"). Chấm đúng khi chạm đúng chỉ số; điểm tính như `choice`. Giá trị lưu trong `answers` là số nguyên chỉ số từ đã chạm.
- `translate`: `prompt`, `answers`, `hint?`, `modelAnswer`.
- `open`: `prompt`, `rubric` (gợi ý chấm), `sample?`.

Chấm câu gõ chữ dùng `isTextAnswerCorrect` trong `packages/shared/src/grading.ts` (không phân biệt hoa thường, bỏ dấu câu).
