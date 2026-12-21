# FEAT-019: Nghiên cứu thêm trò chơi (1 người, nhiều người, chơi với máy)

Trạng thái: **grace chọn làm cả 5 game đã mock (2026-12-21)**; còn chờ chốt thứ tự và một số điểm ở mục 10. Chỉ nghiên cứu và khuyến nghị, chưa sửa code sản phẩm. Yêu cầu của grace (2026-12-21): "nghiên cứu xem có nên thêm 1 số game vào dự án không (1 số game 1 người, nhiều người, chơi với máy...)".
Liên quan: [FEAT-014](../FEAT-014-practice-difficulty/spec.md) (mức Dễ/Vừa/Khó, XP), [FEAT-015](../FEAT-015-duolingo-parity/spec.md) (XP lặp lại, mục tiêu ngày, streak, âm thanh).

## 1. Kết luận ngắn
1. **Nên thêm** (grace đã chọn làm cả 5 game đã mock). Game phục vụ đúng mục tiêu của app (luyện nhiều, nhớ lâu, quay lại mỗi ngày) khi dùng lại câu hỏi ngữ pháp đã có hoặc từ vựng có kiểm soát. Không làm game chỉ để cho vui.
2. **Thứ tự đề xuất:** G1 "Thử thách 60 giây" -> G2 nội dung từ vựng (cần ADR) -> G3 ba game từ vựng (lật thẻ, đoán từ, tìm từ) -> G4 đấu với Bot Mầm -> G5 mobile -> G6 thách đấu bạn qua link (bất đồng bộ). Đối kháng thời gian thực: **chưa làm** (mục 6).
3. **Đừng làm ngay:** đối kháng thời gian thực và xếp hạng/league công khai. Game từ vựng **làm được nhưng phải có dữ liệu từ vựng có cấu trúc trước** (mục 4.4, Q-G7).
4. Việc nhỏ nhất đáng làm ngay: **G1** (không cần bảng DB mới). Việc lớn nhất cần quyết trước: **ADR nội dung từ vựng**. Mọi ước tính là **[Giả định]** của người soạn, chưa đo.

## 2. Hiện trạng (đã đọc repo)
- Bài học là **ngữ pháp** (40 bài A1 đến C2 trong `content/lessons`). Loại câu: `choice`, `fill`, `order`, `tap`, `fix` (chấm tự động), `translate`, `open` (`docs/content-schema.md`). **Không có kho từ vựng có cấu trúc** (chỉ có `table` là văn bản hiển thị). Vì vậy game ghép cặp từ hay xáo chữ cần loại nội dung mới.
- Web đã có đếm ngược theo câu (`use-countdown.ts`), hết giờ tính là sai; có pháo giấy, mascot Mầm, âm thanh (FEAT-015). Mobile có bộ giao diện kiểu game (`components/game`, `practice/game-bars.tsx`).
- XP hiện **chỉ cộng một lần cho mỗi (bài, mức)**, tối đa 840 XP (`diem-xp-streak.md` mục 2). XP lặp lại, mục tiêu ngày, streak freeze đã được grace duyệt nhưng **chưa làm xong** (mục "Chưa làm" của FEAT-015).
- Server chấm lại "đạt" khi nhận `POST /me/attempts` (R07 trong sổ rủi ro). Chưa có WebSocket, chưa có hồ sơ công khai, chưa có kết bạn.
- API chạy NestJS 10 trên **Render gói miễn phí tự ngủ sau 15 phút**, lần gọi đầu mất khoảng 1 phút (`docs/deploy.md`, R03). Đây là ràng buộc lớn nhất với mọi thứ thời gian thực.
- Người dùng hiện còn ít (giai đoạn xây nền), nên mọi tính năng cần đông người cùng lúc (ghép trận, bảng xếp hạng) sẽ trống.

