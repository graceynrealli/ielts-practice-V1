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
- `fix`: `sentence` (tách từ bằng dấu cách), `wrongIndex`, `correction`, `explanation`, `hint?`.
- `order`: `prompt`, `words`, `answer`, `explanation`.
- `translate`: `prompt`, `answers`, `hint?`, `modelAnswer`.
- `open`: `prompt`, `rubric` (gợi ý chấm), `sample?`.

Chấm câu gõ chữ dùng `isTextAnswerCorrect` trong `packages/shared/src/grading.ts` (không phân biệt hoa thường, bỏ dấu câu).
