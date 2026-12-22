# FEAT-019: Game từ vựng (lật thẻ, đoán từ, tìm từ)

Trạng thái: **đề xuất, chờ grace chốt các điểm ở mục 9**. Chỉ lập kế hoạch, chưa sửa code sản phẩm.
Lịch sử: bắt đầu từ yêu cầu nghiên cứu "có nên thêm game (1 người, nhiều người, chơi với máy)" của grace (2026-12-21). Sau khi xem mock, grace **chọn 3 game từ vựng và bỏ các game ngữ pháp** ("Thử thách 60 giây", "Đấu với Bot Mầm" bị loại vì nhàm).
Bản mock tương tác: https://claude.ai/artifact/DU9ay4y8EqBPf5MoCj1bCY (từ trong mock chỉ là mẫu). Mock còn hai màn ngữ pháp cũ, **không làm**.
Liên quan: [FEAT-014](../FEAT-014-practice-difficulty/spec.md) (XP), [FEAT-015](../FEAT-015-duolingo-parity/spec.md) (XP lặp lại, mục tiêu ngày, streak, âm thanh), [FEAT-018](../FEAT-018-phat-am-ipa/spec.md) (loại nội dung mới có cùng rủi ro với app mobile cũ).

## 1. Kết luận ngắn
1. **Làm 3 game từ vựng một người**: lật thẻ ghép cặp, ghép chữ, tìm từ trong bảng chữ.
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
| V2 | **Ghép chữ** (thay Đoán từ kiểu Wordle theo ý grace 2026-12-22) | Hiện nghĩa tiếng Việt, lộ sẵn khoảng 40% chữ, người chơi chạm các chữ cái trong khay (có thêm 2 chữ nhiễu) để điền ô còn thiếu; 10 từ một ván | Từ 4 đến 8 chữ cái kèm nghĩa; không cần danh sách từ hợp lệ |
| V3 | **Tìm từ trong bảng chữ** | Bảng 7x7, chạm chữ đầu và chữ cuối của từ ẩn (ngang, dọc, chéo, xuôi hoặc ngược) | 4 đến 6 từ ngắn kèm nghĩa; bảng tạo bằng hàm thuần và kiểm tra không có từ ẩn ngoài ý muốn |

Yêu cầu chung: dùng `packages/shared` cho luật chơi (ghép cặp, chấm lượt đoán, sinh bảng, tính điểm) để web và mobile ra cùng kết quả; có âm thanh và pháo giấy của FEAT-015; chơi được bằng bàn phím trên web; có cờ bật/tắt tính năng.

## 3.1 Yêu cầu animation và giao diện (grace, 2026-12-22)
grace yêu cầu: **phải có animation và giao diện thật "trending"**. Bản mock hiện chỉ có hiệu ứng đổi màu, chưa đạt yêu cầu này; khi làm phải nâng lên mức dưới đây. Mock sẽ cần làm lại có chuyển động trước khi code (bước thiết kế, xem mục 8).
| Game | Chuyển động cần có (đề xuất) |
|---|---|
| V1 Lật thẻ | Thẻ lật 3D (xoay trục, có độ nảy), cặp ghép đúng "bật" và phát sáng, cặp sai rung nhẹ rồi úp lại, kết thúc có pháo giấy |
| V2 Ghép chữ | Chữ vào ô nảy nhẹ, từ sai thì cả hàng rung ngang rồi trả chữ về khay, từ đúng thì các ô nhảy theo sóng |
| V3 Tìm từ | Đường nối kéo theo ngón tay, từ tìm được sáng lên và nhấp nháy, ô rơi nhẹ vào vị trí khi vào màn |
| Chung | Chuyển màn mượt, đếm số tăng dần cho điểm/XP, combo và thanh tiến độ có đàn hồi, hiệu ứng ăn mừng và âm thanh của FEAT-015 |
Nguyên tắc: (1) chỉ animate `transform` và `opacity` để giữ 60fps trên máy yếu; (2) web dùng CSS và thư viện hợp với stack hiện tại, mobile dùng Reanimated, **chọn thư viện ở bước thiết kế**; (3) tôn trọng `prefers-reduced-motion` (tắt chuyển động mạnh, giữ phản hồi đúng/sai bằng màu và chữ); (4) animation không được che hay làm chậm việc trả lời; (5) kiểm tra chạy mượt trên Android tầm trung (R02).
"Trending" theo nghĩa: bố cục gọn, bo tròn lớn, màu bão hòa vừa phải có điểm nhấn, chữ lớn, nhiều khoảng trắng, cảm giác như game casual đang phổ biến (kiểu Wordle, Duolingo). **[Giả định]** vì đây là cảm nhận; grace xem mock mới và chốt phong cách ở bước thiết kế (Q-V6).