## 3. Có nên thêm game không
| Tiêu chí | Đánh giá |
|---|---|
| Hợp mục tiêu học | **Có, nếu game dùng lại câu hỏi bài học.** Nhắc lại ngắt quãng và nói nhanh giúp nhớ; người Việt trình độ thấp cần động lực quay lại hơn là thêm tính năng |
| Hợp tinh thần Duolingo (FEAT-015) | Duolingo có "Luyện nhanh", "thử thách", league; game 1 người ngắn là phần dễ bắt chước nhất, rủi ro thấp nhất |
| Phạm vi MVP | MVP chưa kết thúc (mobile chưa kiểm thiết bị, nội dung B2 đến C2 mỏng, R02/R08). Game là **giai đoạn sau MVP**, không chen vào việc đang chạy |
| Công sức | A nhỏ, B vừa, C vừa đến lớn, D lớn (hạ tầng mới) |
| Rủi ro | Game dễ biến thành trò cày XP nếu thưởng sai; nhiều người kéo theo riêng tư, kiểm duyệt, chi phí (mục 6) |
| **Khuyến nghị** | **Có, theo giai đoạn. Làm A sau khi grace chốt XP lặp lại (Q9 của FEAT-015), vì game cần XP chảy đều** |

## 4. Game ứng viên theo chế độ

### 4.1 Một người
| Mã | Game | Cách chơi | Dùng lại gì | Mới cần | Ưu tiên |
|---|---|---|---|---|---|
| A1 | **Thử thách 60 giây** | 60 giây, câu ngắn chọn đáp án (`choice`, `tap`, `fill` ngắn) lấy từ các bài người học đã mở; đúng liền nhau tăng combo, sai không trừ mạng (không có tim, quyết định Q5) | Câu hỏi sẵn, đếm ngược, âm thanh, pháo giấy | Màn chơi, hàm chọn câu, nhận kết quả | **Làm đầu tiên** |
| A2 | **Ghép câu nhanh** | Xếp từ thành câu đúng trong thời gian ngắn (`order`) | Câu `order` sẵn | Màn chơi | Sau A1 |
| A3 | **Săn lỗi sai** | Chạm vào từ sai trong câu (`fix`), vòng nhanh | Câu `fix` sẵn | Màn chơi | Sau A1 |
| A4 | Game từ vựng (lật thẻ, đoán từ, tìm từ) | Xem mục 4.4 | Không có | **Kho từ vựng có cấu trúc** (loại nội dung mới) | **Đã chọn**, làm sau khi có dữ liệu từ vựng (G2) |

### 4.4 Game từ vựng đã mock (grace chọn 2026-12-21)
Bản mock tương tác: https://claude.ai/artifact/DU9ay4y8EqBPf5MoCj1bCY (5 màn: Thử thách 60 giây, Đấu với Bot Mầm, Lật thẻ ghép cặp, Đoán từ, Tìm từ trong bảng chữ). Từ trong mock chỉ là mẫu, chưa phải dữ liệu thật.
| Mã | Game | Cách chơi | Dữ liệu cần |
|---|---|---|---|
| V1 | **Lật thẻ ghép cặp** | 12 thẻ (6 từ Anh + 6 nghĩa Việt), lật hai thẻ để ghép, đếm lượt | Cặp `từ - nghĩa` |
| V2 | **Đoán từ (kiểu Wordle)** | Đoán từ 5 chữ trong 6 lượt, gợi ý bằng nghĩa tiếng Việt, bàn phím đổi màu | Từ 5 chữ cái kèm nghĩa, và **danh sách từ hợp lệ** để kiểm tra lượt đoán (mock chưa kiểm tra) |
| V3 | **Tìm từ trong bảng chữ** | Bảng 7x7, chạm chữ đầu và chữ cuối của từ ẩn (ngang, dọc, chéo; xuôi hoặc ngược) | 4 đến 6 từ ngắn kèm nghĩa; bảng tạo bằng hàm thuần, kiểm tra không có từ ẩn ngoài ý muốn |

