# FEAT-020: Học tiếng Anh qua bài hát (lời đồng bộ + phân tích từ vựng, ngữ pháp)

Trạng thái: **đề xuất (nghiên cứu), chờ grace chốt các điểm ở mục 10**. Chỉ lập kế hoạch, chưa sửa code sản phẩm. Áp dụng web trước, mobile sau.
Yêu cầu gốc (grace, 2026-12-21): "phân tích bài hát (lyric + sub lời)". Bổ sung cùng ngày: grace đang dùng Spotify, hoặc có thể tích hợp API lời bài hát qua kênh khác.
Liên quan: [ADR 0004](../../../adr/0004-vocabulary-data-for-games.md) (bảng `vocab_items`), [FEAT-019](../FEAT-019-tro-choi/spec.md) (game từ vựng, yêu cầu animation và giao diện "trending"), [FEAT-018](../FEAT-018-phat-am-ipa/spec.md) (IPA, phát âm), [FEAT-013](../FEAT-013-cms-bai-hoc/spec.md) (CMS và duyệt nội dung).
Ghi chú: mọi nhận định pháp lý dưới đây là **nghiên cứu của người soạn, không phải tư vấn pháp lý**. Mọi ước tính là **[Giả định]**, chưa đo.

## 1. Kết luận ngắn
1. **Làm được và hợp mục tiêu**: nghe bài hát, thấy lời chạy đồng bộ, chạm từ để xem nghĩa, thấy ghi chú ngữ pháp liên kết sang bài học, rồi chơi game điền từ còn thiếu.
2. **Điểm khó nhất không phải code mà là bản quyền lời bài hát.** Lời bài hát có chủ sở hữu riêng (nhà xuất bản nhạc), tách khỏi bản ghi âm. API miễn phí hay mở thường **không** cấp quyền cho app hiển thị cả lời.
3. **Spotify không giải được phần lời.** Theo tra cứu, API công khai của Spotify không có điểm cuối lấy lời; lời trong app Spotify do bên thứ ba cấp phép cho riêng Spotify. Spotify chỉ hợp để **phát nhạc** (Web Playback SDK cần tài khoản Premium của người nghe, điều khoản dành cho app đã được duyệt) và lấy thông tin bài hát. Cần grace xác nhận lại với điều khoản Spotify hiện hành (mục 3.2).
4. **Đề xuất đi theo ba nấc, bắt đầu bằng nội dung không vướng bản quyền** (mục 4): (P1) bài hát tự soạn hoặc phổ biến trong phạm vi công cộng, lời và mốc thời gian do mình làm; (P2) nhúng YouTube chính thức kèm **ghi chú học của mình theo mốc thời gian**, không hiển thị trọn lời; (P3) chỉ khi có ngân sách: mua giấy phép lời từ nhà cung cấp.
5. Phân tích từ vựng và ngữ pháp **soạn và duyệt trước** (có người rà, giống bài học), không chạy thời gian thực trên lời lạ. Ghép với bảng `vocab_items` (ADR 0004) và các bài ngữ pháp có sẵn.
6. Cần ADR mới (nội dung bài hát, trường quyền, nguồn đồng bộ) và grace duyệt trước khi code (Q-S1).

## 2. Hiện trạng (đọc repo, ngày 2026-12-21)
- 40 bài ngữ pháp A1 đến C2 trong DB, soạn và duyệt ở `/admin` (ADR 0003). Chưa có nội dung nghe hay video.
- ADR 0004 (Accepted): bảng `vocab_items` (từ, loại từ, nghĩa Việt, cấp CEFR, chủ đề, trạng thái duyệt), server chọn từ theo cấp độ người học. **Chưa có code.**
- FEAT-019: 3 game từ vựng, kèm yêu cầu animation, `prefers-reduced-motion`, phong cách "trending" (mock dùng kiểu chunky, tím, vàng, bạc hà).
- FEAT-018: IPA và phát âm đang ở giai đoạn đề xuất.
- API Render gói miễn phí tự ngủ (R03); web Next.js, mobile Expo dùng chung `packages/shared`; mobile chưa kiểm thiết bị (R02).

