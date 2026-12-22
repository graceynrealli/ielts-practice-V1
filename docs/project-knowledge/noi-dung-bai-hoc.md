# Nội dung bài học

## Đối tượng và định dạng
- Học viên là người Việt trình độ thấp. Mỗi bài: giải thích tiếng Việt đơn giản, ví dụ tiếng Anh kèm dịch, cách dùng, dấu hiệu nhận biết, lỗi hay gặp của người Việt, bảng tóm tắt, rồi bài tập từ dễ đến khó có đáp án và giải thích ngắn.
- Giai đoạn đầu (tháng 12/2026) mỗi bài là một trang artifact tương tác (5 đến 7 phần: nhận biết, chọn, điền đoạn văn, sửa lỗi, sắp xếp câu, dịch/viết kiểu IELTS; tiến độ lưu localStorage). Chuỗi gốc "Trình độ căn bản" gồm 04 danh từ đếm được, 05 sở hữu, 06 this/that, 07 a/an/the, 08 some/any/much/many, 09 tính từ và trạng từ, 10 trạng từ tần suất, 11 giới từ thời gian và nơi chốn, 12 hiện tại đơn, 13 like/love/hate + V-ing, 14 hiện tại tiếp diễn, 15 trật tự từ, 16 do/does, 17 câu hỏi Wh, 18 there is/are, 19 can/could và mệnh lệnh. Bản HTML của các bài này nằm ở `/mnt/project-files/bai-hoc/` của dự án Claude, **không nằm trong repo**; nguồn gốc để chuyển sang JSON là `content/legacy-html` (14 bài, 04-19).
- Dữ liệu chính thức nay là JSON trong `content/lessons/` (nhập vào DB; bài đang chạy sửa ở `/admin`). Skill `new-lesson` mô tả cách tạo bài.

## Lộ trình ngữ pháp A1-C2
- `docs/planning/grammar-roadmap.md` (grace đã duyệt) có bảng "Đã soạn". 40 bài đang có, tăng dần theo thứ tự: A1 (01,02,03,07,08), A2 (20-27), B1 (28-37), B2 38, C1 39, C2 40. Còn lại B2 trở đi theo roadmap; thứ tự tiếp nối sau bài cuối.
- id dạng `a1-NN-slug`, tên file bằng id. Mỗi bài có bảng "Từ hay gặp khi thi" (10 mục) và mẹo "Dùng khi thi" từ A2 trở lên.
- Bài B2 đầu tiên (`b2-38-menh-de-quan-he-rut-gon`) đến từ file ChatGPT grace gửi, được rà và chuyển thành bài của app (skill `review-lesson-exercises`). Roadmap từng dành số 38 cho "hiện tại hoàn thành tiếp diễn", các bài B2 sau có thể phải đánh số lại.

## Bố cục bài tập (khớp test nội dung)
- 10 phần: tap, choice, fill (có thể là điền đoạn văn), order, fix, translate, open, rồi thêm phần điền gõ cho Dễ, Vừa, Khó. Chia 3 Dễ / 4 Vừa / 3 Khó; số phần phải chia theo thứ ba đúng với độ khó (test D1). Mỗi bài khoảng 65 câu, `version` bắt đầu từ 1.
- Luyện tập chạy **mọi** câu của một cấp theo thứ tự và phải đúng hết (không bốc ngẫu nhiên), nên nhiều câu thì lượt dài (bài 09 cấp Vừa 49 câu).
- Vừa và Khó đã viết lại cho khó hơn (PR #70-72, #79-81; bài `version` 2 và 3). grace muốn cấp cao phong phú và gần IELTS/TOEIC.

## Lỗi hay gặp khi soạn và chấm
- Khoảng trắng trước dấu nháy trong đáp án làm hỏng chấm ("I ’ve"); viết liền. "doesn't" khác "does not".
- Câu fix là gõ đáp án: nhận cả dạng ngắn (một từ hoặc cụm) và cả câu. Mỗi item fix chỉ có đúng một lỗi.
- Đáp án mẫu của translate (`modelAnswer`) phải nằm trong `answers` sau khi hạ chữ thường và bỏ `.,!?`.
- Câu điền chỉ một chỗ trống. Item choice không được có hai đáp án đúng (When/While, melts/will melt); câu điền mà quá khứ đơn cũng đúng thì thêm đáp án hoặc sửa đề.
- Rà bằng agent `reviewer` theo đợt: bắt được item mơ hồ, "too" sau phủ định ở translate, mâu thuẫn because/so, biến thể số ít/số nhiều.
- Tạo đáp án dịch bằng mở rộng ngoặc nhọn `{a|b}` (tránh dính chữ như `it{ is|'s}`), danh sách quá lớn làm file nặng (một file từng lên 4,5 MB): giữ danh sách ngắn.
- Test đếm bài không còn cứng "14 bài" (PR #83, #86). Test API `verify-pass.test.ts`, `admin.e2e.test.ts` đọc bài a1-05 nên không được hard-code bố cục của nó.

## Đưa bài vào DB thật
- `content seed` chỉ thêm id mới và không ghi đè. `content update [--dry-run] [--force]` (PR #82) xuất bản nội dung file khi `version` file cao hơn DB, bỏ qua bài đã sửa ở `/admin` trừ khi `--force`.
- Từ 2026-12-21 (PR #94) `docker-start.sh` trên Render tự chạy seed rồi update mỗi lần khởi động (không `--force`, lỗi không chặn API, `CONTENT_SYNC=off` để tắt). Chưa kiểm trên DB thật; tìm dòng "Seeded N lesson(s)" trong log Render.
- Trước đó phải chạy tay; bài đã có trong DB không đổi khi chỉ sửa file.