**Dữ liệu từ vựng (điều kiện chung của V1 đến V3).** Cần loại nội dung mới `vocabulary` (ví dụ `{ word, meaningVi, partOfSpeech, level, example, topic }`), nằm cùng hệ CMS và quy trình duyệt của bài học (ADR 0003). Tránh hai nguồn sự thật: mỗi bài ngữ pháp có thể khai báo danh sách từ của bài, hoặc từ vựng đứng riêng theo chủ đề và cấp CEFR. **Đây là quyết định kiến trúc lớn, cần ADR (skill `write-adr`) và grace duyệt trước khi làm**, vì đổi `lessonSchema` hoặc thêm bảng, và app mobile cũ gặp loại nội dung lạ (rủi ro đã gặp ở đề xuất IPA, FEAT-018).
Điểm lưu ý nội dung: nghĩa tiếng Việt phải đúng và có người rà (R01); chọn từ tần suất cao, hợp trình độ thấp; từ 5 chữ cho V2 cần tối thiểu vài chục từ để không lặp nhanh. Số lượng ban đầu **[Giả định]**: 150 đến 200 từ A1 đến A2.
**Cách tính XP.** Dùng chung trần XP game theo ngày (mục 5.2). V1 và V3 cho XP theo số cặp/từ tìm được, V2 theo thắng/thua; mỗi ván tối đa vài XP **[Giả định]**.

### 4.2 Chơi với máy
- "Máy" là **đối thủ giả lập có nhãn rõ là máy** (ví dụ "Bot Mầm"), không giả làm người thật. Phù hợp quyết định trước đó của app: không dùng người dùng giả để lấp chỗ vì đánh lừa người học (`diem-xp-streak.md`, Q14).
- Cách làm rẻ: máy là **hàm thuần trong `packages/shared`**: với mỗi câu, máy "trả lời đúng" với xác suất theo mức (Dễ 60%, Vừa 75%, Khó 90%, **[Giả định]**) và "mất" một khoảng thời gian ngẫu nhiên có hạt giống. Chạy hoàn toàn ở máy người chơi, **không cần server, không cần mạng**, test được bằng hạt giống cố định.
- Game: **Đấu với Bot Mầm** (cùng bộ câu như A1, ai điểm cao hơn thắng, hoà thì so thời gian). Chọn mức Dễ/Vừa/Khó là chọn độ mạnh của máy, khớp với bộ chọn mức hiện có.
- Lợi ích thêm: máy giải quyết bài toán "không có ai để đấu" khi người dùng còn ít, và là phương án dự phòng cho ghép trận sau này.

### 4.3 Nhiều người
| Mã | Kiểu | Cách chơi | Cần | Đánh giá |
|---|---|---|---|---|
| C | **Bất đồng bộ (thách đấu bạn)** | Người A chơi một bộ 10 câu, tạo link thách đấu; người B mở link, chơi cùng bộ câu, hai kết quả được so sánh | Bảng `challenges` (bộ câu cố định theo mã, điểm A, điểm B, hạn 7 ngày), 2 đến 3 điểm cuối API (REST), chia sẻ link; **không cần WebSocket**, chịu được API ngủ | **Khả thi, làm sau B** |
| D | **Thời gian thực (1 đối 1)** | Ghép trận, hai người trả lời cùng lúc, điểm hiện trực tiếp | WebSocket (`@nestjs/websockets`, socket.io), hàng chờ ghép trận, trạng thái phòng, xử lý rớt mạng, giữ **một** instance hoặc thêm Redis để mở rộng, máy chủ không ngủ | **Chưa làm** (mục 6) |
| E | Bảng xếp hạng / league | Xếp hạng theo tuần | Hồ sơ công khai, tên hiển thị, điều khoản riêng tư | **Chưa làm** (đã hoãn ở FEAT-015 Q14) |

## 5. Hướng thiết kế (nếu grace đồng ý)

### 5.1 Nguyên tắc
1. **Game là một "chế độ luyện" của bài đã có, không phải một app thứ hai.** Mọi câu hỏi lấy từ `lessons` đã xuất bản; đáp án và giải thích nằm một chỗ (nội dung), nên sửa bài là sửa luôn game.
2. **Chấm điểm do server quyết định, client chỉ hiển thị.** Dùng lại `POST /me/attempts` (thêm `mode: "game"`, **cần hợp đồng API mới**, tech-lead soạn ở bước sau; xem 5.4). Đúng với NFR-06 (giới hạn 64 KB) và R07.
3. **Game không thay thế bài học.** Bài chưa học thì game chỉ lấy câu từ bài đã mở/đã làm; game không mở khoá bài.
4. Tắt được: có cờ bật/tắt (như cổng đăng nhập ở FEAT-015) để đưa lên từng bước, và có tắt âm.

