# FEAT-018: Phát âm và bảng IPA

Trạng thái: đề xuất đã merge; grace đã chốt Q1 (giọng Mỹ), Q2 (TTS tạo sẵn) và Q3 (menu nhỏ trên trang chủ, không làm tab riêng) ngày 2026-12-22. Chưa bắt đầu thực thi. Chưa sửa code. Áp dụng cho **web và mobile**. Liên quan: [FEAT-015](../FEAT-015-duolingo-parity/spec.md) (âm thanh, mục "Tự phát âm từ"), [FEAT-017](../FEAT-017-admin-phan-trang-bang-cap-lo-trinh/spec.md) (bảng lộ trình), [FEAT-013](../FEAT-013-cms-bai-hoc/spec.md) (CMS), ADR 0001 và 0003.

## 1. Vì sao
Người Việt trình độ thấp thường đọc tiếng Anh theo mặt chữ, bỏ âm cuối (`asked`, `books`), nhầm các cặp như /ɪ/ và /iː/, và thiếu các âm tiếng Việt không có (/θ/, /ð/, /ʃ/, /ʒ/, /tʃ/, /dʒ/). Từ điển nào cũng ghi IPA nên không đọc được IPA là không tự học tiếp được. IELTS Speaking chấm phát âm (Pronunciation) là một trong bốn tiêu chí. App hiện chỉ có vài mục "Phát âm" nằm lẻ trong bài ngữ pháp (vd `a2-19`, `a1-06`) và chưa có nút nghe nào, dù ADR 0001 và FEAT-009 AC15 đã dự kiến nút loa.

## 2. Hiện trạng (kiểm chứng trong repo, ngày 2026-12-21)
- Bài học là JSON theo `packages/shared/src/lesson.ts`: `sections` gồm đúng 4 loại (`text`, `table`, `example`, `tip`); `exercises` có 7 loại (`choice`, `fill`, `fix`, `order`, `tap`, `translate`, `open`). Bài nằm trong DB (ADR 0003), JSON ở `content/lessons` là dữ liệu gốc.
- Chưa có trường âm thanh trong bài. `apps/web/lib/sound.ts` chỉ phát 9 hiệu ứng mp3 trong `apps/web/public/sounds`, do `scripts/generate-sounds.py` sinh ra, chưa ai nghe thử.
- Không có `speechSynthesis` hay `expo-speech` trong `apps/`. Cài đặt có công tắc âm thanh và âm lượng (`settings.ts`), dùng lại được.
- `lessonSchema.sections` là `discriminatedUnion`: thêm loại khối mới mà bản mobile cũ chưa biết sẽ làm bài không đọc được (xem rủi ro R1; web có `lesson-compat.ts`).
- Lộ trình chỉ có `grammar`, `cefr`, `ielts` (FEAT-017 chuyển thành bảng, đang ở trạng thái đề xuất).

## 3. Phạm vi đề xuất
### Trong phạm vi (giai đoạn 1 và 2)
1. **Bảng IPA tiếng Anh giọng Mỹ** (khoảng 39 đến 41 âm theo quy ước từ điển Mỹ: nguyên âm đơn, nguyên âm đôi, nguyên âm có /r/ như /ɝ ɚ/, và 24 phụ âm; danh sách cuối cùng chốt ở T018-1; số 44 ở các mục dưới là của bảng giọng Anh, đọc là "toàn bộ âm của bảng"). Chạm một ô để nghe một từ ví dụ chứa âm đó và xem từ ví dụ có phiên âm. Mỗi âm có chú thích tiếng Việt (giống âm nào trong tiếng Việt, khác chỗ nào, mẹo đặt lưỡi, môi).
2. **Phiên âm trong bài học**: từ khóa trong bài ngữ pháp và IELTS hiện kèm `/phiên âm/` và nút loa.
3. **Bài phát âm riêng** (khoảng 10 đến 14 bài, A1 đến B1): nhóm âm khó với người Việt, âm cuối (-s, -ed, phụ âm cuối), trọng âm từ, cặp âm tối thiểu (minimal pairs).
4. **Bài tập nghe**: nghe một từ chọn đúng từ (cặp tối thiểu), nghe chọn phiên âm đúng, đọc phiên âm chọn từ. Dùng lại loại `choice` và `tap` có sẵn, thêm trường âm thanh tùy chọn.
5. Nút loa nghe câu ví dụ (đã có trong kế hoạch FEAT-009 AC15).