## 3. Bản quyền và nguồn lời bài hát
### 3.1 Vì sao là rủi ro lớn
- Một bài hát thường có **ba lớp quyền**: bản ghi âm (hãng đĩa), nhạc và **lời** (nhà xuất bản), cộng video (nếu có). Nhúng video YouTube chính thức chỉ giải quyết lớp hiển thị video, **không cho phép tự đăng lời**.
- Hiển thị lời đầy đủ trong app thương mại, đặc biệt kèm bản dịch, thường cần giấy phép lời. Dịch và chú thích có thể bị xem là tác phẩm phái sinh. Việt Nam và nước người dùng có thể khác nhau; **cần luật sư** trước khi ra bản công khai (R-S1).
- Đây là app học, có thể có ngoại lệ trích dẫn nhỏ phục vụ giảng dạy, nhưng ranh giới (bao nhiêu câu, có thu phí không) mơ hồ. **Không dựa vào ngoại lệ này cho thiết kế mặc định.**

### 3.2 Các nguồn đã tra
| Nguồn | Cho gì | Điều kiện, vấn đề | Đánh giá |
|---|---|---|---|
| **Spotify** (Web API, Web Playback SDK) | Phát nhạc, tên bài, ảnh bìa | Không có API lời công khai (theo tra cứu, **cần xác nhận**); phát nhạc cần Premium của người nghe; app cần qua duyệt để dùng ngoài chế độ phát triển; điều khoản hạn chế việc dùng nội dung để dạy hay làm tập dữ liệu | Chỉ dùng làm nút "mở bài trong Spotify" (liên kết ra ngoài); **không phải nguồn lời** |
| **YouTube** (IFrame Player API) | Phát video chính thức, đọc thời gian phát, đổi tốc độ | Chính sách nhà phát triển: **không tải, lưu bản sao nội dung âm thanh/video**, không phát nền ngoài màn hình, không che thông tin ghi công của YouTube. Phụ đề của video thuộc chủ video, không tự do dùng lại | **Dùng được làm nguồn phát nhạc/video** cho P2; không trích âm thanh để tự căn chỉnh |
| **LRCLIB** (lrclib.net) | CSDL mở lời có mốc thời gian (định dạng LRC), API miễn phí | Điều khoản của họ ghi rõ lời có thể thuộc bản quyền bên thứ ba, họ không đứng tên chủ sở hữu và **người dùng tự chịu trách nhiệm** pháp lý | **Không dùng để hiển thị trong sản phẩm.** Chỉ tham khảo khi soạn nội bộ, không sao chép |
| **Musixmatch** | API lời, có cấp phép | Gói miễn phí chỉ trả khoảng 30% lời và ghi "không dùng thương mại"; có nguồn cho biết hợp đồng thương mại bắt đầu từ cỡ vài chục nghìn USD mỗi năm (nguồn thứ cấp, **chưa xác minh với họ**) | Hợp pháp nhưng **quá đắt cho giai đoạn này** |
| **LyricFind** | Nhà cấp phép lời cho các dịch vụ lớn | B2B, phải liên hệ báo giá | Phương án P3 nếu app lớn lên |
| **Genius** | Thông tin bài, chú giải | API không cung cấp lời (theo tra cứu); lời trên trang của họ thuộc quyền của họ và nhà xuất bản | Không dùng để lấy lời |
| **Bài trong phạm vi công cộng** | Lời tự do dùng | Phải kiểm cả **bản ghi âm** (bản ghi thường có quyền riêng); nhiều nước tính hạn khác nhau | Dùng được với bản ghi tự thu hoặc kho mở (mục 4, P1) |
| **Kho nhạc mở** (Library of Congress, ccMixter, Wikimedia Commons) | Bản thu có giấy phép mở hoặc phạm vi công cộng | Phải đọc giấy phép từng bản, có loại yêu cầu ghi công hoặc cấm thương mại | Dùng được sau khi kiểm từng bản |
| **Tự soạn** | Bài hát học tiếng Anh do mình viết lời, grace duyệt; giọng hát do grace hoặc người cho phép thu | Không vướng quyền người khác, nhưng bài ít "đã tai" | Nguồn chính của P1 |
| **Người dùng tự dán lời** | Người học dán lời họ có, app phân tích tại chỗ | Không lưu, không chia sẻ nên rủi ro thấp hơn nhưng không bằng không; điều khoản phải nêu người dùng tự chịu trách nhiệm | Tuỳ chọn cho P2 (Q-S6) |

