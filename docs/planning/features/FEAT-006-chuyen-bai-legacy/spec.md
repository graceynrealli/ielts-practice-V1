# FEAT-006: Chuyển 13 bài HTML cũ sang JSON

Trạng thái: đề xuất. Giai đoạn: MVP. Nguồn: `content/legacy-html/` (bài 04, 06, 09 đến 19). Bài 05 đã chuyển (`content/lessons/a1-05-so-huu.json`).

## 1. Mục tiêu
Có đủ 14 bài ngữ pháp A1 đến A2 dưới dạng dữ liệu có cấu trúc để web và mobile cùng dùng, với nội dung và đáp án đúng như bản HTML đã học thử.

## 2. Người dùng và quyền
Người học (khách và đã đăng nhập) đọc và làm bài. Người soạn nội dung là agent `content` và grace duyệt. Không có màn quản trị.

## 3. Phạm vi
Trong phạm vi:
- Chuyển 13 bài, giữ nguyên văn phong, ví dụ, bảng, đáp án.
- Mở rộng schema để chứa dạng bài `tap` (chạm vào từ) có ở 6 bài.
- Gán trình độ, thứ tự, `tracks` cho từng bài.

Ngoài phạm vi:
- Soạn bài mới (B1 trở lên, IELTS): FEAT-011 và giai đoạn sau.
- Chuyển tiến độ localStorage của bản HTML cũ (mỗi bài một khóa riêng, không có tài khoản; không đáng chuyển).
- Sửa nội dung ngữ pháp (nếu thấy lỗi thì ghi chú cho grace, không tự đổi).
- Xóa thư mục `legacy-html` (giữ làm nguồn tham chiếu tới khi grace chốt).

## 4. Xếp trình độ và mã bài (mặc định Q4)
| Bài | Tên | Mã bài (`id`) | Trình độ | `order` | Cấp bài tập cũ |
|---|---|---|---|---|---|
| 04 | Danh từ đếm được | `a1-04-danh-tu-dem-duoc` | A1 | 4 | định dạng riêng (cần đọc kỹ) |
| 06 | This, that, these, those | `a1-06-this-that-these-those` | A1 | 6 | định dạng riêng |
| 09 | Tính từ và trạng từ | `a1-09-tinh-tu-trang-tu` | A1 | 9 | định dạng riêng |
| 10 | Trạng từ chỉ tần suất | `a1-10-trang-tu-tan-suat` | A1 | 10 | tap, mcq, fill, fix, order, write |
| 11 | Giới từ in, on, at | `a1-11-gioi-tu` | A1 | 11 | `kind`: pick, fill, fix (viết lại cả câu)... |
| 12 | Thì hiện tại đơn | `a1-12-hien-tai-don` | A1 | 12 | tap, mcq, para, fix, order, write |
| 15 | Trật tự từ trong câu | `a1-15-trat-tu-tu` | A1 | 15 | tap, mcq, fix, order x2, write |
| 16 | Phủ định và nghi vấn với do | `a1-16-phu-dinh-nghi-van-do` | A1 | 16 | tap, mcq, fill, fix, order, write |
| 17 | Câu hỏi Wh- | `a1-17-cau-hoi-wh` | A1 | 17 | mcq x2, fill, fix, order, write |
| 18 | There is và there are | `a1-18-there-is-there-are` | A1 | 18 | mcq x2, fill, fix, order, write |
| 13 | Like, love, hate + V-ing | `a2-13-like-love-hate-ving` | A2 | 13 | tap, mcq, para, fix, order, write |
| 14 | Thì hiện tại tiếp diễn | `a2-14-hien-tai-tiep-dien` | A2 | 14 | mcq x3, fill, fix, write |
| 19 | Can, could và câu mệnh lệnh | `a2-19-can-could-menh-lenh` | A2 | 19 | tap, mcq, fill, fix, order, write |

Tên tệp = `id`. `slug` = phần tên sau mã (ví dụ `danh-tu-dem-duoc`), giống cách bài 05 dùng `so-huu`. `title` dạng "Bài NN: ..." như bài 05. `version` = 1. `tracks` mặc định. Thứ tự A1 theo số bài (04, 05, 06, 09, ..., 18) vì mỗi bài dựa vào bài trước (ví dụ bài 10 dùng trạng từ tần suất cho bài 12).

## 5. Quy tắc chuyển loại bài tập
| Bản cũ | Schema mới | Ghi chú |
|---|---|---|
| `mcq` | `choice` | Giữ thứ tự đáp án; `answer` là chỉ số |
| `fill` | `fill` | Mọi đáp án chấp nhận được thành phần tử của `answers` |
| `fix` (chạm từ sai rồi sửa) | `fix` | `wrongIndex` tính theo tách từ bằng dấu cách |
| `fix` kiểu **viết lại cả câu** (ví dụ bài 11) | `fill` | `prompt` là câu sai kèm yêu cầu viết lại; `answers` là các câu đúng chấp nhận |
| `order` | `order` | Giữ `words` và `answer` |
| `write` có đáp án mẫu | `translate` | `answers` + `modelAnswer` |
| `write` chỉ có "Xem câu mẫu" | `open` | `rubric` (gợi ý chấm) + `sample` |
| `tap` (chạm vào từ) | **`tap` (mới)** | Xem mục 6 |
| `para` (điền cả đoạn) | `fill` | Mỗi chỗ trống một câu `fill`; lời dẫn của đoạn đưa vào `instruction`. Mất mạch đoạn văn, chấp nhận; ghi chú trong PR |
| `kind: pick` (bài 11) | `choice` | Các đáp án in/on/at |