### Ngoài phạm vi (ghi lại để khỏi bàn lại)
- Ghi âm người học và chấm phát âm bằng AI (cần speech-to-text, chi phí, riêng tư): đề xuất làm thành FEAT riêng sau khi giai đoạn 2 chạy ổn.
- Nhiều giọng (Anh, Mỹ, Úc) chọn được; giai đoạn 1 chỉ một giọng Mỹ.
- Nối âm, ngữ điệu câu dài (để giai đoạn 3 nếu có nhu cầu).

## 4. Nội dung
- **Giọng chuẩn: tiếng Anh Mỹ (grace chốt 2026-12-22)**. Bảng ký hiệu theo quy ước từ điển Mỹ (vd /ɑː/ thay /ɒ/, /ɝ ɚ/, có /r/ cuối từ). Chỗ khác với giọng Anh ghi thành chú thích "Giọng Anh" khi cần, vì bài nghe IELTS chủ yếu giọng Anh và Úc. Giọng TTS phải là giọng Mỹ (en-US).
- **Phiên âm từ**: soạn tay cho khoảng 400 từ khóa của các bài (người soạn đối chiếu với từ điển công khai) và có script kiểm: ký hiệu chỉ được dùng trong danh sách 44 âm cộng dấu trọng âm `ˈ ˌ` và `ː`. Không chép hàng loạt từ điển có bản quyền. Nếu cần nguồn dữ liệu lớn: CMU Pronouncing Dictionary (giọng Mỹ, giấy phép dạng BSD, cần chuyển ARPAbet sang IPA) hoặc Wiktionary (CC BY-SA, buộc ghi nguồn và chia sẻ tương tự); cả hai phải kiểm lại giấy phép tại thời điểm dùng.
- **Cách giải thích cho người mới**: dùng cách so sánh với âm tiếng Việt ("/ʃ/ gần như 'sh' khi bảo người khác im lặng", "/θ/ đặt đầu lưỡi giữa hai hàm răng, không có trong tiếng Việt"). Không dùng cách "phiên âm bồi" bằng chữ Việt làm đáp án chính, chỉ dùng làm mẹo phụ.
- Tên tiếng Việt cho thuật ngữ: nguyên âm, phụ âm, nguyên âm đôi, trọng âm, âm cuối. Thêm vào `docs/requirements/glossary.md` khi làm.

## 5. Mô hình bài và dữ liệu
Ưu tiên **thêm, không đổi** để bài cũ và bản mobile cũ vẫn chạy.

| Nhu cầu | Đề xuất | Ghi chú |
|---|---|---|
| Hiện bảng âm và từ có phiên âm trong bài | Khối mới `sections` loại `pronunciation`: `title?`, `items[]` gồm `symbol?`, `word`, `ipa`, `audio?`, `note?` (tiếng Việt) | Một khối thay cho bảng tay; admin soạn bằng mẫu riêng |
| Phiên âm nằm giữa đoạn văn | Quy ước đánh dấu nội tuyến trong `body`, vd `/θɪŋk/` được vẽ phông IPA và có loa, hoặc giữ nguyên chữ thường | Cần một đoạn thử với `inline-text.tsx`; nếu rủi ro thì bỏ, chỉ dùng khối `pronunciation` |
| Nghe rồi chọn | Trường tùy chọn `audio` (mã âm thanh) trên mục của `choice` và `tap`. Chấm điểm không đổi | Không thêm loại bài tập mới ở giai đoạn 1; nếu sau này cần "nghe và gõ" thì thêm `listen` |
| Chỗ vào | Không thêm tab hay lộ trình. Một menu nhỏ "Phát âm" trên trang chủ dẫn tới bảng IPA và các bài phát âm | Bài phát âm dùng lộ trình hiện có (`grammar` và `cefr`), nên không phụ thuộc FEAT-017 |
| Nơi chứa file âm thanh | `apps/web/public/audio/ipa/<mã>.mp3` và bản sao trong `apps/mobile/assets` (cùng cách như `sounds`). `audio` trong bài chỉ là mã, ví dụ `ipa/think` | Không lưu âm thanh trong cột JSON bài. Giai đoạn 3 mới cho admin tải lên (như FEAT-015, tối đa 100 KB/file) |
| Cặp âm tối thiểu | Là nội dung, không thêm bảng DB | Cặp nằm trong `choice`; có tệp `docs/` hoặc script liệt kê để soạn không trùng |