## 4. Dữ liệu đầu vào của game (phân tích hai câu hỏi của grace)

### 4.1 Có nên dùng tiến độ học của học viên làm đầu vào không?
Tiến độ đã có sẵn trong DB: `progress` (bài đang làm hoặc hoàn thành), `level_progress` (mức Dễ/Vừa/Khó đã đạt), `attempts` (lịch sử). Từ đó suy ra được "trình độ hiện tại" của người học (cấp CEFR cao nhất trong các bài đã mở) mà không cần bảng mới.
| Cách chọn từ | Ưu | Nhược |
|---|---|---|
| 1. Không dùng tiến độ: bốc ngẫu nhiên cả kho | Đơn giản nhất | Người mới gặp từ C1 sẽ nản; hợp với người trình độ thấp là **kém** |
| 2. Chỉ từ của các bài đã học (từ gắn với bài) | Đúng nghĩa "ôn cái đã học" | Người mới chỉ có vài từ nên game lặp ngay (V2 cần nhiều từ 5 chữ); bắt buộc soạn mapping từ-bài cho cả kho |
| 3. Theo **cấp độ** của người học (từ có cấp CEFR nhỏ hơn hoặc bằng trình độ hiện tại) | Đủ từ ngay; chỉ cần cột `level`, không cần mapping; người mới vẫn chơi được | Không biết người học đã gặp từ cụ thể nào |
| 4. Theo lịch sử từng từ (từ hay sai được ưu tiên, kiểu ôn ngắt quãng) | Hiệu quả học cao nhất | Thêm bảng `vocab_progress`, thuật toán, nhiều dữ liệu cá nhân; chưa cần ở bản đầu |

**Khuyến nghị: dùng tiến độ ở mức 3 ngay từ đầu, mức 4 để sau.**
- Trình độ hiện tại = cấp cao nhất của bài người học đã mở, mặc định **A1** nếu chưa mở bài nào. Kho cho ván game = từ published có cấp nhỏ hơn hoặc bằng trình độ đó. Gợi ý trộn **[Giả định]**: khoảng 70% từ ở cấp hiện tại, 30% từ cấp dưới (ôn lại).
- **Không khoá cứng:** người học có thể chọn "chủ đề" hoặc "cấp khác" ở màn chọn game, để người giỏi chơi từ khó hơn và người chưa mở bài vẫn chơi được. Mặc định mới theo tiến độ.
- Thiếu từ (kho cấp hiện tại ít hơn số cần): tự mở rộng lên một cấp, báo nhẹ nhàng trên màn hình.
- **Server chọn từ của ván**, không gửi cả kho xuống client (giữ được chống gian lận cho V2 và V3, mục 5.2).
- Nếu sau này muốn mức 4: thêm `vocab_progress(user_id, vocab_id, correct, wrong, last_seen)`, cập nhật khi nộp kết quả ván; chưa làm trong FEAT này. Đã tính trước khóa `vocab_id` ổn định để khỏi phải đổi.
- Riêng tư: chỉ dùng dữ liệu học đã lưu; không thêm dữ liệu cá nhân mới ở mức 3.

### 4.2 Có nên có bảng vocab lưu toàn bộ từ vựng làm nguồn không?
**Có, nên có một bảng từ vựng riêng là nguồn sự thật duy nhất.** Lý do: (1) bài học chỉ chứa từ ở dạng văn bản (`table`, `example`), tự rút từ đó ra sẽ sai nghĩa và không lọc được; (2) cả 3 game và các tính năng sau (IPA/âm thanh FEAT-018, ôn ngắt quãng, từ vựng IELTS FEAT-011) dùng chung một kho; (3) kiểm soát chất lượng ở một chỗ; (4) lọc nhanh theo cấp, chủ đề, độ dài từ bằng SQL (V2 cần đúng 5 chữ, V3 cần từ ngắn).