### 5.2 Nối với XP và streak
Vấn đề: XP hiện chỉ cộng một lần, nên game chơi lại sẽ **0 XP** nếu không đổi luật.
- **Đề xuất:** game dùng chung cơ chế **XP lặp lại** của FEAT-015 (Q9): mỗi ván hoàn chỉnh cho XP nhỏ theo số câu đúng (ví dụ 1 XP mỗi 2 câu đúng, **[Giả định]**), **trần XP từ game 20 mỗi ngày** để không cày vô hạn và không lấn át bài học. Giá trị đặt trong `/admin/xp` cùng chỗ cấu hình hiện có.
- **Streak:** một ván hoàn chỉnh (hết 60 giây hoặc hết bộ câu) có tính vào ngày hoạt động, **nhưng chỉ khi đúng từ 5 câu trở lên** (tránh bấm bừa để giữ streak). Cần grace chốt cùng Q11 (điều kiện streak).
- **Mục tiêu ngày** tính XP từ game, nhưng trần 20 XP/ngày giữ cho bài học vẫn là đường chính.
- Thắng máy hay thắng bạn **không cộng XP thêm**; thắng chỉ cho ăn mừng và âm thanh. Tránh khuyến khích thua cố ý hay cày bot.

### 5.3 Chống gian lận
| Rủi ro | Cách giảm |
|---|---|
| Sửa điểm ở client | Server chấm lại từ `answers` (đã làm cho bài thường). Điểm game không nhận từ client |
| Gửi nhiều ván cùng lúc để cày XP | `clientAttemptId` idempotent (đã có), trần XP game theo ngày, giới hạn tần suất của `@nestjs/throttler` |
| Nhanh quá mức không thể | Server so thời gian gửi với số câu: ván 60 giây không thể có 80 câu đúng; từ chối giá trị vô lý |
| Đối thủ máy bị đánh tráo | Máy chạy trên client nhưng **không ảnh hưởng XP** (mục 5.2), nên sửa máy chỉ gian lận với chính mình |
| Thách đấu bạn (C): đoán đáp án trước | Bộ câu tạo ở server theo mã thách đấu; đáp án không gửi xuống client trước khi nộp (cần xem lại, vì client hiện nhận đáp án để chấm tức thì) |

### 5.4 Tác động lên hợp đồng (chỉ nêu, chưa soạn)
- **A và B:** thêm giá trị `game` vào `mode` của attempt; trần XP game theo ngày; có thể thêm `GET /me/game/pool?lessonIds=` trả bộ câu. **Không cần migration** nếu `mode` là chuỗi; cần xác nhận kiểu cột (`attempts.mode`, hiện `null` hoặc `retry`).
- **C:** bảng mới `challenges` (migration), 3 điểm cuối. Quy tắc riêng tư: chỉ lưu tên hiển thị người chơi đồng ý chia sẻ.
- **D:** hạ tầng mới (mục 6).

