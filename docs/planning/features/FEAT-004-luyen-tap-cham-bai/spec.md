# FEAT-004: Luyện tập và chấm bài

Trạng thái: đề xuất. Giai đoạn: MVP. Áp dụng cho **web và mobile** (cùng hành vi, giao diện viết riêng; mobile làm ở FEAT-009).

## 1. Mục tiêu
Sau khi đọc bài, người học làm bài tập ngay, biết đúng sai và lý do từng câu, thấy điểm cả bài, và kết quả được giữ lại.

## 2. Người dùng và quyền
| Vai trò | Làm bài | Kết quả lưu ở |
|---|---|---|
| Khách | Được | Trên máy (localStorage / bộ nhớ app) |
| Đã đăng nhập | Được | Server (`attempts`, `progress`), có bản sao tạm trên máy khi mất mạng |

## 3. Phạm vi
Trong phạm vi:
- Làm đủ 6 loại bài tập trong schema: `choice`, `fill`, `fix`, `order`, `translate`, `open`.
- Chấm tự động, giải thích từng câu, tổng kết cấp và cả bài, làm lại câu sai.
- Ghi tiến độ và lịch sử làm bài; đồng bộ lại khi mất mạng.
- Siết điểm 0 đến 100 và quy tắc "tiến độ chỉ đi lên" ở API.

Ngoài phạm vi:
- Hai dạng bài cũ `tap` và `para` (FEAT-006 quyết định cách chuyển).
- Chấm tự luận bằng AI, chấm phát âm.
- Hẹn giờ, bảng xếp hạng, tính điểm theo độ khó.
- Ôn lại câu sai ở bài khác (FEAT-010).
- Màn tổng hợp điểm và lịch sử (FEAT-007).

## 4. Quy tắc làm bài và chấm điểm
| Loại | Người học làm | Đúng khi |
|---|---|---|
| `choice` | Chọn một đáp án | Chỉ số chọn = `answer` |
| `fill` | Gõ từ/cụm | `isTextAnswerCorrect(input, answers)` |
| `fix` | Chạm vào từ sai trong câu (tách bằng dấu cách), rồi gõ từ sửa | Chạm đúng vị trí `wrongIndex` **và** gõ khớp `correction` |
| `order` | Chạm các từ theo thứ tự để ghép câu | Câu ghép khớp `answer` sau `normalizeAnswer` |
| `translate` | Gõ câu tiếng Anh | Khớp một trong `answers`; nếu không khớp thì xem `modelAnswer` và **tự đánh giá** "đúng ý / chưa đúng ý"; tự đánh giá "đúng ý" tính là đúng |
| `open` | Gõ câu trả lời | **Không chấm.** Xem `rubric` và `sample` rồi bấm "Mình đã đối chiếu" |

- Điểm bài = `round(số câu đúng / số câu chấm được * 100)`. Câu `open` không nằm trong mẫu số.
- Bài chỉ có `open`: không có điểm; hoàn thành khi đã đối chiếu mọi câu.
- Bài "Hoàn thành" khi đã trả lời mọi câu chấm được **và đạt** (xem AC27, AC28; trước đây không cần đúng hết). Điểm cao nhất được giữ ở `progress`; mọi lần làm được giữ ở `attempts`.

## 5. Tiêu chí chấp nhận
**Luồng**
- AC1: Trang bài có nút "Làm bài tập" dẫn vào phần luyện tập của chính bài đó.
- AC2: Bài tập hiện theo thứ tự cấp (`exercises[0]`, `[1]`, ...). Đầu mỗi cấp hiện `title` và `instruction`. Mỗi lần hiện **một câu**.
- AC3: Mỗi câu có nút "Kiểm tra". Sau khi kiểm tra: hiện đúng/sai bằng chữ và biểu tượng (không chỉ màu), đáp án đúng, `explanation` (loại `translate` hiện `modelAnswer`), rồi nút "Câu tiếp". Câu đã kiểm tra không sửa được trong lần làm này.
- AC4: Cuối mỗi cấp hiện tổng kết "đúng x/y".
- AC5: Cuối bài hiện điểm %, danh sách câu sai (câu hỏi, đáp án của bạn, đáp án đúng, giải thích), và các nút "Làm lại câu sai", "Làm lại cả bài", "Bài tiếp theo" (có khi còn bài sau trong lộ trình) hoặc "Về lộ trình".
- AC6: "Làm lại câu sai" chỉ hỏi lại các câu sai; kết quả lần làm lại **không** ghi đè điểm lần đầu nhưng được ghi thành một lần làm mới.

**Từng loại**
- AC7 (`choice`): chọn đáp án bằng chạm hoặc bàn phím; chưa chọn thì nút "Kiểm tra" bị khóa.
- AC8 (`fill`): bỏ trống thì không kiểm tra được; "Hello." và "hello" cùng đúng nếu `answers` có "Hello".
- AC9 (`fix`): chạm một từ để chọn (đổi lựa chọn được trước khi kiểm tra); có ô gõ từ sửa; nút "Gợi ý" hiện `hint` nếu bài có.
- AC10 (`order`): chạm từ để thêm vào câu, chạm từ đã thêm để bỏ; nút "Xóa hết".
- AC11 (`translate`): đúng như bảng ở mục 4, gồm hai nút tự đánh giá khi không khớp.
- AC12 (`open`): sau khi nộp hiện `rubric` và `sample` (nếu có), không hiện đúng/sai, không tính điểm.