**Phác thảo bảng (chỉ để ADR bàn, chưa chốt):**
| Bảng | Cột chính | Ghi chú |
|---|---|---|
| `vocab_items` | `id` (uuid, ổn định), `word` (chữ thường), `pos` (loại từ), `meaning_vi`, `level` (A1 đến C2, liên kết `levels` của FEAT-017), `topic_key`, `example_en`, `example_vi?`, `word_length` (tính sẵn, chỉ chữ a-z), `status` (`draft`/`in_review`/`published`), `row_version`, thời gian | Một dòng là một cặp từ và nghĩa. Từ nhiều nghĩa là nhiều dòng; một ván không bao giờ có hai dòng cùng `word` |
| `vocab_topics` | `key`, `name`, `sort_order` | Chủ đề: gia đình, đồ ăn, du lịch... |
| `lesson_vocab` (tuỳ chọn) | `lesson_id`, `vocab_id` | Nối từ với bài để hiển thị "từ của bài này" hoặc ưu tiên từ của bài vừa học; **không bắt buộc cho game** |
| `vocab_progress` (để sau) | xem mục 4.1 mức 4 | |
Cờ và quy tắc cho từng game (kiểm tra khi lưu): V2 chỉ chọn từ có `word_length = 5` và chỉ gồm chữ cái; V3 chọn từ 3 đến 7 chữ cái; V1 chấp nhận cụm từ nhưng nghĩa phải đủ ngắn để vừa thẻ (**[Giả định]** tối đa khoảng 14 ký tự).

**Đường đi của dữ liệu:** giống bài học (ADR 0003): file gốc `content/vocab/*.json` làm dữ liệu gốc, tự nhập vào DB khi trống (như `content:seed`), soạn tiếp và duyệt ở `/admin` (thêm tab Từ vựng, quyền riêng như `lessons.*`), xuất ra JSON để sao lưu. Trạng thái duyệt giống bài học; **chỉ từ `published` vào game**.

**Số lượng tối thiểu để game không nhàm** **[Giả định]**: 200 đến 300 từ A1 đến A2 lúc đầu, trong đó **ít nhất khoảng 40 từ 5 chữ cái** (V2 lặp lại quá nhanh nếu ít hơn), ít nhất 12 từ mỗi cấp và mỗi chủ đề để chọn được ván 6 cặp. Mình soạn bản nháp từ các từ đã có trong 40 bài hiện tại; **grace rà nghĩa tiếng Việt** trước khi xuất bản.

**Danh sách từ hợp lệ cho V2 (Đoán từ):** bảng của mình chỉ vài trăm từ, nếu chỉ chấp nhận từ trong bảng thì người chơi đoán đúng nghĩa tiếng Anh nhưng bị báo "không hợp lệ" rất bực. Đề xuất bản đầu **không kiểm tra từ điển**: chấp nhận mọi chuỗi 5 chữ cái, chỉ chấm màu. Nếu sau này cần, thêm danh sách từ hợp lệ có giấy phép mở (cần kiểm tra giấy phép).

**Chi phí:** migration, vài điểm cuối API, tab admin, seed và test; ước tính **[Giả định]** 5 đến 8 việc nhỏ, gói trong G1. Không có chi phí hạ tầng mới.

**Rủi ro app mobile cũ:** từ vựng là dữ liệu và điểm cuối riêng, **không** đổi `lessonSchema`, nên mobile cũ không hỏng (khác với đề xuất thêm `section` mới ở FEAT-018).

**Phương án đã cân nhắc và loại:** (B) khai báo từ ngay trong từng bài ngữ pháp: từ rải rác, không lọc được theo cấp hay độ dài, dễ trùng; chỉ giữ ý tưởng đó dưới dạng bảng nối `lesson_vocab` tuỳ chọn.