Thay đổi API: không thêm endpoint. Chỉ mở rộng schema JSON của bài (`GET /lessons/{id}` và `/admin/lessons/...`). Xem [api-contract.yaml](api-contract.yaml).

## 6. Nguồn âm thanh: các phương án (cần grace chọn, Q2)
Điểm chính: âm đơn lẻ như /θ/ rất khó để máy đọc đúng và các giọng TTS thường không nhận IPA ổn định; cách sách giáo khoa làm là phát **từ ví dụ** (/θ/ trong "think"). Đề xuất theo cách đó, nên chỉ cần âm thanh cho từ và câu, không cần âm đơn.

| | Cách làm | Chất lượng | Chi phí | Giấy phép / rủi ro | Công sức |
|---|---|---|---|---|---|
| A | **Web Speech API / expo-speech** đọc tại chỗ trên máy người học | Tùy máy và hệ điều hành; có máy không có giọng Anh Anh; không đảm bảo cặp tối thiểu đọc khác nhau | 0 | Không có file, không giấy phép | Thấp nhất; nên có luôn làm phương án dự phòng |
| B | **TTS đám mây, tạo sẵn thành file mp3** bằng script (giống `generate-sounds.py`) | Đồng đều, giọng Anh có sẵn (Google Standard, WaveNet, Neural2; Azure) | Google 2026: Standard/WaveNet 4 USD mỗi triệu ký tự (miễn phí 4 triệu mỗi tháng), Neural2 16 USD (miễn phí 1 triệu). 500 từ + 300 câu khoảng 30 nghìn ký tự, tức nằm trong mức miễn phí | Phải đọc điều khoản của nhà cung cấp về dùng thương mại và phân phối lại file đã tạo; cần khóa API (bí mật, grace tự cấp, không commit); phải tự nghe kiểm | Trung bình: một script và một danh sách từ |
| C | **Thu giọng người thật** (grace hoặc thuê người bản ngữ/giáo viên) | Tốt nhất, cặp tối thiểu rõ nhất | Từ 0 (tự thu) đến vài trăm USD thuê | Quyền sở hữu rõ nếu có thỏa thuận bằng văn bản | Cao: 44 từ + vài trăm từ/câu cần thu và cắt |
| D | **Bản ghi CC của Wikimedia/Wiktionary** | Ghi âm của nhiều người, chất lượng không đều | 0 | CC BY-SA (ghi tác giả, chia sẻ tương tự) hoặc CC0 tùy file; phải lưu nguồn từng file; từ cần không phải lúc nào cũng có | Trung bình, tốn công tra |

**Đề xuất:** B làm chính cho giai đoạn 1 và 2 (rẻ, nhanh, đồng bộ cách app đang tạo âm thanh), A làm dự phòng khi thiếu file, và dành C cho 44 từ ví dụ của bảng IPA nếu grace muốn bản tốt nhất (có thể thay file cùng tên sau, không đổi code). Người nghe kiểm là bắt buộc trước khi merge file âm thanh (R3).

## 7. Giao diện
Web (Next.js):
- Menu nhỏ "Phát âm" trên trang chủ mở trang `/phat-am`: bảng 44 ô nhóm theo nguyên âm đơn, nguyên âm đôi, phụ âm; chạm ô mở thẻ ở dưới: ký hiệu lớn, từ ví dụ, phiên âm, nút nghe, mẹo tiếng Việt.
- Trong bài: khối `pronunciation` hiện bảng từ + phiên âm + loa; nút loa nhỏ cạnh câu ví dụ.
- Bài tập nghe: nút loa lớn, nghe lại không giới hạn, bấm chọn.
- Tôn trọng cài đặt âm thanh hiện có; tắt âm thì vẫn hiện nút loa nhưng nút nghe là hành động chủ động nên vẫn phát (đề xuất, Q5).
- Phông có đủ ký tự IPA (/ʃ θ ð ŋ ɪ ʊ ə ɜː ɒ/); phải thử trên iOS, Android và Windows, rủi ro R4.
- Truy cập: nút loa có `aria-label`, phiên âm luôn có chữ thường đi kèm, không chỉ dựa vào âm thanh.

