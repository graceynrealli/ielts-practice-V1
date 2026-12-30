# FEAT-031: Khoá từ vựng CEFR (học thẻ + bài tập)

Trạng thái: **chốt ngày 31/12/2026** (dựng khung cho admin, web và app).

## 1. Mục tiêu
Người học đi theo từng bộ từ vựng (vd "Từ vựng cơ bản A1"): mỗi bài vài chục thẻ trở xuống, học thẻ trước rồi làm bài tập. Admin nhập nội dung bằng file JSON.

## 2. Cách làm đã cân nhắc
| Cách | Được | Mất |
|---|---|---|
| **A. Bảng riêng, thẻ của một bài lưu JSON (chọn)** | Không đụng game; nhập/xuất cả bộ đơn giản; giống cách lưu bài học | Một từ có thể nằm ở cả kho game và khoá học |
| B. Mở rộng `vocab_items` | Một kho từ duy nhất | Phải nới quy tắc 3-12 chữ a-z mà game đang dựa vào |
| C. Nhét vào bảng `lessons` | Dùng lại duyệt bài | Khuôn bài học bắt buộc `sections`, `exercises`, không hợp thẻ từ |

## 3. Quy tắc
- R1: Bộ từ (deck) → bài (lesson) → thẻ. Một bài có 4-40 thẻ.
- R2: Nhập chỉ tạo **bản nháp**. Bản đang đăng giữ nguyên cho đến khi xuất bản nháp. Ẩn bài thì người học không thấy nữa.
- R3: Quyền dùng lại của từ vựng: `vocab.read` xem, `vocab.edit` nhập, `vocab.publish` xuất bản và ẩn. Mọi thao tác ghi nhật ký.
- R4: Tab CEFR hiện các bộ từ khi có ít nhất một bài đã đăng; chưa có thì giữ như cũ.
- R5: Bài N mở khi đã học hết thẻ bài N-1. Bài tập mở khi đã học hết thẻ của bài đó.
- R6: Sao: học thẻ 1, bài tập Dễ/Vừa/Khó mỗi mức 1. Nghe viết và Luyện nói hiện "Sắp có".
- R7: Bài tập sinh từ thẻ, mỗi thẻ một câu. Đạt khi đúng từ 80%.
- R8: XP chỉ cấp một lần cho mỗi (bài, mức). Học thẻ nhận mức XP Dễ. Server tự chấm bài tập từ câu trả lời, không tin điểm của client.
- R9: Khách trên app học được, tiến độ lưu trên máy, không có XP và chưa gộp vào tài khoản khi đăng nhập.

## 4. File nhập
```json
{ "deck": { "id": "cefr-a1-basic", "level": "A1", "title": "Từ vựng cơ bản A1", "order": 1 },
  "lessons": [ { "order": 1, "title": "Bài 1", "cards": [
    { "word": "a", "pos": "article", "ipa": "ə", "meaningVi": "một", "noteVi": "…",
      "examples": [ { "en": "I have a dog.", "vi": "Tôi có một con chó." } ] } ] } ] }
```
Mã bài là `<deck.id>-<order>`. Nhập lại cùng mã thì ghi đè bản nháp; bài giống hệt bị bỏ qua.

## 5. Chưa làm ở đợt này
Sửa từng thẻ ngay trên web (sửa bằng cách tải file, sửa, nhập lại), lưu từ, tạm dừng rồi học tiếp đúng thẻ, đếm giờ bài tập, nghe viết, luyện nói.
