# FEAT-019: Game từ vựng (lật thẻ, đoán từ, tìm từ)

Trạng thái: **đề xuất, chờ grace chốt các điểm ở mục 9**. Chỉ lập kế hoạch, chưa sửa code sản phẩm.
Lịch sử: bắt đầu từ yêu cầu nghiên cứu "có nên thêm game (1 người, nhiều người, chơi với máy)" của grace (2026-12-21). Sau khi xem mock, grace **chọn 3 game từ vựng và bỏ các game ngữ pháp** ("Thử thách 60 giây", "Đấu với Bot Mầm" bị loại vì nhàm).
Bản mock tương tác: https://claude.ai/artifact/DU9ay4y8EqBPf5MoCj1bCY (từ trong mock chỉ là mẫu). Mock còn hai màn ngữ pháp cũ, **không làm**.
Liên quan: [FEAT-014](../FEAT-014-practice-difficulty/spec.md) (XP), [FEAT-015](../FEAT-015-duolingo-parity/spec.md) (XP lặp lại, mục tiêu ngày, streak, âm thanh), [FEAT-018](../FEAT-018-phat-am-ipa/spec.md) (loại nội dung mới có cùng rủi ro với app mobile cũ).

## 1. Kết luận ngắn
1. **Làm 3 game từ vựng một người**: lật thẻ ghép cặp, đoán từ kiểu Wordle, tìm từ trong bảng chữ.
2. **Điều kiện bắt buộc: dữ liệu từ vựng có cấu trúc.** App chưa có. Cần loại nội dung `vocabulary` trong CMS, **cần ADR và grace duyệt trước** (Q-V1).
3. **Chưa làm**: nhiều người thời gian thực, bảng xếp hạng, game ngữ pháp, đối thủ máy. Đối thủ máy có thể xét lại cho game từ vựng sau, không nằm trong FEAT này.
4. Mọi ước tính là **[Giả định]** của người soạn, chưa đo.

## 2. Hiện trạng (đã đọc repo)
- 40 bài ngữ pháp A1 đến C2 trong `content/lessons`. Loại câu: `choice`, `fill`, `order`, `tap`, `fix`, `translate`, `open` (`docs/content-schema.md`). **Không có từ vựng có cấu trúc**; `table` và `example` chỉ là văn bản hiển thị.
- Nội dung nằm trong database, soạn, duyệt, xuất bản ở `/admin` (ADR 0003).
- XP chỉ cộng một lần cho mỗi (bài, mức), tối đa 840 XP (`diem-xp-streak.md`). XP lặp lại, mục tiêu ngày, streak freeze đã được duyệt ở FEAT-015 nhưng **chưa làm xong**.
- `POST /me/attempts` lưu kết quả bài và server chấm lại "đạt" (R07). Chưa có WebSocket hay hồ sơ công khai.
- API Render gói miễn phí tự ngủ sau 15 phút (R03). Web Next.js, mobile Expo dùng chung `packages/shared`.

## 3. Ba game
| Mã | Game | Cách chơi | Dữ liệu cần |
|---|---|---|---|
| V1 | **Lật thẻ ghép cặp** | 12 thẻ (6 từ Anh và 6 nghĩa Việt), lật hai thẻ để ghép, đếm lượt | Cặp `từ - nghĩa` |
| V2 | **Đoán từ (kiểu Wordle)** | Đoán từ 5 chữ trong 6 lượt, gợi ý bằng nghĩa tiếng Việt, bàn phím đổi màu | Từ 5 chữ cái kèm nghĩa, và **danh sách từ hợp lệ** để kiểm tra lượt đoán (mock chưa kiểm tra) |
| V3 | **Tìm từ trong bảng chữ** | Bảng 7x7, chạm chữ đầu và chữ cuối của từ ẩn (ngang, dọc, chéo, xuôi hoặc ngược) | 4 đến 6 từ ngắn kèm nghĩa; bảng tạo bằng hàm thuần và kiểm tra không có từ ẩn ngoài ý muốn |

Yêu cầu chung: dùng `packages/shared` cho luật chơi (ghép cặp, chấm lượt đoán, sinh bảng, tính điểm) để web và mobile ra cùng kết quả; có âm thanh và pháo giấy của FEAT-015; chơi được bằng bàn phím trên web; có cờ bật/tắt tính năng.

