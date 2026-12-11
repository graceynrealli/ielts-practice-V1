---
name: new-lesson
description: Tạo bài học ngữ pháp/IELTS mới (hoặc chuyển bài HTML cũ) theo schema content/lessons/*.json. Dùng khi grace yêu cầu thêm hoặc sửa một bài.
---
1. Đọc docs/content-schema.md và một bài mẫu trong content/lessons/ (hoặc content/legacy-html/).
2. Xác định trình độ (A1/A2/B1...), thứ tự trong lộ trình, mã bài (vd a1-04-danh-tu-dem-duoc).
3. Viết các phần: giải thích VN, cách dùng, dấu hiệu nhận biết, lỗi người Việt hay mắc, bảng tóm tắt.
4. Viết bài tập 5-6 cấp từ nhận biết đến viết kiểu IELTS, mỗi câu có đáp án và giải thích ngắn. Câu mở (IELTS) ghi rõ gợi ý chấm.
5. Lưu content/lessons/<id>.json. Hook check-lesson sẽ kiểm tra trường bắt buộc.
6. Gọi agent reviewer kiểm đáp án từng câu trước khi báo xong.