## 6. Công nghệ và chi phí: vì sao chưa làm thời gian thực
| Hạng mục | Nội dung | Mức |
|---|---|---|
| WebSocket | NestJS có `@nestjs/websockets` + socket.io; thêm cổng vào cùng API | Nhỏ về code |
| **Hạ tầng** | Render miễn phí **ngủ sau 15 phút** và không dành cho production (`deploy.md`). Thời gian thực cần máy luôn chạy: Fly.io (vài USD/tháng, nhưng cũng tự tắt khi không có truy cập, phải đặt `min_machines_running = 1`), **[cần kiểm tra giá hiện hành]** | Chi phí tháng mới |
| Mở rộng | Nhiều instance cần Redis adapter hoặc ghép trận dính một instance | Phức tạp, chi phí thêm |
| Ghép trận | Khi ít người, hàng chờ hay trống, phải rơi về đấu với máy (nên B là điều kiện trước) | Cần B |
| Rớt mạng, mạng yếu | Mobile 4G ở Việt Nam hay đứt; cần quy tắc nối lại, bỏ cuộc, xử thua | Phức tạp |
| Kiểm duyệt | Đối kháng ẩn danh không cần chat thì gần như không có; **không** làm chat, tên hiển thị tự do, hay avatar tải lên ở bản đầu | Giữ phạm vi nhỏ |
| Riêng tư | Hiện chỉ lưu email và tên từ Google (NFR-08), `/privacy` còn bản nháp (R10). Hiện tên người khác hay bảng xếp hạng cần điều khoản và cho phép tắt | Cần làm trước E |
| Kiểm thử | e2e hai người chơi cùng lúc, chưa có e2e trình duyệt trong CI (R17) | Nợ kiểm thử |

**Kết luận:** đối kháng thời gian thực tốn nhất, rủi ro nhất, và giá trị học thấp hơn so với nhiều lần luyện nhanh. Nên chờ khi (1) có API chạy trả phí ổn định, (2) có đủ người dùng cùng lúc để ghép trận, (3) hoàn tất cơ chế riêng tư. Bất đồng bộ (C) cho phần lớn cảm giác "đấu với bạn" mà không cần những thứ đó.

## 7. Rủi ro và cách giảm
| Rủi ro | Mức | Giảm |
|---|---|---|
| Game trở thành cày XP, lấn át bài học | Vừa | Trần XP game 20/ngày, game chỉ lấy câu từ bài đã mở, thắng máy không thêm XP |
| Áp lực thời gian làm người trình độ thấp nản (đã nêu ở Q5 khi bỏ tim) | Vừa | Không trừ mạng; có chế độ "không đếm giờ" cho Dễ; cấp Dễ có giờ dài |
| Câu hỏi lấy rời khỏi bài thiếu ngữ cảnh | Thấp | Chỉ chọn câu ngắn, tự đủ nghĩa (`choice`, `tap`, `fix` ngắn); cờ tự chọn cho câu dùng được trong game ở nội dung (xem Q-G4) |
| Mobile chưa kiểm thiết bị (R02) | Vừa | Làm web trước (đã có đếm ngược), mobile sau khi T009-12 xong |
| Phình phạm vi (chat, bạn bè, xếp hạng) | Cao | Giữ ranh giới: chỉ A, B, C trong FEAT này; D, E là FEAT khác |
| Bản quyền, âm thanh | Thấp | Dùng lại 9 âm đã tạo; không thêm nội dung bên ngoài |

## 8. Giai đoạn đề xuất
Grace chọn làm cả 5 game đã mock. Thứ tự đề xuất đi theo mức phụ thuộc dữ liệu:
| Giai đoạn | Nội dung | Điều kiện bắt đầu | Kết quả đo được |
|---|---|---|---|
| **G1** | A1 "Thử thách 60 giây" (web), XP game có trần, hợp đồng API, âm và pháo giấy | Chốt Q-G2, Q-G3 và XP lặp lại (FEAT-015 Q9) | Một ván hoàn chỉnh lưu được, XP đúng, không cày được |
| **G2** | **Nội dung từ vựng**: ADR + loại nội dung `vocabulary` + CMS + 150 đến 200 từ mẫu | grace duyệt ADR (Q-G7) | Từ vựng soạn, duyệt, xuất bản được ở `/admin`, app mới đọc được, app cũ không hỏng |
| **G3** | V1 lật thẻ, V2 đoán từ, V3 tìm từ (web) | G1 và G2 xong | Mỗi game chơi hết một ván, XP đúng trần |
| **G4** | B "Đấu với Bot Mầm" (dùng được cả bộ câu ngữ pháp lẫn từ vựng) | G1 xong | Bot cùng hạt giống ra cùng kết quả trên web và mobile |
| **G5** | Mobile cho mọi game đã làm | Mobile đã kiểm thiết bị (R02) | Cùng kết quả web và mobile (hàm thuần dùng chung) |
| **G6** | C thách đấu bạn qua link (riêng tư, tên hiển thị, `challenges`) | G4 xong, có người dùng thật phản hồi | Hai người chơi cùng bộ câu ở hai thời điểm và so được kết quả |
| **Chưa lên kế hoạch** | D thời gian thực, E bảng xếp hạng | API trả phí, đủ người dùng, điều khoản riêng tư | |