Mobile (Expo): cùng nội dung và cùng khối; phát bằng `expo-audio` (đã dự kiến cho FEAT-015), dự phòng `expo-speech`. Mobile chưa từng chạy trên máy thật nên làm sau web (xem `ielts-app-repo` trong ghi chú dự án), nhưng khối `pronunciation` phải được mobile hiểu trước khi bài dùng nó đi vào DB (R1).

Admin (CMS): giai đoạn 1 soạn bằng JSON hiện có; giai đoạn 2 thêm mẫu soạn khối `pronunciation` và kiểm ký hiệu IPA hợp lệ khi lưu. Tải âm thanh lên admin là giai đoạn 3.

## 8. Tiêu chí chấp nhận
- AC1: `lessonSchema` chấp nhận khối `pronunciation` hợp lệ, từ chối `ipa` có ký tự ngoài tập cho phép; mọi bài cũ vẫn qua (test).
- AC2: `choice` và `tap` chấp nhận `audio` tùy chọn, chấm điểm không đổi (test hồi quy).
- AC3: Bản web và mobile mới biết khối `pronunciation` trước khi có bài nào dùng nó trong DB; bản mobile cũ không bị lỗi trắng màn (kiểm thủ công hoặc test tương thích).
- AC4: Bảng IPA hiện đủ 44 âm, mỗi ô có ví dụ, phiên âm, nghe được, chú thích tiếng Việt.
- AC5: Mọi `audio` trong bài trỏ tới file có thật (test đối chiếu như test kiểm bài), kích thước mỗi file nhỏ hơn 60 KB.
- AC6: Có nút loa và phát được trên web; tắt âm thanh hoặc thiếu file không làm hỏng bài (không ném lỗi).
- AC7: Ít nhất 10 bài phát âm qua reviewer; mỗi phiên âm đã kiểm với một từ điển công khai; mỗi file âm thanh đã được người nghe kiểm.
- AC8: Mọi nguồn dữ liệu, giọng đọc và giấy phép được ghi trong `apps/web/public/audio/CREDITS.md`.
- AC9: Không có khóa API hay bí mật trong repo; script tạo âm thanh đọc khóa từ biến môi trường.

## 9. Giai đoạn và công sức (ước lượng sơ bộ)
| Giai đoạn | Nội dung | Công sức ước lượng |
|---|---|---|
| 0 | grace chốt Q1 đến Q6; thử 10 từ với 2 đến 3 giọng, grace nghe chọn giọng | 0,5 ngày |
| 1 | Schema `pronunciation` + `audio`, script tạo âm thanh, phát âm trên web, bảng IPA 44 âm, 3 đến 4 bài đầu (âm khó của người Việt, âm cuối) | 4 đến 6 ngày |
| 2 | Mobile hiểu khối mới và phát âm; mẫu soạn trong admin; thêm 6 đến 10 bài (cặp tối thiểu, trọng âm) và bài tập nghe | 5 đến 8 ngày |
| 3 | Tải âm thanh lên admin, đa giọng, chấm phát âm (FEAT riêng) | chưa ước lượng |

Con số là ước tính cho việc của agent cộng thời gian grace nghe và duyệt, chưa kiểm chứng.

