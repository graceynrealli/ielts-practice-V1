# Bản thử 50 từ A1 (31/12/2026)

Model viết: Claude Haiku 5.5, một lần chạy cho cả 50 từ. Người chấm: Claude (không phải giáo viên bản ngữ).
`cards.txt` là 50 thẻ để đọc ([t] câu Tatoeba, [m] model viết), `deck.json` là file nhập, `credits.json` là tác giả câu Tatoeba.

## Kết quả
| Mã | Ngưỡng | Đo được | Đạt? |
|---|---|---|---|
| AC1 qua `parseCourseFile` | không lỗi | không lỗi | Đạt |
| AC2 phiên âm từ từ điển | 50/50 | 50/50 (xem lỗi ký hiệu bên dưới) | Đạt |
| AC3 nghĩa đúng, đúng nghĩa cần | ≥ 48/50 | 49/50 | Đạt |
| AC4 ví dụ chứa từ | 100% | 100/100 | Đạt |
| AC5 ví dụ tự nhiên, dịch đúng | ≥ 95% | 96/100 | Đạt, sát ngưỡng |
| AC6 ví dụ trong vốn từ A1, A2 | ≥ 90% | 98/100 | Đạt |
| AC7 câu Tatoeba có tác giả | 100% | 29/29 | Đạt |
| AC8 đầu ra mỗi từ | ≤ 150 token | khoảng 720 token | **Trượt** |

## Lỗi ghi nhận
- Thẻ 1 `wake` (danh từ): cho nghĩa "vệt sóng sau tàu", đúng nhưng người mới không cần. Lỗi từ danh sách nguồn (CEFR-J xếp danh từ này vào A1); model có ghi chú là từ hiếm.
- Thẻ 8, "Buy dog feed at the store.": người Mỹ nói "dog food".
- Thẻ 9, "His house is near the subway.": bản dịch Tatoeba "gần tàu điện ngầm" thiếu "ga".
- Thẻ 24, "Where do you live in Turkey?": câu nói về nước Thổ Nhĩ Kỳ, thẻ dạy con gà tây.
- Thẻ 25, "My heart is happy today.": tiếng Anh không tự nhiên.
- Hai bản dịch Tatoeba (thẻ 30, 38) thiếu viết hoa hoặc dấu chấm.

## Phát hiện
1. **Token:** agent dùng 58.934 token cho 50 từ, trong đó đầu ra 36.060. Phần chữ ghi ra file chỉ 6.783 ký tự; phần còn lại nhiều khả năng là model suy luận. Cứ thế này thì A1 (1.164 từ) khoảng 1,4 triệu token.
2. **Đối chiếu Wiktionary không dùng được:** đánh dấu 7 thẻ, cả 7 đều đúng nghĩa; không bắt được lỗi nào ở trên. Nên bỏ.
3. **Ký hiệu phiên âm:** ipa-dict ghi `ə` cho âm nhấn (`cut` /kət/, `jump` /dʒəmp/, `subway` /ˈsəbˌweɪ/), trong khi Bài 1 dùng `ʌ` (`from` /frʌm/). Cần thêm vào R3: `ə` được nhấn thì đổi thành `ʌ`.
4. **Tatoeba ít được chọn:** 29/100 câu. Bộ lọc theo mặt chữ không biết từ loại, nên model tự viết nhiều. Trong 4 lỗi ví dụ, 2 ở câu Tatoeba (thẻ 9, 24) và 2 ở câu model viết (thẻ 8, 25).
5. **Danh sách nguồn có mục lạ ở A1** (`wake`, `feed`, `saw` danh từ, `having`): cần một bước lọc trước khi chia bộ.

## Đề xuất trước giai đoạn B
- Bớt suy luận của model: thử lại 50 từ với mức suy luận thấp hoặc gọi API tắt suy luận, mục tiêu đạt AC8.
- Bỏ đối chiếu Wiktionary. Thay bằng: model tự đánh dấu "từ hoặc nghĩa hiếm ở trình độ này", người soát xem các thẻ đó và một mẫu ngẫu nhiên.
- Sửa R3 như mục 3.

## Chạy lại ở mức suy luận thấp
Đầu ra khoảng 366 token mỗi từ (tổng 41.415 token cho 50 từ, giảm 30%), chọn câu Tatoeba nhiều hơn hẳn. AC8 (150) vẫn chưa đạt: phần chữ ghi ra chỉ khoảng 40 token mỗi từ, còn lại là chi phí suy luận không tắt được qua agent. Chủ dự án yêu cầu làm tiếp, nên A1 chạy với mức này.