**Lưu kết quả**
- AC13: Bấm bắt đầu cấp đầu tiên của bài thì bài thành "Đang học" (không hạ bài đã "Hoàn thành").
- AC14: Xong bài, người đã đăng nhập: ghi một lần làm (`attempts`) và đặt tiến độ "Hoàn thành" với điểm nếu bài đạt (AC27); chưa đạt thì chỉ ghi lần làm; điểm hiển thị là điểm cao nhất.
- AC15: Khách: kết quả ghi trên máy, mở lại vẫn còn.
- AC16: Gửi lên server lỗi (mất mạng, 5xx): không mất kết quả; hiện "Đã lưu trên máy, sẽ đồng bộ khi có mạng"; tự gửi lại khi mở app lần sau hoặc khi có mạng; không gửi trùng một lần làm hai lần.
- AC17 (nên có): thoát giữa chừng rồi mở lại đúng bài trên cùng thiết bị thì hỏi "Tiếp tục từ câu đang làm?".

**API (hợp đồng ở `api-contract.yaml`)**
- AC18: `POST /me/attempts` và `PUT /me/progress/{lessonId}` từ chối `score` ngoài 0 đến 100 (400).
- AC19: `PUT /me/progress/{lessonId}` với `in_progress` trên bài đã `completed` giữ nguyên `completed`; `score` lưu giá trị lớn hơn giữa cũ và mới.
- AC20: `lessonId` không tồn tại: 404 (đã có).
- AC21: `answers` lớn hơn 64 KB bị từ chối (413 hoặc 400).

**Chất lượng**
- AC22: Dùng được bằng bàn phím trên web; nút chạm tối thiểu 44 px trên mobile; phản hồi đúng/sai đọc được bằng trình đọc màn hình.
- AC23: Logic chấm là hàm thuần trong `packages/shared`, có test cho cả 6 loại, dùng chung web và mobile.

### Giới hạn thời gian và điều kiện đạt (bổ sung 2026-12-12, theo yêu cầu của grace)
- AC24: Mỗi lần chỉ hiện một câu, toàn màn hình: thanh tiến độ, đồng hồ đếm ngược, câu hỏi, ô trả lời, nút. Tiêu đề cấp và hướng dẫn chỉ hiện ở màn chuyển cấp, không lặp trên mỗi câu.
- AC25: Mỗi câu có thời gian tối đa, đếm ngược từ lúc câu hiện ra: `choice` và `tap` 20 giây, `fill` 30 giây, `fix` và `order` 45 giây, `translate` 90 giây. `open` không giới hạn. Bảng này nằm ở `timeLimitSeconds` trong `packages/shared` để web và mobile dùng chung.
- AC26: Hết giờ trước khi bấm "Kiểm tra" thì câu đó tính là **sai** (`timedOut`), hiện "Hết giờ" cùng đáp án đúng và giải thích; đáp án gõ dở không được chấm. Câu `translate` hết giờ không được tự đánh giá "đúng ý".
- AC27: Bài **đạt** khi điểm >= 70% (`PASS_SCORE`); câu hết giờ nằm trong mẫu số như câu sai. Bài chỉ có `open` luôn đạt. Điểm 70% là mặc định, grace có thể đổi.
- AC28: Bài **chưa đạt** thì không chuyển sang "Hoàn thành" (vẫn "Đang học"), nhưng lần làm vẫn được ghi vào `attempts` kèm điểm. Màn kết quả báo "Chưa đạt" và nút chính là "Làm lại cả bài". "Làm lại câu sai" chỉ để ôn, không làm bài đạt.
- AC29: Hết giờ gửi lên server là `value: ""`, `correct: false`; không đổi `api-contract.yaml`.
- AC30: Đồng hồ nhìn được (số giây và vòng/thanh), đổi màu khi còn dưới 5 giây và không chỉ dựa vào màu; máy bật "giảm chuyển động" thì tắt animation, đồng hồ vẫn đếm. Hiệu ứng chuyển câu, đúng/sai và thanh tiến độ dùng transform/opacity.

## 6. Trạng thái màn hình
| Trạng thái | Hiển thị |
|---|---|
| Đang tải bài | Khung chờ |
| Bài không tồn tại | "Không tìm thấy bài này." + về lộ trình |
| Bài không có bài tập | Không hiện nút "Làm bài tập" |
| Đang lưu kết quả | Nút "Đang lưu..." không khóa việc xem kết quả |
| Lưu lỗi | Thông báo AC16, có nút "Thử gửi lại" |
| Chưa đăng nhập | Làm bài bình thường; cuối bài gợi ý "Đăng nhập để giữ tiến độ trên mọi thiết bị" (không chặn) |

## 7. Bên bị ảnh hưởng
| Nơi | Thay đổi |
|---|---|
| packages/shared | Hàm chấm thuần (`gradeItem`, `scoreOf`, `buildAnswers`); siết `MAX_SCORE` = 100 |
| apps/api | Tiến độ "chỉ đi lên"; giới hạn kích thước `answers` |
| apps/web | Trang luyện tập, lưu cục bộ, hàng đợi gửi lại |
| apps/mobile | Làm ở FEAT-009, dùng lại hàm chấm |
| content | Không đổi |

## 8. Câu hỏi mở
- Q2 và Q3 (brief) đã có mặc định như mục 4. Đã đổi ngày 2026-12-12: bài phải đạt 70% mới hoàn thành (AC27, AC28). Máy chủ chưa kiểm tra điều này (client gửi `completes`); ghi nhận là rủi ro đã biết.
- Điểm do máy khách tự tính và gửi lên; server không chấm lại. Chấp nhận ở MVP vì không có bảng xếp hạng. Nếu sau này có, chấm lại ở server.
