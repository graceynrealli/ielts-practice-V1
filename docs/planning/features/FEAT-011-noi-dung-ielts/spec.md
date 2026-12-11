# FEAT-011: Nội dung IELTS (tab IELTS)

Trạng thái: đề xuất. Giai đoạn 2. Áp dụng cho **web và mobile** (hiển thị nhóm theo kỹ năng); phần lớn là việc nội dung.

## 1. Mục tiêu
Tab IELTS có bài thật, giúp người học trình độ A2 đến B1 làm quen định dạng IELTS Speaking và Writing và trả lời được những câu mở đầu bằng tiếng Anh đơn giản mà đúng. Hiện tab này rỗng (PR #7).

## 2. Người dùng và quyền
Khách và người đã đăng nhập như các bài khác. Không có chức năng riêng cho IELTS ngoài nội dung và cách nhóm.

## 3. Phạm vi
Trong phạm vi:
- 10 bài đầu: Speaking (8 bài), Writing (2 bài), viết tiếng Việt, ví dụ tiếng Anh.
- Trường mới `skill` của bài; tab IELTS nhóm bài theo kỹ năng.
- Bài tập chấm được (`choice`, `fill`, `order`, `fix`) về từ vựng và cấu trúc câu; bài tập mở (`open`) để tự luyện nói/viết, tự đối chiếu theo `rubric` và `sample`.

Ngoài phạm vi:
- Reading và Listening (cần định dạng bài và âm thanh khác).
- Chấm bài viết/nói bằng AI, ghi âm, chấm phát âm.
- Bài thi thử có giờ, quy đổi điểm band chính thức.
- Sao chép đề IELTS thật hoặc tài liệu có bản quyền: mọi câu hỏi, đoạn mẫu phải do ta tự soạn.

## 4. Danh mục 10 bài đề xuất (grace duyệt trước khi soạn)
| # | Kỹ năng | Bài | Trình độ |
|---|---|---|---|
| 1 | Speaking | Bài thi nói IELTS gồm những gì (3 phần) và cách trả lời Part 1 | A2 |
| 2 | Speaking | Part 1: giới thiệu bản thân, quê quán, nhà ở | A2 |
| 3 | Speaking | Part 1: học tập và công việc | A2 |
| 4 | Speaking | Part 1: sở thích và thời gian rảnh | A2 |
| 5 | Speaking | Part 1: thói quen hằng ngày, đồ ăn | A2 |
| 6 | Speaking | Mở rộng câu trả lời: trả lời + lý do + ví dụ | B1 |
| 7 | Speaking | Part 2: cấu trúc một bài nói 1 đến 2 phút (thẻ gợi ý) | B1 |
| 8 | Speaking | Part 3: nêu ý kiến và so sánh | B1 |
| 9 | Writing | Bài thi viết IELTS gồm những gì; viết một đoạn văn rõ ràng | B1 |
| 10 | Writing | Task 2: bố cục mở bài, thân bài, kết bài | B1 |

Trình độ ở đây là trình độ tiếng Anh người học cần để theo được bài, không phải band IELTS.

## 5. Tiêu chí chấp nhận
- AC1: Lesson có trường tùy chọn `skill` (`speaking` | `writing` | `reading` | `listening`); bắt buộc khi `tracks` chứa `ielts` (test).
- AC2: `GET /roadmap?track=ielts` trả các bài IELTS; mỗi bài trong response có `skill`. Các track khác không đổi.
- AC3: Tab IELTS (web và mobile) nhóm bài theo kỹ năng (Speaking, Writing), trong nhóm theo `level` rồi `order`; các tab khác vẫn nhóm theo trình độ.
- AC4: Có ít nhất 8 trong 10 bài của mục 4 ở cuối giai đoạn 2; mỗi bài qua `lessonSchema` và bài kiểm tính toàn vẹn.
- AC5: Mỗi bài có: giải thích tiếng Việt, ít nhất 5 câu ví dụ tiếng Anh có dịch, một bảng từ/cụm từ hữu ích, mục "lỗi người Việt hay mắc", và bài tập từ nhận biết đến tự luyện (có ít nhất một cấp `open` có `rubric` và `sample`).
- AC6: Mọi thông tin về định dạng và cách chấm bài thi (số phần, thời lượng, số từ tối thiểu, tiêu chí chấm) được đối chiếu với nguồn chính thức (ielts.org, British Council hoặc IDP). PR ghi nguồn và ngày kiểm; thông tin không kiểm chứng được thì không đưa vào.
- AC7: Câu hỏi và đoạn mẫu do ta tự soạn; không sao chép đề thật hoặc sách có bản quyền (reviewer kiểm).
- AC8: `reviewer` kiểm từng câu của mỗi bài trước khi merge.
- AC9: Bài `open` hiện rõ rằng đây là phần tự luyện, không tính điểm (hành vi FEAT-004 AC12).

## 6. Trạng thái màn hình
| Trạng thái | Hiển thị |
|---|---|
| Tab IELTS chưa có bài | "Lộ trình IELTS đang được soạn." (như FEAT-008 AC6) |
| Nhóm kỹ năng chưa có bài | Không hiện nhóm đó |
| Còn lại | Như FEAT-008 |

## 7. Bên bị ảnh hưởng
| Nơi | Thay đổi |
|---|---|
| packages/shared | Trường `skill`; `RoadmapLesson.skill?` |
| apps/api | `roadmap()` trả `skill` |
| apps/web, apps/mobile | Nhóm theo kỹ năng ở tab IELTS |
| content | 10 bài JSON mới (`tracks: ["ielts"]`, có thể thêm `grammar`/`cefr` nếu phù hợp) |

## 8. Câu hỏi mở
- Danh mục bài ở mục 4: grace thêm bớt trước khi soạn.
- Q9: Bài IELTS có cần xuất hiện trong tab CEFR/Ngữ pháp không? Mặc định: không (`tracks: ["ielts"]`).
- Nội dung có cần người bản ngữ hoặc giáo viên IELTS duyệt? Khuyến nghị có, trước khi phát hành store. PM không chặn tiến độ vì việc này.