## 4. Dữ liệu từ vựng (quyết định chính)
**Loại nội dung mới `vocabulary`**, ví dụ `{ word, meaningVi, partOfSpeech, level, topic, example? }`, cùng hệ CMS và quy trình duyệt của bài học (ADR 0003). Hai hướng, **cần ADR để chọn**:
| Hướng | Nội dung | Ưu | Nhược |
|---|---|---|---|
| **A (đề xuất)** | Từ vựng đứng riêng theo chủ đề và cấp CEFR, bài ngữ pháp có thể tham chiếu | Dùng được cho mọi game, tách khỏi bài; dễ mở rộng sang IELTS (FEAT-011) | Thêm bảng và màn admin mới |
| B | Mỗi bài ngữ pháp khai báo danh sách từ của bài | Ít thay đổi, từ gắn ngữ cảnh bài | Từ bị rải rác, khó lọc theo chủ đề; V2 cần đủ từ 5 chữ |

**Nguồn từ.** (1) Mình soạn bản nháp 150 đến 200 từ A1 đến A2, ưu tiên từ đã xuất hiện trong 40 bài hiện có (**[Giả định]** đủ cho V1 đến V3 lúc đầu; V2 cần tối thiểu vài chục từ 5 chữ để không lặp nhanh). (2) **grace rà nghĩa tiếng Việt trước khi xuất bản**: sai nghĩa là lỗi nặng nhất (R01). (3) Không chép danh sách có bản quyền (ví dụ Oxford 3000); nếu grace có danh sách riêng thì dùng được (R18). (4) Chỉ chọn từ tần suất cao, hợp trình độ thấp.
**Rủi ro app mobile cũ:** gặp loại nội dung lạ có thể hỏng (đã nêu ở FEAT-018). Phải làm hỗ trợ mobile hoặc giữ đường API riêng cho từ vựng, **không** nhét vào `lessonSchema` cũ.

## 5. Thiết kế
### 5.1 XP và streak
- XP game dùng cơ chế **XP lặp lại** của FEAT-015 (Q9, chưa chốt/chưa làm). Đề xuất: mỗi ván hoàn chỉnh cho XP nhỏ (V1 theo số cặp, V2 theo thắng/thua, V3 theo số từ tìm được; tối đa vài XP một ván **[Giả định]**), **trần 20 XP mỗi ngày từ game** để không cày vô hạn và không lấn át bài học. Giá trị đặt ở `/admin/xp`.
- Streak: một ván hoàn chỉnh tính vào ngày hoạt động nếu đủ ngưỡng (ví dụ V1 ghép hết, V3 tìm từ 3 từ trở lên; **[Giả định]**), cùng quyết định với Q11 của FEAT-015.
- Ván bỏ giữa chừng không tính XP và streak.

### 5.2 Chống gian lận
| Rủi ro | Cách giảm |
|---|---|
| Sửa điểm ở client | Server nhận kết quả ván rồi kiểm tra tính hợp lý (số lượt, thời gian tối thiểu, tập từ thuộc đề); XP do server tính |
| Gửi nhiều ván để cày XP | `clientAttemptId` idempotent, trần XP theo ngày, giới hạn tần suất (`@nestjs/throttler`) |
| Lộ đáp án trước khi chơi (V2, V3) | V2: server chọn từ của ván và chỉ xác nhận lượt đoán; V3: gửi danh sách từ ẩn nhưng chấm trên server khi nộp. Mock hiện để đáp án ở client, **chỉ để minh hoạ** |
| Đoán V2 bằng danh sách từ | Chấp nhận được (game học từ); trần XP đủ chặn cày |

### 5.3 Tác động lên hợp đồng (chỉ nêu, chưa soạn)
- Loại nội dung `vocabulary`: bảng/phiên bản/CMS mới theo ADR; điểm cuối đọc từ vựng cho client.
- Điểm cuối nhận kết quả ván game (có thể mở rộng `POST /me/attempts` bằng `mode: "game"` hoặc điểm cuối riêng); trần XP game theo ngày. **Tech-lead soạn hợp đồng sau khi grace chốt.**

## 6. Vì sao chưa làm nhiều người và thời gian thực
Render miễn phí tự ngủ và không dành cho production; ghép trận cần nhiều người cùng lúc mà hiện còn ít; cần WebSocket, hàng chờ, xử lý rớt mạng, mở rộng nhiều máy; cần hồ sơ công khai và điều khoản riêng tư (R10). Nếu sau này muốn "đấu với bạn", cách rẻ nhất là **thách đấu bất đồng bộ qua link** (cùng bộ từ, so điểm sau), không cần WebSocket. **Không nằm trong FEAT này.**