### 3.3 Nguyên tắc thiết kế để giảm rủi ro
1. Mỗi bài có trường **quyền**: loại nguồn (`original | public_domain | open_license | youtube_embed | licensed`), bằng chứng giấy phép (liên kết, ngày kiểm), người duyệt. Thiếu bằng chứng thì không xuất bản.
2. **Không lưu âm thanh hay video của bên khác** trên server của app. Nhạc chỉ phát qua trình phát chính thức (YouTube) hoặc file mình có quyền.
3. Với bài YouTube (P2): **không hiển thị trọn lời**. App hiển thị **ghi chú học theo mốc thời gian** (từ khoá, cụm từ ngắn, câu hỏi nghe hiểu, ghi chú ngữ pháp do mình viết), người học nghe và đọc lời ở chính video/Spotify. Mức trích tối đa do luật sư chốt (**[Giả định]** chỉ vài từ hoặc một cụm ngắn mỗi dòng).
4. Có đường **gỡ nội dung nhanh** (nút ẩn bài trong `/admin`, trạng thái `taken_down`) và trang liên hệ khiếu nại.
5. Không thu phí riêng cho nội dung bài hát trong bản đầu.

## 4. Ba nấc đề xuất
| Nấc | Nội dung | Lời hiển thị | Âm thanh | Rủi ro bản quyền | Công sức |
|---|---|---|---|---|---|
| **P1** | 5 đến 10 bài **tự soạn** hoặc phạm vi công cộng với bản thu mình có quyền (ví dụ bài thiếu nhi, dân ca Anh-Mỹ cổ, bài do grace thu) | Đầy đủ, có bản dịch, đồng bộ từng dòng và từng từ | File âm thanh mình giữ (hoặc kho mở) | Thấp, nếu kiểm giấy phép từng bản thu | Vừa |
| **P2** | 10 đến 30 bài nổi tiếng, **nhúng YouTube chính thức** | Chỉ ghi chú học, từ khoá, cụm ngắn theo mốc thời gian; không đăng trọn lời | YouTube | Trung bình, cần luật sư xem mức trích | Vừa |
| **P3** | Bài nổi tiếng với lời đầy đủ | Đầy đủ | Spotify/YouTube/file | Thấp nếu có giấy phép; **chi phí cao** | Lớn (hợp đồng) |
**Khuyến nghị:** làm P1 trước để chứng minh trải nghiệm, rồi P2 sau khi có ý kiến luật sư, P3 chỉ khi có doanh thu hoặc nhà tài trợ.

## 5. Đồng bộ thời gian
| Cách | Dùng khi | Ghi chú |
|---|---|---|
| Mốc theo dòng, định dạng giống LRC (`start_ms`, `end_ms`) | Mọi nấc | Đơn giản, đủ cho kiểu karaoke theo câu |
| Mốc theo từng từ | P1 (bản thu của mình) | Tạo bằng căn chỉnh tự động (WhisperX hoặc tương tự, sai số cỡ vài chục mili giây trên tiếng nói, **kém hơn trên tiếng hát**, cần tách giọng và sửa tay) rồi người duyệt chỉnh |
| Công cụ "bấm nhịp" ở `/admin` | Mọi nấc, đặc biệt YouTube | Người soạn nghe và bấm phím mỗi khi sang dòng; lưu mốc. Không cần tải âm thanh, hợp chính sách YouTube |
| Đọc thời gian từ trình phát | Lúc học | Web: hỏi `getCurrentTime()` của YouTube IFrame mỗi khung hình (độ chính xác thực tế cỡ 100 đến 250 ms **[Giả định]**, cần đo); có chỉnh lệch `offset_ms` cho từng bài |
Căn chỉnh tự động **chỉ dùng cho âm thanh mình có quyền**; không tải âm thanh YouTube để chạy căn chỉnh. Lưu mốc là dữ liệu của mình, không phải bản sao nội dung.

