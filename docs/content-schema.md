# Schema bài học (bản nháp)
`content/lessons/<id>.json` bắt buộc: `id`, `slug`, `title`, `level` (A1|A2|B1|B2|C1|C2), `sections` (mảng khối nội dung: text, table, example, tip), `exercises` (mảng cấp độ, mỗi cấp có `items` gồm `type`, `prompt`, `answer`, `explanation`). Loại bài tập: choice, fill, fix, order, translate, open. Sẽ chuyển thành zod trong packages/shared khi bắt đầu code.