## 7. Rủi ro
| Rủi ro | Mức | Giảm |
|---|---|---|
| Nghĩa tiếng Việt sai | Cao | grace rà trước khi xuất bản, trạng thái duyệt như bài học |
| Thiếu từ nên game lặp nhanh | Vừa | Bắt đầu 150 đến 200 từ, mở rộng theo chủ đề; V1 và V3 chọn ngẫu nhiên từ kho |
| Game thành cày XP | Vừa | Trần 20 XP/ngày từ game |
| Mobile cũ hỏng vì loại nội dung mới | Vừa | Đường API riêng, hỗ trợ mobile trước khi bật cờ |
| Mobile chưa kiểm thiết bị (R02) | Vừa | Làm web trước |
| Phình phạm vi (chat, bạn bè, xếp hạng) | Cao | Giữ ranh giới: chỉ V1 đến V3 |

## 8. Giai đoạn đề xuất
| Giai đoạn | Nội dung | Điều kiện bắt đầu | Kết quả đo được |
|---|---|---|---|
| **G1** | ADR nội dung từ vựng + loại `vocabulary` + CMS + 150 đến 200 từ mẫu (đã rà nghĩa) | grace duyệt ADR (Q-V1) | Từ vựng soạn, duyệt, xuất bản được ở `/admin`; app mobile cũ không hỏng |
| **G2** | V1 lật thẻ (web), điểm cuối nhận kết quả, XP game có trần | G1 xong; XP lặp lại (FEAT-015 Q9) | Một ván lưu được, XP đúng, không cày được |
| **G3** | V2 đoán từ và V3 tìm từ (web) | G2 xong | Mỗi game chơi hết một ván, kết quả đúng |
| **G4** | Mobile cho cả ba game | Mobile đã kiểm thiết bị (R02) | Cùng kết quả web và mobile (hàm thuần dùng chung) |

## 9. Điều cần grace quyết (có đề xuất)
- **Q-V1. Dữ liệu từ vựng.** Đề xuất: viết ADR, chọn hướng A (từ vựng đứng riêng theo chủ đề và cấp), mình soạn 150 đến 200 từ A1 đến A2 để grace rà nghĩa. Có cho viết ADR không?
- **Q-V2. Thứ tự game.** Đề xuất V1 (lật thẻ) trước vì ít dữ liệu nhất, rồi V2, V3.
- **Q-V3. XP và streak từ game.** Đề xuất trần 20 XP/ngày từ game; ván hoàn chỉnh tính streak. Phụ thuộc Q9 và Q11 của FEAT-015.
- **Q-V4. Danh sách từ.** grace có danh sách từ riêng muốn dùng không, hay mình soạn từ các bài hiện có?

## 10. Tiêu chí chấp nhận (khi làm)
- AC-V1. Từ vựng soạn, duyệt, xuất bản ở `/admin` như bài học; bản nháp không hiện cho học viên.
- AC-V2. V1: ghép đúng hai thẻ thì giữ mở, sai thì úp lại; hết cặp thì kết thúc và hiện số lượt.
- AC-V3. V2: chấm màu đúng khi chữ lặp (ví dụ đáp án HOUSE, đoán SEEDS); từ ngoài danh sách bị báo không hợp lệ và không mất lượt; 6 lượt tối đa.
- AC-V4. V3: nhận diện đúng từ ẩn chọn theo cả hai chiều (xuôi, ngược); bảng không chứa từ ẩn ngoài ý muốn; chữ cuối không cùng hàng, cột, đường chéo thì báo rõ.
- AC-V5. XP do server tính, không vượt trần ngày (giờ Việt Nam), gửi lại cùng `clientAttemptId` không cộng trùng.
- AC-V6. Ván bỏ giữa chừng không tính XP và streak.
- AC-V7. Chơi được bằng bàn phím trên web, có thông báo cho trình đọc màn hình, có tắt âm.
- AC-V8. Cờ bật/tắt: tắt thì không còn lối vào và API từ chối kết quả game.
- AC-V9. App mobile cũ vẫn chạy khi có từ vựng trong database.
