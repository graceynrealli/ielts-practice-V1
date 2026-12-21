# Hướng dẫn nội dung bài học

Phiên bản 1.0, 2026-12-21. Quy chuẩn viết bài ngữ pháp. Tổng hợp từ skill `new-lesson`, `docs/content-schema.md`, `docs/planning/grammar-roadmap.md` và yêu cầu của grace. Khi mâu thuẫn, `content-schema.md` và code (zod) là chuẩn.

## 1. Đối tượng và giọng văn
Người Việt trình độ thấp. Giải thích bằng tiếng Việt đơn giản, ngắn; ví dụ bằng tiếng Anh kèm dịch. Gọi tên lỗi người Việt hay mắc thẳng ra. Không dùng thuật ngữ nếu không giải thích.

## 2. Cấu trúc một bài
1. **Mở đầu:** bài này giúp làm gì (một hai câu).
2. **Giải thích và cách dùng:** từng ý một khối `text`; so sánh bằng `table`.
3. **Ví dụ:** khối `example` (`en`, `vi`, ghi chú).
4. **Dấu hiệu nhận biết** (signal words) khi phù hợp.
5. **Lỗi người Việt hay gặp:** khối `tip` loại `warning`.
6. **Bảng tóm tắt** cuối lý thuyết.
7. **Từ A2 trở lên:** bảng "Từ hay gặp khi thi" (khoảng 10 từ hoặc cụm theo cấp) và một mẹo "Dùng khi thi" nêu phần thi hay gặp cấu trúc này.

## 3. Bài tập
- Bài tập đi từ dễ đến khó, gắn mức Dễ/Vừa/Khó cho từng cấp. Mỗi cấp một loại bài.
- Bố cục đã dùng cho các bài mới: 10 cấp = `tap` (Dễ), `choice` (Dễ), `fill` (Vừa), `order` (Vừa), `fix` (Vừa), `translate` (Khó), `open` (Khó), rồi các cấp gõ đáp án Dễ/Vừa/Khó; chia 3/4/3. Số cấp có thể khác nếu mỗi mức vẫn có câu. Luật chia mặc định theo vị trí: phần ba đầu Dễ, giữa Vừa, cuối Khó.
- Mỗi câu có `explanation` ngắn, cho biết vì sao.
- Câu `open` có `rubric` (gợi ý chấm) và `sample`.
- Từ A2 trở lên, ví dụ và bài Khó dùng ngữ cảnh IELTS Speaking, Writing Task 1 và 2, TOEIC. Cấp càng cao, từ và câu càng phong phú.

## 4. Quy tắc chất lượng đáp án
- Mỗi câu chỉ có **một** đáp án đúng trong ngữ cảnh đã cho. Nếu có nhiều cách đúng, liệt kê hết vào `answers`/`alsoAccept`/`accepted` hoặc đổi câu.
- Câu chọn đáp án phải có đủ ngữ cảnh để loại các phương án còn lại (lỗi hay gặp: thiếu ngữ cảnh nên phương án khác cũng đúng).
- `translate`: liệt kê các cách dịch đúng chính đáng nhưng **giữ danh sách nhỏ** (danh sách không cắt tỉa từng làm file nặng 4,5 MB); kiểm biến thể số ít/số nhiều và biến thể không đảo ngữ.
- Cẩn thận với "too" sau câu phủ định và mâu thuẫn "because" với "so".
- Câu `fix` chỉ một lỗi rõ ràng; dùng `alsoWrong` khi có từ sai hợp lý khác.
- Không dùng nội dung chép nguyên từ tài liệu có bản quyền.

## 5. Mã và đặt tên
- `id` dạng `<trình độ>-<số>-<tên-không-dấu>`, ví dụ `a2-26-have-to-must-should`; tên file = `id` + `.json`; `slug` rõ nghĩa; số tiếp nối bài cuối (hiện 40).
- `order` không trùng trong cùng trình độ; `tracks` mặc định `grammar` và `cefr`.

## 6. Quy trình
1. Chọn bài trong `grammar-roadmap.md`, soạn file JSON theo schema (có thể dùng công cụ sinh tạm, không commit công cụ).
2. Chạy test (`lesson.test.ts` kiểm schema và quy tắc cho mọi file).
3. Chạy agent **reviewer** trên từng đợt 3 đến 4 bài; sửa mọi mục Chặn.
4. Mở PR (skill `new-lesson`, `review-lesson-exercises`).
5. Sau merge, đưa lên DB thật bằng `content:seed` (hoặc `content:update`); xem [admin-guide.md](admin-guide.md).
6. Cập nhật bảng "Đã soạn" ở `grammar-roadmap.md`.
Cách khác: soạn thẳng ở `/admin` (không qua PR); khi đó file JSON trong repo không tự cập nhật, nên chạy `content:export` định kỳ.

## 7. Danh sách kiểm tra trước khi nhờ duyệt
- [ ] Giải thích tiếng Việt đúng, ví dụ tiếng Anh tự nhiên và đúng ngữ pháp.
- [ ] Có lỗi người Việt hay gặp và bảng tóm tắt.
- [ ] Mọi cấp có mức, mỗi mức ít nhất một cấp.
- [ ] Mọi câu có giải thích; đáp án duy nhất hoặc đã liệt kê đủ biến thể.
- [ ] Bài từ A2 có "Từ hay gặp khi thi" và "Dùng khi thi".
- [ ] Test `lesson.test.ts` xanh; reviewer không còn mục Chặn.