## 6. Phân tích từ vựng và ngữ pháp
### 6.1 Từ vựng
- Mỗi dòng gắn với `vocab_items` qua `vocab_id` (ADR 0004): từ gốc, nghĩa Việt, cấp CEFR, IPA (khi FEAT-018 có). Từ chưa có trong kho được đánh dấu "từ mới" để người soạn thêm bản nháp (cùng quy trình rà nghĩa R01).
- Chỉ số bài: tỉ lệ từ theo cấp, "độ khó" của bài (A1 đến C2) để gợi ý bài hợp trình độ.
- Chạm từ: hiện nghĩa, loại từ, ví dụ; nút "lưu từ" (nếu có tính năng từ của tôi sau này).

### 6.2 Ngữ pháp
- Người soạn gắn ghi chú vào dòng: tên cấu trúc, giải thích Việt ngắn, **liên kết sang bài ngữ pháp có sẵn** (ví dụ dòng dùng hiện tại đơn thì trỏ bài hiện tại đơn). Ví dụ minh hoạ do mình tự viết, không chép lời bài khác.
- Bản đầu **không** chạy phân tích ngữ pháp tự động lúc người học dùng. Có thể dùng mô hình ngôn ngữ **offline để soạn nháp** cho người soạn, nhưng mọi ghi chú phải qua người rà trước khi xuất bản (nghĩa sai là rủi ro cao).

### 6.3 Hoạt động học quanh bài hát
1. Nghe lần 1 không xem lời; câu hỏi nghe hiểu ngắn.
2. Karaoke: lời chạy theo nhạc, hát theo.
3. **Điền từ còn thiếu** (cloze): ẩn từ theo cấp độ người học, người học điền hoặc chọn; thêm vào FEAT-019 như một game (dự kiến V4).
4. Lặp một câu (A-B loop), nghe chậm (YouTube hỗ trợ đổi tốc độ).
5. Ôn từ đã gặp bằng game lật thẻ/ghép chữ của FEAT-019, lấy từ của bài hát.

## 7. Thiết kế dữ liệu (chỉ để ADR bàn, chưa chốt)
| Bảng | Cột chính | Ghi chú |
|---|---|---|
| `songs` | `id`, `title`, `artist`, `level`, `source_type` (mục 3.3), `rights_proof_url`, `rights_checked_at`, `youtube_id?`, `audio_asset?`, `offset_ms`, `status` (`draft | in_review | published | taken_down`), `reviewed_by`, `row_version` | Chỉ `published` hiện cho học viên |
| `song_lines` | `id`, `song_id`, `idx`, `start_ms`, `end_ms`, `text_en?`, `text_vi?`, `hint_en?` | P2 để trống `text_en` đầy đủ, chỉ có `hint` và ghi chú |
| `song_line_tokens` | `line_id`, `token_idx`, `start_ms?`, `end_ms?`, `vocab_id?` | Mốc từng từ (P1), nối `vocab_items` |
| `song_line_notes` | `line_id`, `kind` (`grammar | vocab | culture`), `body_vi`, `lesson_id?` | Liên kết bài ngữ pháp |
Quy tắc: đường API riêng (`GET /songs`, `GET /songs/:id`), **không** đổi `lessonSchema` nên mobile cũ không hỏng; nội dung nằm trong DB, có `content/songs/*.json` làm dữ liệu gốc và xuất sao lưu giống ADR 0003; quyền `songs.*` riêng trong RBAC.