### 4.3 Nguồn dữ liệu từ vựng: nên lấy từ đâu (đã tra ngày 2026-12-21)
Mình tra các nguồn công khai. **Chưa kiểm tra giấy phép bằng luật sư**; trước khi nhập số lượng lớn cần grace quyết định theo bảng dưới.
| Nguồn | Có gì | Giấy phép / vấn đề | Đánh giá |
|---|---|---|---|
| Oxford 3000/5000 (Oxford Learner's Dictionaries) | Từ gắn cấp CEFR A1 đến C1, rất hợp trình độ | Có bản quyền, không phải dữ liệu mở (người dùng trên Stack Exchange cũng nêu như vậy) | **Không chép** |
| English Profile wordlists | Từ theo CEFR | Có điều khoản riêng, không phải dữ liệu mở | Không chép; chỉ xem để đối chiếu cấp |
| Sách từ vựng mở của Books4Languages (A1 đến B2) | Giáo trình từ vựng theo cấp, giấy phép Creative Commons | Cần xem giấy phép từng sách (có loại hạn chế dùng thương mại hoặc phải chia sẻ tương tự) | Dùng được làm tham khảo chủ đề và từ gợi ý sau khi đọc kỹ giấy phép |
| Danh sách C1, C2 của Đại học Macedonia (PDF miễn phí) | Từ C1 và C2 | Chưa rõ giấy phép dùng lại | Chỉ tham khảo, để sau (C1/C2 chưa cần ở bản đầu) |
| Từ điển Anh-Việt mở (kho `skypediacode/english-vietnamese-dictionary`, dựa trên MinhQND và Wiktionary) | Khoảng 106 nghìn mục từ, 177 nghìn nghĩa tiếng Việt, IPA, câu ví dụ, dạng SQLite | **CC BY-SA 4.0**: phải ghi công và **chia sẻ bản phái sinh theo cùng giấy phép**; dữ liệu gộp từ nhiều nguồn tự động nên nghĩa có thể không hợp người học | **Dùng để tra cứu và đối chiếu, không nhập nguyên khối**; nếu chép nghĩa vào bảng của app thì bảng đó có nguy cơ phải công khai theo CC BY-SA, cần grace quyết |
| Tự soạn (mình soạn nháp, grace rà) | Đúng cấp, đúng nghĩa dùng trong bài, ngắn gọn cho thẻ game | Không vướng giấy phép của người khác | **Nguồn chính được đề xuất** |

**Hướng giải quyết đề xuất.**
1. Từ chọn bằng **danh sách do mình soạn** từ chính các bài hiện có (cấp theo bài) và tần suất thông dụng, không chép danh sách có bản quyền.
2. **Nghĩa tiếng Việt do mình viết ngắn gọn** (1 đến 3 từ, hợp thẻ game), dùng từ điển mở và các bài học để đối chiếu; grace rà từng nghĩa.
3. Nếu sau này muốn nạp số lượng lớn từ một nguồn CC BY-SA, **phải có ADR riêng** nói rõ nghĩa vụ ghi công và chia sẻ lại, và tách thành bảng riêng để không lẫn với nội dung do app soạn.
4. Ghi nguồn (`source`) và người rà (`reviewed_by`) cho từng dòng để truy vết sau này.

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
| Thiếu từ nên game lặp nhanh | Vừa | Bắt đầu 200 đến 300 từ, mở rộng theo chủ đề; V1 và V3 chọn ngẫu nhiên từ kho |
| Game thành cày XP | Vừa | Trần 20 XP/ngày từ game |
| Mobile cũ hỏng vì loại nội dung mới | Vừa | Đường API riêng, hỗ trợ mobile trước khi bật cờ |
| Mobile chưa kiểm thiết bị (R02) | Vừa | Làm web trước |
| Phình phạm vi (chat, bạn bè, xếp hạng) | Cao | Giữ ranh giới: chỉ V1 đến V3 |

## 8. Giai đoạn đề xuất
| Giai đoạn | Nội dung | Điều kiện bắt đầu | Kết quả đo được |
|---|---|---|---|
| **G0** | Thiết kế: mock có chuyển động cho 3 game, chốt phong cách và thư viện animation (Q-V6) | grace duyệt hướng | grace xem mock và đồng ý |
| **G1** | ADR nội dung từ vựng + loại `vocabulary` + CMS + 200 đến 300 từ mẫu (đã rà nghĩa) | grace duyệt ADR (Q-V1) | Từ vựng soạn, duyệt, xuất bản được ở `/admin`; app mobile cũ không hỏng |
| **G2** | V1 lật thẻ (web), điểm cuối nhận kết quả, XP game có trần | G1 xong; XP lặp lại (FEAT-015 Q9) | Một ván lưu được, XP đúng, không cày được |
| **G3** | V2 đoán từ và V3 tìm từ (web) | G2 xong | Mỗi game chơi hết một ván, kết quả đúng |
| **G4** | Mobile cho cả ba game | Mobile đã kiểm thiết bị (R02) | Cùng kết quả web và mobile (hàm thuần dùng chung) |

## 9. Điều cần grace quyết (có đề xuất)
- **Q-V1. Bảng từ vựng riêng.** Đề xuất: **có**, một bảng `vocab_items` là nguồn duy nhất (mục 4.2). Có cho mình viết ADR không?
- **Q-V6. Phong cách và animation.** Đề xuất: làm lại mock có chuyển động (lật thẻ 3D, ô chữ lật theo sóng, pháo giấy) trước khi code, rồi grace chọn phong cách. Đồng ý không?
- **Q-V5. Tiến độ làm đầu vào.** Đề xuất: theo **cấp độ** của người học (mức 3, mục 4.1), có chọn tay cấp khác; ôn theo từng từ (mức 4) để sau. Đồng ý không?
- **Q-V2. Thứ tự game.** Đề xuất V1 (lật thẻ) trước vì ít dữ liệu nhất, rồi V2, V3.
- **Q-V3. XP và streak từ game.** Đề xuất trần 20 XP/ngày từ game; ván hoàn chỉnh tính streak. Phụ thuộc Q9 và Q11 của FEAT-015.
- **Q-V4. Danh sách từ.** grace có danh sách từ riêng muốn dùng không, hay mình soạn từ các bài hiện có?

## 10. Tiêu chí chấp nhận (khi làm)
- AC-V1. Từ vựng soạn, duyệt, xuất bản ở `/admin` như bài học; bản nháp không hiện cho học viên.
- AC-V2. V1: ghép đúng hai thẻ thì giữ mở, sai thì úp lại; hết cặp thì kết thúc và hiện số lượt.
- AC-V3. V2 Ghép chữ: lộ ít nhất 1 chữ và không lộ hết; ô trống điền đúng chữ thì báo đúng, sai thì trả chữ về khay và cho thử lại; server kiểm đáp án, client không nhận từ gốc.
- AC-V4. V3: nhận diện đúng từ ẩn chọn theo cả hai chiều (xuôi, ngược); bảng không chứa từ ẩn ngoài ý muốn; chữ cuối không cùng hàng, cột, đường chéo thì báo rõ.
- AC-V5. XP do server tính, không vượt trần ngày (giờ Việt Nam), gửi lại cùng `clientAttemptId` không cộng trùng.
- AC-V6. Ván bỏ giữa chừng không tính XP và streak.
- AC-V7. Chơi được bằng bàn phím trên web, có thông báo cho trình đọc màn hình, có tắt âm.
- AC-V8. Cờ bật/tắt: tắt thì không còn lối vào và API từ chối kết quả game.
- AC-V10. Mỗi game có chuyển động theo mục 3.1; chạy mượt (không rớt khung rõ rệt) trên Android tầm trung; bật `prefers-reduced-motion` thì không còn chuyển động mạnh nhưng vẫn thấy rõ đúng/sai.
- AC-V9. App mobile cũ vẫn chạy khi có từ vựng trong database.

## 11. Phần thưởng và chơi tiếp (grace duyệt 2026-12-22)

- Hoàn thành một ván được XP nhỏ: Lật thẻ theo số lượt (1 đến 6 XP), Ghép chữ và Tìm từ 1 XP mỗi từ. **[Giả định]**, chỉnh ở `/admin/xp` sau này.
- **Ghép chữ: 10 từ một ván** (góp ý người dùng 2026-12-22, trước đó 3 từ; khoảng 4 đến 5 phút **[Giả định]**). Kẹt một từ thì "Bỏ qua": từ đó không có XP, các từ giải đúng vẫn được 1 XP mỗi từ (server chấm lại). Đáp án các từ chưa giải chỉ hiện ở màn kết quả, sau khi ván đã đóng. Tải lại trang thì chơi tiếp ván đang dở trong cùng tab (tối đa 50 phút).
- **Trần 20 XP mỗi ngày từ game** theo ngày địa phương của người chơi; hết trần vẫn chơi tiếp được, chỉ không thêm XP. Ván bỏ dở (chưa đi hết các từ) hoặc quá nhanh (dưới 1 giây mỗi từ giải được) không có XP.
- "Ván mới" luôn chia từ **khác**: server nhớ 30 từ gần nhất của mỗi người và tránh chúng; hết từ mới thì lấy từ lâu chưa gặp nhất. Chơi lại đúng bộ từ cũ chỉ dành cho thử thách qua liên kết sau này.
- Bảng `game_rounds` ghi từng ván (người chơi, game, từ đã chia, kết quả, XP); `game_word_seen` ghi từ đã gặp.
- Đã làm: bảng từ vựng và 210 từ (#101), logic chung (#103), API ván chơi (#105), giao diện web 3 game (#108).
- Chưa làm: cộng XP game vào tổng XP và mục tiêu ngày, quản lý từ vựng ở /admin, mobile.
