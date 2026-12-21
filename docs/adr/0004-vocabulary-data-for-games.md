# ADR 0004: Bảng từ vựng riêng làm nguồn dữ liệu cho game, chọn từ theo cấp độ người học

- Trạng thái: **Accepted** (grace duyệt 2026-12-22)
- Ngày: 2026-12-22
- Liên quan: [FEAT-019](../planning/features/FEAT-019-tro-choi/spec.md), ADR 0003

## Bối cảnh
grace chọn làm 3 game từ vựng (lật thẻ ghép cặp, đoán từ kiểu Wordle, tìm từ trong bảng chữ). App chưa có dữ liệu từ vựng có cấu trúc: bài học chỉ chứa từ dạng văn bản (`table`, `example`). Cần quyết định kho từ nằm ở đâu, game chọn từ thế nào, và lấy dữ liệu từ nguồn nào.

## Các lựa chọn
| Lựa chọn | Nhận xét |
|---|---|
| A. Mỗi bài ngữ pháp khai báo danh sách từ ngay trong `lessonSchema` | Từ rải rác, không lọc được theo cấp hay độ dài, dễ trùng; đổi `lessonSchema` làm mobile cũ gặp dữ liệu lạ. **Không chọn.** |
| B. Bảng từ vựng riêng trong PostgreSQL, soạn và duyệt như bài học | Lọc bằng SQL, dùng chung cho mọi game và tính năng sau, không đụng `lessonSchema`. **Chọn.** |
| C. Nạp nguyên một từ điển mở (CC BY-SA) | Nhiều từ nhưng nghĩa không hợp người học, nghĩa vụ chia sẻ lại cùng giấy phép. **Không chọn.** |

Cách chọn từ cho một ván: không dùng tiến độ (bốc cả kho: nản người mới), chỉ từ của bài đã học (quá ít từ cho người mới), theo cấp độ người học, hoặc theo từng từ (ôn ngắt quãng). **Chọn theo cấp độ**; theo từng từ để sau.

## Quyết định
Chọn B.
- Bảng `vocab_items`: `id` (uuid, ổn định), `word` (chữ thường), `pos`, `meaning_vi`, `level` (A1 đến C2, liên kết bảng cấp của FEAT-017), `topic_key`, `example_en`, `example_vi?`, `word_length` (chỉ chữ a-z, tính sẵn), `status` (`draft | in_review | published`), `source`, `reviewed_by`, `row_version`, thời gian. Bảng `vocab_topics(key, name, sort_order)`. Bảng nối `lesson_vocab(lesson_id, vocab_id)` là tuỳ chọn, không bắt buộc cho game.
- Quy trình giống ADR 0003: file gốc `content/vocab/*.json` nhập vào DB khi trống, soạn và duyệt ở `/admin` (tab Từ vựng, quyền riêng), xuất ra JSON để sao lưu. **Chỉ từ `published` vào game.**
- Chọn từ theo cấp độ: trình độ hiện tại = cấp CEFR cao nhất trong các bài người học đã mở (từ bảng `progress`), mặc định A1. Ván lấy từ có cấp nhỏ hơn hoặc bằng trình độ đó, khoảng 70% ở cấp hiện tại và 30% ở cấp dưới (**[Giả định]**, chỉnh được). Người học có thể chọn tay cấp hoặc chủ đề khác. Thiếu từ thì mở rộng lên một cấp.
- **Server chọn từ của ván**, không gửi cả kho xuống client.
- Điểm cuối đọc từ vựng là đường riêng, **không** đổi `lessonSchema` hay `GET /lessons`, nên app mobile cũ không hỏng.
- Nguồn dữ liệu: **mình soạn từ và nghĩa tiếng Việt ngắn gọn** từ các bài hiện có, grace rà từng nghĩa trước khi xuất bản; 200 đến 300 từ A1 đến A2, ít nhất khoảng 40 từ 5 chữ cái. **Không chép** Oxford 3000/5000 hay English Profile (có bản quyền). Từ điển Anh-Việt mở dùng CC BY-SA chỉ để đối chiếu; muốn nạp hàng loạt phải có ADR riêng và bảng riêng.
- Game Đoán từ bản đầu chấp nhận mọi chuỗi 5 chữ cái, không kiểm tra từ điển.
- Không thêm `vocab_progress` (ôn theo từng từ) ở đợt này; `vocab_items.id` ổn định để thêm sau.

## Hệ quả
- Cần migration, điểm cuối API, tab admin, seed và test; nội dung phải được rà nghĩa (R01) trước khi bật game.
- Thêm một loại nội dung cần sao lưu và quyền riêng trong RBAC.
- Chọn theo cấp độ cần ít nhất vài chục từ mỗi cấp, nếu không ván lặp nhanh.
- Chưa có kiểm tra pháp lý cho giấy phép nguồn; bản đầu tránh phụ thuộc nguồn bên ngoài.

## Cách đảo ngược
Bảng và điểm cuối từ vựng độc lập với `progress`, `attempts` và `lessons`, bỏ đi không ảnh hưởng dữ liệu học. `content:export` giữ bản JSON của mọi từ đã xuất bản.