## 8. Giao diện và animation (theo yêu cầu "trending" của grace ở FEAT-019)
| Thành phần | Chuyển động đề xuất |
|---|---|
| Màn nghe | Ảnh bìa dạng đĩa xoay chậm khi phát, dừng mượt khi tạm dừng; thanh sóng nhạc (equalizer) nhún theo nhịp (giả lập bằng hoạt ảnh, không phân tích âm thanh) |
| Lời chạy | Dòng hiện tại phóng to và sáng, dòng trước và sau mờ dần; cuộn bằng lò xo; tô sáng từng từ bằng lớp phủ co giãn theo `scaleX` |
| Chạm từ | Từ nảy nhẹ, thẻ nghĩa trượt lên từ dưới (bottom sheet), có thể vuốt đóng |
| Điền từ | Ô trống rung khi sai, nảy và phát sáng khi đúng, đếm điểm tăng dần, pháo giấy khi xong bài |
| Chung | Chuyển màn mượt, nút lặp câu có phản hồi bấm, âm thanh hiệu ứng của FEAT-015 |
Nguyên tắc giống FEAT-019 mục 3.1: chỉ animate `transform` và `opacity`; tôn trọng `prefers-reduced-motion` (tắt đĩa xoay, sóng nhạc, lò xo, vẫn đánh dấu dòng hiện tại bằng màu); animation không che việc trả lời; thử trên Android tầm trung (R02). Phong cách chốt cùng FEAT-019 (cùng bảng màu) để app nhất quán; grace xem **mock có chuyển động** ở G0 trước khi code (Q-S5).

## 9. Giai đoạn đề xuất
| Giai đoạn | Nội dung | Điều kiện bắt đầu | Kết quả đo được |
|---|---|---|---|
| **G0** | Mock có chuyển động (màn nghe, lời chạy, chạm từ, điền từ) trên 1 bài mẫu tự soạn | grace duyệt hướng | grace xem và đồng ý phong cách |
| **G1** | ADR nội dung bài hát; luật sư xem mục 3; bảng, API, tab `/admin` Bài hát, công cụ bấm nhịp | grace duyệt ADR (Q-S1) | Soạn, duyệt, xuất bản được 1 bài P1 |
| **G2** | Màn nghe web: phát, lời đồng bộ, chạm từ, lặp câu, nghe chậm | G1 xong | Lời lệch không quá khoảng 250 ms trên bài thử **[Giả định]** |
| **G3** | Phân tích từ vựng và ghi chú ngữ pháp, game điền từ, nối FEAT-019 | G2 xong, ADR 0004 đã có code | Từ của bài vào được game ôn |
| **G4** | P2 (nhúng YouTube, ghi chú theo mốc) | Có ý kiến luật sư | 10 bài đầu xuất bản, có đường gỡ |
| **G5** | Mobile | Mobile đã kiểm thiết bị (R02) | Cùng kết quả với web |

## 10. Điều cần grace quyết (có đề xuất)
- **Q-S1. Hướng nội dung.** Đề xuất: P1 trước (bài tự soạn và phạm vi công cộng), P2 sau, P3 chưa. Đồng ý không? Có cho mình viết ADR không?
- **Q-S2. Spotify.** Đề xuất: không dùng làm nguồn lời; chỉ thêm nút "mở trong Spotify". grace cần dùng Spotify vào việc gì cụ thể (phát nhạc trong app, lấy danh sách bài đã nghe, hay lấy lời)? Mình kiểm tra lại điều khoản Spotify theo mục đích đó.
- **Q-S3. API lời có giấy phép.** Đề xuất: chưa mua. Nếu muốn, mình xin báo giá Musixmatch hoặc LyricFind (cần liên hệ họ; chi phí có thể lớn).
- **Q-S4. Luật sư.** Đề xuất: nhờ tư vấn pháp lý trước G4 (mức trích dẫn, bản dịch, thu phí). Ai là người liên hệ?
- **Q-S5. Phong cách và animation.** Đề xuất: dùng chung phong cách FEAT-019, làm mock có chuyển động ở G0.
- **Q-S6. Người dùng dán lời.** Đề xuất: **chưa** làm ở bản đầu (rủi ro và điều khoản), xét lại sau.
- **Q-S7. Nguồn bài P1.** grace có muốn tự hát/thu bài do mình soạn, hay dùng giọng tổng hợp (TTS) cho bản đầu? Đề xuất: TTS để thử nhanh, thay bằng giọng thật sau.
- **Q-S8. Nội dung cho người trình độ thấp.** Đề xuất bắt đầu bằng bài A1-A2 (đếm số, màu sắc, gia đình, ngày trong tuần), lời ngắn, lặp nhiều.