## 10. Rủi ro
- **R1** Khối mới làm bản mobile cũ hỏng bài. Giảm: ra bản mobile hiểu khối trước, chỉ đưa bài dùng khối mới vào DB sau; web đã có `lesson-compat.ts` để xử lý.
- **R2** Giấy phép: TTS thương mại, dữ liệu từ điển, file Wikimedia. Giảm: ghi nguồn trong CREDITS, grace duyệt điều khoản trước khi tạo hàng loạt, không chép từ điển có bản quyền.
- **R3** Phát âm sai trong file tạo sẵn (đặc biệt cặp tối thiểu, từ đồng tự). Giảm: người nghe kiểm từng file, danh sách từ cố định, tạo lại từng từ khi lỗi.
- **R4** Phông không vẽ được vài ký tự IPA. Giảm: thử phông có sẵn (Noto Sans) trên máy thật trước khi làm hàng loạt.
- **R5** Người học nhầm IPA với cách đọc tiếng Việt. Giảm: luôn ghép chữ thường, nghe, ví dụ và mẹo; bài đầu giải thích ký hiệu ngắn gọn.
- **R6** Dung lượng: 600 file x khoảng 10 KB ~ 6 MB cho mỗi nơi (web và mobile). Chấp nhận được; nếu lớn hơn thì tải theo bài.
- **R7** Menu trên trang chủ phải hợp với bố cục trang chủ hiện tại; cần mock ngắn trước khi làm (T018-4).

## 11. Câu hỏi mở (đề xuất mặc định)
- Q1. Giọng chuẩn: **Mỹ (grace đã chốt)**.
- Q2. Nguồn âm thanh: **grace đã chọn (2026-12-21): TTS tạo sẵn làm chính, Web Speech làm dự phòng**; bản thu người thật có thể thay file cùng tên sau.
- Q3. Chỗ vào: **menu nhỏ trên trang chủ (grace đã chốt)**, không có tab riêng.
- Q4. Có cần bài tập nghe ngay giai đoạn 1? Mặc định: có, chỉ cho cặp tối thiểu.
- Q5. Nút loa có theo công tắc âm thanh không? Mặc định: không, nút loa là hành động chủ động.
- Q6. Có thêm thuật ngữ IPA vào lộ trình IELTS Speaking (FEAT-011) không? Mặc định: để sau.

## 12. Trang bảng IPA trên web (bổ sung 2026-12-23, chờ duyệt)
Đã chốt ngày 2026-12-23: **giọng Mỹ**, **làm đủ hình miệng chuyển động ngay đợt đầu**. Tham khảo bố cục và luồng của một trang học phát âm (ForumFlash, `/cong-cu/bang-ipa`). Hình vẽ, lời hướng dẫn, từ ví dụ và âm thanh đều tự làm, không lấy file hay chép chữ của họ.

Phần này thay mô tả bảng IPA ở mục 7 (thẻ mở ở dưới, chỉ nghe từ ví dụ) và thay số 44 âm ở AC4.

### Luồng
1. Mở `/phat-am` từ một mục nhỏ "Phát âm" ở màn Lộ trình (web hiện không có trang chủ riêng: `/` chuyển sang `/roadmap`). Quyền truy cập theo cổng đăng nhập chung.
2. Màn rộng: bảng âm bên trái, khung chi tiết dính bên phải. Màn hẹp: khung chi tiết nằm dưới, chọn âm thì cuộn tới.
3. Bảng chia 3 nhóm: nguyên âm đơn, nguyên âm đôi, phụ âm. Mỗi ô có ký hiệu và một từ ví dụ. Phụ âm hữu thanh và vô thanh khác nền, kèm chú thích bằng chữ.
4. Mặc định chọn âm đầu, không tự phát tiếng. Bấm một ô thì phát âm và chạy hình.
5. Khung chi tiết, từ trên xuống: ký hiệu và loại âm; hình cắt miệng; Phát lại và tốc độ 0.5x, 0.75x, 1x, 1.5x, 2x; thanh tiến trình; các bước đặt miệng; mẹo tiếng Việt và cặp dễ nhầm; 3 từ ví dụ bấm nghe; liên kết video hướng dẫn giọng Mỹ (nguồn chọn khi làm, grace duyệt).

### Bộ âm (41, chốt lại khi soạn dữ liệu)
- Nguyên âm đơn (12): iː ɪ ɛ æ ɑː ɔː ʊ uː ʌ ə ɝ ɚ
- Nguyên âm đôi (5): eɪ aɪ ɔɪ aʊ oʊ
- Phụ âm (24): p b t d k ɡ tʃ dʒ f v θ ð s z ʃ ʒ h m n ŋ l r w j