## 9. Việc ước tính cho G1 (nháp, tech-lead chia lại khi grace chốt)
1. Hợp đồng API: `mode: "game"`, trần XP game theo ngày, giới hạn thời gian hợp lệ (backend/tech-lead).
2. Hàm thuần chọn bộ câu và tính điểm/combo trong `packages/shared` + test (shared).
3. Backend: chấm lại, trần XP, từ chối giá trị vô lý, test e2e.
4. Web: màn "Thử thách 60 giây" (vào từ Lộ trình hoặc Của tôi), kết quả, âm, pháo giấy.
5. Cấu hình ở `/admin/xp`: trần XP game theo ngày.
6. Cập nhật tài liệu `docs/requirements` (UC, SRS, mô hình dữ liệu, test plan).

## 10. Điều cần grace quyết (có đề xuất)
- **Q-G1. Có làm game không?** **Đã chốt (2026-12-21): có, làm cả 5 game đã mock** (Thử thách 60 giây, Đấu với Bot Mầm, Lật thẻ, Đoán từ, Tìm từ). Phương án khác: không làm, dồn sức vào nội dung IELTS (FEAT-011) và mobile.
- **Q-G2. Thứ tự.** Đề xuất: game 1 người (A) trước, rồi chơi với máy (B), rồi thách đấu bạn (C). Nếu grace muốn "nhiều người" sớm hơn, C là cách duy nhất khả thi trên hạ tầng hiện nay.
- **Q-G3. XP từ game.** Đề xuất: dùng XP lặp lại của FEAT-015, trần 20 XP/ngày từ game, thắng máy/bạn không cộng thêm. Phụ thuộc Q9.
- **Q-G4. Nguồn câu hỏi.** Đề xuất: lấy câu từ bài đã mở, dùng loại `choice`, `tap`, `fix`, `order`; cho phép admin đánh dấu câu "dùng trong game" khi cần. Game từ vựng (V1 đến V3) dùng loại nội dung từ vựng mới (Q-G7).
- **Q-G5. Streak.** Một ván game (đúng từ 5 câu) có tính vào streak không? Đề xuất: có, cùng quyết định với Q11.
- **Q-G6. Thời gian thực.** Đề xuất: không làm trong năm nay; xét lại khi có API trả phí và đủ người dùng.

- **Q-G7. Nội dung từ vựng.** Đề xuất: viết ADR cho loại nội dung `vocabulary` (từ đứng riêng theo chủ đề và cấp, bài ngữ pháp tham chiếu), 150 đến 200 từ đầu do `content` soạn, grace rà nghĩa. Đây là điều kiện để làm V1 đến V3.

## 11. Tiêu chí chấp nhận cho G1 (khi làm)
- AC-G1. Một ván 60 giây kết thúc đúng giờ, kể cả khi tab bị ẩn; kết quả không đổi khi tải lại trang.
- AC-G2. Điểm và XP do server tính; gửi điểm hoặc `answers` bị sửa thì XP vẫn đúng theo `answers`.
- AC-G3. Không vượt trần XP game theo ngày (giờ Việt Nam), kể cả gửi từ hai thiết bị cùng lúc; gửi lại cùng `clientAttemptId` không cộng trùng.
- AC-G4. Chỉ hiện câu từ bài đã mở; không lộ đáp án trước khi trả lời xong.
- AC-G5. Ván bỏ giữa chừng hoặc dưới 5 câu đúng không tính streak.
- AC-G6. Chơi được bằng bàn phím, hết giờ có thông báo cho trình đọc màn hình (như `announcementFor`), có tắt âm.
- AC-G7. Cờ bật/tắt tính năng: tắt thì không còn lối vào và API từ chối `mode: "game"`.