Một cấp trong schema phải cùng loại. Cấp cũ trộn loại thì tách thành nhiều cấp.

## 5b. Hai chỗ schema hiện tại chưa biểu đạt được (phát hiện khi chuyển batch 1)
Khi chuyển bài 04, 06, 09, agent `content` gặp hai trường hợp mà schema `lesson.ts` không diễn đạt đúng:
1. **`fix` mà cách sửa là bỏ một từ** (ví dụ "She has a long hair" bỏ `a`) hoặc sửa bằng cả câu (đảo vị trí từ). `correction` hiện là chuỗi người học phải **gõ** khớp; ghi "bỏ a" thì không ai gõ đúng được. Quyết định: thêm `remove?: boolean` (true: chỉ cần chạm đúng từ sai, không có ô gõ; `correction` chỉ để hiển thị) và `accepted?: string[]` (các cách gõ chấp nhận, mặc định `[correction]`).
2. **`order` có nhiều cách xếp đúng** (bài 06 cấp 5 câu 2: "These books are new." và "These are new books."). Quyết định: thêm `alsoAccept?: string[]` (các câu đúng khác); giữ `answer` là câu chuẩn để hiển thị.
Cả hai là trường tùy chọn, tương thích ngược với bài 05. T006-1 làm cùng dạng `tap`; `gradeItem` (practice.ts) và `docs/content-schema.md` cập nhật theo. Không đổi API.

## 6. Dạng bài mới `tap`
Câu hỏi: "Chạm vào [từ cần tìm] trong câu." Mỗi câu có `sentence` (tách bằng dấu cách), `answerIndex` (chỉ số từ đúng, phải là chữ chứ không phải dấu câu), `explanation`. Mỗi cấp có `instruction` nêu cần chạm gì. Chấm: đúng khi chạm đúng chỉ số. Cách tính điểm giống `choice`. Giao diện: web (T006-3) và mobile (T009-7).

## 7. Tiêu chí chấp nhận
- AC1: Có đủ 13 tệp mới trong `content/lessons/` theo bảng mục 4; mọi tệp qua `lessonSchema` và bài kiểm tính toàn vẹn (T008-3).
- AC2: Mỗi bài đủ các phần như bản cũ: giải thích tiếng Việt, bảng, ví dụ, mẹo và **lỗi người Việt hay mắc**, bảng tóm tắt. Mô tả PR có bảng đối chiếu "số cấp và số câu: cũ - mới" cho từng bài, hai bên bằng nhau.
- AC3: Mọi đáp án chấp nhận ở bản cũ có trong `answers` của bản mới; không thêm hoặc bỏ đáp án nếu không nêu lý do trong PR.
- AC4: Không còn thẻ HTML thô trong văn bản. Chỉ dùng `**đậm**` như `docs/content-schema.md`.
- AC5: `reviewer` kiểm từng câu (đáp án, giải thích, ví dụ tiếng Anh đúng ngữ pháp) và ghi kết quả vào PR trước khi merge.
- AC6: Schema có `tap`, `fix.remove`, `fix.accepted`, `order.alsoAccept` (mục 5b); `lessonSchema` từ chối `tap` có `answerIndex` trỏ vào dấu câu hoặc ngoài câu; `gradeItem` chấm đúng `tap` (test).
- AC7: `GET /roadmap?track=grammar` trả A1: 11 bài (04, 05, 06, 09, 10, 11, 12, 15, 16, 17, 18) và A2: 3 bài (13, 14, 19), mỗi trình độ theo thứ tự `order`.
- AC8: Web và mobile làm được mọi cấp của cả 14 bài, không bài nào có cấp hiển thị lỗi.
- AC9: Tệp HTML cũ không bị sửa hoặc xóa trong feature này.

## 8. Bên bị ảnh hưởng
| Nơi | Thay đổi |
|---|---|
| content | 13 tệp JSON mới |
| packages/shared | Schema `tap`, chấm `tap`, cập nhật `docs/content-schema.md` |
| apps/web | Thành phần làm câu `tap` |
| apps/mobile | Thành phần làm câu `tap` (FEAT-009) |
| apps/api | Không đổi (đọc `content/lessons` khi khởi động: `lessons.service.ts:12-17`) |

## 9. Câu hỏi mở
- Q4 (brief): bảng xếp trình độ ở mục 4 là đề xuất của PM; grace có thể đổi (đổi chỉ cần sửa `level`, `id` và tên tệp).
- Có bài nào trong 13 bài cần sửa nội dung ngữ pháp trước khi đưa lên? Mặc định: không sửa, chỉ ghi chú.
- API nạp bài vào bộ nhớ khi khởi động (`lessons.service.ts`), nên thêm bài cần **khởi động lại/deploy API**. Chấp nhận ở MVP (14 bài, vài trăm KB).