Mọi ký hiệu phải qua `IPA_PATTERN` trong `packages/shared/src/lesson.ts`.

### Hình miệng chuyển động
- Một hình SVG cắt dọc duy nhất, điều khiển bằng thông số của từng âm: hình lưỡi, độ mở hàm, môi (dẹt, trung tính, tròn), ngạc mềm (mũi đóng hay mở), dây thanh rung, luồng hơi.
- Mỗi âm là một chuỗi mốc theo thời gian, nội suy giữa các mốc: nguyên âm đôi đi từ khẩu hình đầu tới khẩu hình cuối; âm tắc (p t k...) có đóng rồi bật.
- Hình chạy theo độ dài và tốc độ của file tiếng. Không thêm thư viện hoạt ảnh.
- `prefers-reduced-motion`: không tự chuyển động, hiện khẩu hình chính.

### Âm thanh
- Từ ví dụ: tạo bằng Piper, giọng `en_US-libritts_r` người đọc 0 (103 từ). Giọng `en_US-ljspeech` dùng trước đó phát âm theo kiểu Anh nên bỏ.
- Âm đơn lẻ: tạo bằng cách cắt từ từ đệm, kiểm bằng máy nhận âm và formant; người nghe duyệt từng âm. Âm không đạt thì ô đó phát từ ví dụ và khung ghi rõ. Không dùng giọng máy của trình duyệt cho âm đơn lẻ.

### Dữ liệu
Dữ liệu 41 âm là hằng số có kiểu trong `packages/shared/src/ipa`, không qua API hay DB. `api-contract.yaml` không đổi.

### Tiêu chí chấp nhận
- AC10: `/phat-am` hiện đủ bộ âm theo 3 nhóm; chọn bằng chuột, chạm và bàn phím.
- AC11: Mỗi âm có khẩu hình, các bước, mẹo, 3 từ ví dụ; mọi từ có file tiếng thật (test).
- AC12: Phát lại và 5 tốc độ đổi cả tiếng lẫn hình.
- AC13: Người hiểu ngữ âm duyệt khẩu hình và nội dung 41 âm trước khi merge.
- AC14: Dùng được trên màn rộng 360px; tôn trọng giảm chuyển động; thiếu file tiếng không làm hỏng trang.

### Rủi ro và ngoài phạm vi
- R8: Hình vẽ sai dạy người học sai. Giảm: làm mẫu 4 âm (iː, θ, p, aɪ) cho grace xem trước khi vẽ hết.
- Mobile: giao diện làm sau, ở việc riêng (T018-4m); asset và logic dùng chung từ đầu (mục 13).

## 13. Dùng chung cho web và app (grace yêu cầu 2026-12-24)
| Thứ | Nguồn duy nhất | Web | App |
|---|---|---|---|
| 41 âm: chữ, ví dụ, khẩu hình, nhịp | `packages/shared/src/ipa` | import `@ielts/shared` | import `@ielts/shared` |
| Hình miệng (đường vẽ SVG) | `mouthShapes()` trong shared | `<svg><path>` | Skia (`@shopify/react-native-skia` đã có sẵn) |
| Nhịp hình theo tiếng | `progressAt()`, `totalMs()` | `requestAnimationFrame` + `Audio` | `requestAnimationFrame` + `expo-audio` |
| File tiếng | `scripts/generate-ipa-audio.py` | `apps/web/public/audio/ipa` | `apps/mobile/assets/audio/ipa` (bản sao, có test bắt giống hệt) |

Màu và bố cục do mỗi bên tự quyết. App cần bảng `require()` cho từng file (Metro không nạp đường dẫn động): `apps/mobile/lib/ipa-audio.ts`, do script tạo tiếng viết ra. `expo-audio` là thư viện native, nên cần bản build app mới.

Hoãn khỏi đợt web đầu (2026-12-24): liên kết video hướng dẫn giọng Mỹ (mục 12, khung chi tiết); người hiểu ngữ âm duyệt khẩu hình và nội dung (AC13); thử phát tiếng trên iPhone thật.
