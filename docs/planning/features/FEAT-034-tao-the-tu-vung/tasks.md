# Việc

## Giai đoạn A: bản thử (không đụng code sản phẩm)
Script thử nằm trong thư mục tạm của phiên, bỏ sau khi thử. Kết quả để ở `trial/`.
- [x] A1. Tải CEFR-J 1.6, ipa-dict, Tatoeba, Wiktionary tiếng Việt.
- [x] A2. Chọn 50 từ A1 ngẫu nhiên có hạt giống: 25 danh từ, 10 động từ, 10 tính từ, 5 loại khác; bỏ từ đã có ở Bài 1.
- [x] A3. Gắn phiên âm (R3), chọn tối đa 4 câu Tatoeba mỗi từ (3 đến 9 từ, ưu tiên câu có bản dịch).
- [x] A4. Model rẻ viết: `số|nghĩa|ghi chú|ví dụ 1|ví dụ 2`, ví dụ là `#k~bản dịch` (chọn câu có sẵn) hoặc `câu Anh~bản dịch`.
- [x] A5. Ghép JSON, chạy kiểm tra tự động (AC1, 2, 4, 6, 7, 8) và đối chiếu nghĩa.
- [x] A6. Soát tay 50 thẻ (AC3, AC5), viết `trial/report.md`.

## Giai đoạn B: làm thật (chỉ khi giai đoạn A đạt)
Mỗi việc một nhánh, một PR, viết test trước.
- [ ] B1 `feat/feat-033-t1-card-builder`: `scripts/course-cards/`: `select.mjs`, `ipa.mjs` (R3), `examples.mjs`, `assemble.mjs`, `check.mjs`; test cho chuẩn hoá phiên âm, khớp dạng từ trong câu, đọc dòng của model. Trước B1: đạt AC8. Dữ liệu tải về không commit.
- [ ] B2 `feat/feat-033-t2-credits`: màn "Nguồn dữ liệu" trên web và app (R5), danh sách tác giả sinh từ file của B1.
- [ ] B3 `feat/feat-033-t3-a1-content`: nội dung A1 theo bộ chủ đề, mỗi bộ một file trong `content/courses/`, soát rồi mới nhập.
- [ ] B4: A2, B1, B2, mỗi cấp một PR.

Bổ sung khi thực thi:
- Admin nhập được nhiều file bộ từ một lần (16 bộ A1).
- Sửa tay nghĩa, phiên âm, câu ví dụ đặt ở `scripts/course-cards/overrides.<cấp>.json`; không sửa trực tiếp file trong `content/courses` vì chạy lại script sẽ ghi đè.
- Phiên âm ipa-dict lấy biến thể đầu nên có từ sai; cấp sau cần soát các từ nhiều biến thể.