## 11. Rủi ro
| Mã | Rủi ro | Mức | Giảm |
|---|---|---|---|
| R-S1 | Vi phạm bản quyền lời, bản dịch | Cao | Mục 3.3, P1 trước, luật sư, nút gỡ nhanh |
| R-S2 | Chính sách YouTube/Spotify đổi hoặc bị từ chối | Vừa | Chỉ dùng trình phát chính thức, không lưu nội dung; có phương án file mình sở hữu |
| R-S3 | Đồng bộ lệch, nhất là tiếng hát | Vừa | Công cụ bấm nhịp, `offset_ms`, đo ở G2 |
| R-S4 | Nghĩa và ghi chú ngữ pháp sai | Cao | Người rà trước khi xuất bản (R01) |
| R-S5 | Animation giật trên máy yếu | Vừa | Chỉ `transform` và `opacity`, thử Android tầm trung |
| R-S6 | Phình phạm vi (thư viện nhạc lớn, tự nhận lời bằng AI) | Cao | Giữ ranh giới theo nấc P1, P2, P3 |
| R-S7 | Mobile cũ hỏng vì loại nội dung mới | Thấp | Đường API riêng, không đổi `lessonSchema` |

## 12. Tiêu chí chấp nhận (khi làm)
- AC-S1. Soạn, duyệt, xuất bản bài hát ở `/admin`; bản nháp và bài bị gỡ không hiện cho học viên; thiếu bằng chứng giấy phép thì không xuất bản được.
- AC-S2. Dòng hiện tại được tô sáng đúng theo thời gian phát, lệch tối đa khoảng 250 ms **[Giả định]**; tua và đổi tốc độ vẫn đúng dòng.
- AC-S3. Chạm từ hiện nghĩa, loại từ, cấp; từ có trong `vocab_items` đã `published` mới hiện nghĩa chính thức.
- AC-S4. Ghi chú ngữ pháp liên kết đúng bài học có sẵn.
- AC-S5. Bài P2 không hiển thị trọn lời; không có âm thanh hay video của bên khác lưu trên server của app.
- AC-S6. Game điền từ chấm đúng, ẩn từ theo cấp độ người học.
- AC-S7. Chuyển động theo mục 8; bật `prefers-reduced-motion` thì không còn chuyển động mạnh nhưng vẫn rõ dòng hiện tại và đúng/sai.
- AC-S8. Chơi và điều khiển được bằng bàn phím trên web; có thông báo cho trình đọc màn hình; có tắt âm.
- AC-S9. Cờ bật/tắt tính năng: tắt thì không còn lối vào và API từ chối.
- AC-S10. App mobile cũ vẫn chạy khi có bài hát trong database.

## 13. Nguồn đã tra (2026-12-21)
- LRCLIB: điều khoản sử dụng (mục "Lyrics and copyright"), tài liệu API.
- YouTube API Services Developer Policies (cấm tải/lưu nội dung, phát nền, che ghi công).
- Trao đổi nhà phát triển về Musixmatch (gói miễn phí 30% lời, không thương mại; báo giá hợp đồng thương mại), vụ LyricFind và Musixmatch, vụ Genius và LyricFind (cho thấy lời là tài sản có tranh chấp).
- Spotify: thảo luận cộng đồng về Web Playback SDK. **Chưa đọc trọn điều khoản Spotify**, cần xác nhận ở Q-S2.
- WhisperX: bài tổng hợp về căn chỉnh từ (chưa thử trên tiếng hát).
