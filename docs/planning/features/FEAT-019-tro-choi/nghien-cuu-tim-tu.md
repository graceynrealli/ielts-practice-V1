# Nghiên cứu game Tìm từ: game gốc, ma trận tình huống, phát hiện

> **Ảnh chụp trước khi sửa.** Sau báo cáo này đã sửa P2 (chữ tục tiếng Anh), P3 (lặp từ), P5 (kiểu `grid.words`, ở hợp đồng), P7 và P8 (trình đọc màn hình trên app), P9 (chạm lệch trên app). Bảng và số dòng bên dưới mô tả code trước khi sửa; mock chưa sửa.

Ngày: 2026-12-23. Nhánh `feature/feat-019-timtu` (có thay đổi chưa commit). Chỉ nghiên cứu, không sửa code sản phẩm.

**Ký hiệu.** Bản: **M** = `mock/tim-tu.html`; **Mo** = prototype mobile (`apps/mobile/{lib/word-search.ts, components/games/word-search*.tsx}`); **W** = web đang chạy (bản cũ); **A** = API đang chạy (bản cũ). Trạng thái: `ok`, `LỖI`, `thiếu` (bản mới đáng ra phải có), `chưa làm` (đã nằm trong kế hoạch TT02 đến TT04, không tính lỗi).
Đường dẫn viết tắt: `ws.tsx` = `apps/mobile/components/games/word-search.tsx`; `board.tsx` = `.../word-search-board.tsx`; `lib.ts` = `apps/mobile/lib/word-search.ts`; `svc` = `apps/api/src/games/games.service.ts`; `wg.tsx` = `apps/web/components/games/wordsearch-game.tsx`; `rr.tsx` = `.../round-runner.tsx`; `mock:n` = dòng n của mock.

**Đã chạy:** test shared `src/games` 112/112, mobile `word-search.test.tsx` 10/10, API `src/games` 13/13, web `lib/games` 6/6 đều qua; `tsc --noEmit` mobile và web không báo lỗi. Số liệu mô phỏng lấy từ script tạm ngoài repo, dùng đúng code shared và `lib.ts`. **Chưa thử trên thiết bị hay trình duyệt thật.**

## 1. Game gốc

### 1.1 Đã kiểm chứng trên web
| Nguồn | Điều đọc được |
|---|---|
| [Wikipedia: Word search](https://en.wikipedia.org/wiki/Word_search) | Bảng chữ, từ nằm ngang, dọc, chéo; thường có danh sách từ, bản khó thì giấu danh sách; được dùng trong lớp tiếng Anh ESL. Bài tự gắn nhãn thiếu trích dẫn. |
| [Word Search Explorer (App Store)](https://apps.apple.com/us/app/id1602508478) | Vuốt để nối chữ, mỗi bảng một chủ đề, có gợi ý, khó dần theo hành trình, chơi offline, xu và quảng cáo. Thử thách ngày và thi theo giờ chỉ thấy trong đánh giá của người dùng. |
| [Word Search Puzzles, Razzle (App Store)](https://apps.apple.com/us/app/id949222159) | Kéo để khoanh; chế độ khó/expert che danh sách từ; đồng hồ tùy chọn; thống kê thời gian; chạm từ xem nghĩa; lưu ván dở; mỗi từ tìm được một màu. |
| [Word Search + Infinite Puzzles (App Store)](https://apps.apple.com/us/app/id1572293845) | Chế độ Journey (tính giờ), Classic (giờ tùy chọn, lưu tiến độ), Daily (có chuỗi ngày và thưởng); gợi ý chỉ chỗ **bắt đầu** của từ; gợi ý bán qua mua trong app. |
| [NYT Strands (bài hướng dẫn của bên thứ ba)](https://beebom.com/how-play-nyt-strands) | Biến thể: kéo **hoặc chạm từng chữ**; đường đi gấp khúc; gợi ý kiếm được bằng cách tìm từ phụ. Chưa đọc trang trợ giúp chính thức. |

Không trang nào trong ba app trên khai báo tính năng trợ năng.

### 1.2 Giả định (chưa kiểm chứng)
- Các app phổ biến đều bắt vệt vào 8 hướng khi kéo, và đa số không trừ điểm khi khoanh sai.
- Một ván trên điện thoại dài khoảng 1 đến 5 phút.
- Không tìm thấy nghiên cứu có đối chứng chứng minh word search giúp **nhớ** từ vựng ngôn ngữ thứ hai. Nghiên cứu gần nhất ([ReCALL](https://www.cambridge.org/core/journals/recall/article/factors-affecting-incidental-l2-vocabulary-acquisition-and-retention-in-a-gameenhanced-learning-environment/429D5D5AF1E567164C49C70CE3DB05DC), chỉ đọc tóm tắt qua tìm kiếm, là về game số nói chung) cho thấy sự chú ý vào từ là yếu tố chính. Suy ra: game phải buộc người học để ý **nghĩa** và **âm**, không chỉ hình chữ.

### 1.3 Nên lấy gì
| Của game gốc | Lấy? | Lý do |
|---|---|---|
| Kéo để khoanh, kèm chạm hai đầu | Lấy (đã có ở M, Mo) | Chạm hai đầu đáp ứng [WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) (không bắt buộc kéo). |
| Chủ đề cho mỗi bảng | Lấy (đã có) | Học theo nhóm nghĩa. |
| Che danh sách ở mức khó | Lấy, đã đổi thành "đọc nghĩa đoán từ" | Đây là phần biến trò tìm chữ thành bài nhớ từ. |
| Gợi ý chỉ chữ đầu | Lấy (đã có) | Vừa đủ, người học vẫn phải tự nhớ phần còn lại. |
| Màu riêng cho từng từ, xem nghĩa, nghe lại | Lấy (đã có) | Củng cố nghĩa và âm. |
| Đồng hồ | Chỉ hiển thị, không phạt; nên cho ẩn (**hiện chưa có**) | Người trình độ thấp dễ nản. |
| Đếm ngược, thua khi hết giờ, bảng xếp hạng | Không | Áp lực tốc độ khuyến khích dò hình chữ, bỏ qua nghĩa. |
| Xu, mua gợi ý, quảng cáo | Không | Ngoài mục tiêu học. |
| Câu đố ngày, chuỗi ngày | Để sau | Streak đã thuộc FEAT-015; không làm riêng cho Tìm từ. |
| Lưu ván dở | Cân nhắc | Ván ngắn; một hộp xác nhận thoát là đủ cho bản đầu. |
| Đường gấp khúc (Strands) | Không | Khó hơn nhiều cho người mới, là game khác. |
| Hành trình nhiều chặng | Để sau | Đang làm cho Lật thẻ; nên xem kết quả trước. |

## 2. Ma trận tình huống

### 2.1 Chọn từ và dữ liệu
Kho: 210 từ (A1 124, A2 86), không trùng từ, không trùng nghĩa, chỉ a-z, không có palindrome. Độ dài: 4 chữ 42, 5 chữ 112, 6 chữ 38, 7 chữ 14, 8 chữ 3, 9 chữ 1. Dữ liệu trong M khớp 100% với `content/vocab`.
Cặp lồng nhau: `rice/price`, `hair/chair`, `river/driver`, `sleep/sleepy`, `sing/singer`, `drive/driver`, `wait/waiter`. Không có cặp lồng nhau khi đọc ngược.

**Mọi chủ đề x mức** (3000 lượt xáo mỗi ô, sau khi lọc độ dài và `dropOverlapping`; "số trong kho" là số từ đủ ngắn). Dễ cần 5, Vừa cần 6, Khó cần 8.

| Chủ đề | A1 | A2 | Kho Dễ/Vừa/Khó | Số từ chia được Dễ/Vừa/Khó |
|---|--:|--:|---|---|
| family | 10 | 0 | 10/10/10 | 5/6/8 |
| food | 24 | 0 | 24/24/24 | 5/6/8 |
| home | 12 | 0 | 12/12/12 | 5/6/8 |
| animals | 12 | 0 | 12/12/12 | 5/6/8 |
| colors | 6 | 0 | 6/6/6 | 5/6/**6 (thiếu 2 từ, 100% số ván)** |
| body | 10 | 0 | 10/10/10 | 5/6/8 |
| nature | 13 | 0 | 13/13/13 | 5/6/8 |
| school | 8 | 0 | 8/8/8 | 5/6/8 |
| daily | 17 | 0 | 17/17/17 | 5/6/8 |
| feelings | 12 | 17 | 29/29/29 | 5/6/8 |
| travel | 0 | 16 | 16/16/16 (`passport` 8 chữ vừa đủ) | 5/6/8 |
| clothes | 0 | 12 | 12/12/12 | 5/6/8 |
| jobs | 0 | 11 | 11/11/11 | 5/6/8 |
| time | 0 | 15 | 14/15/15 (`sometimes` 9 chữ bị loại ở Dễ) | 5/6/8 |
| actions | 0 | 15 | 15/15/15 | 5/6/8 |
| Trộn tất cả | 124 | 86 | 209/210/210 | 5/6/8 |

Không tổ hợp nào xuống dưới 3 từ.

| Tình huống | Kỳ vọng | Code hiện tại | Trạng thái | Ý tưởng test |
|---|---|---|---|---|
| Chủ đề ít hơn số từ của mức (colors, Khó) | Ván ít từ hơn, **báo trước** | M, Mo chia 6 từ; thẻ mức vẫn ghi "Khó · 8 từ" (`ws.tsx:109`, `mock:183`). A: chưa nhận chủ đề | thiếu (nhãn) | Chọn colors + Khó, nhãn và thanh tiến độ cùng là 6 |
| Chủ đề dưới 3 từ hoặc không tồn tại | Báo "chưa đủ từ" | Mo: `start()` im lặng (`ws.tsx:66`); M: vẫn chia; A mới: 409 | thiếu (Mo, hiện chưa xảy ra được) | Ép `topic="nothing"`, có thông báo |
| Từ lồng trong từ (xuôi, ngược) | Không cùng ván | M `mock:98` thiếu một chiều so với shared (dữ liệu hiện tại không kích hoạt); Mo dùng `dropOverlapping`; A không lọc (đo 0,33% ván) | M, Mo ok; A chưa làm | Test `["stop","pot"]`; test dữ liệu cho M |
| Chủ đề toàn A2, người học A1 | Vẫn chia được | Mo trộn mọi cấp (`lib.ts:31`); A: `pickWords` lấy thêm một cấp trên | ok; lọc theo cấp ở Mo chưa làm | e2e travel + A1 |
| Người học A1 chọn "Trộn tất cả" | Từ theo cấp | Mo, M trộn cả A2; A chỉ A1 (+A2 khi thiếu) | chưa làm (Mo) | - |
| Tránh từ mới gặp, kho lớn | Không lặp | Mo ưu tiên từ chưa gặp (`lib.ts:32`) | ok | - |
| Tránh lặp khi đã gặp hết chủ đề | Lấy từ lâu chưa gặp nhất | Mo `seen` chỉ cho biết "đã gặp hay chưa", mất thứ tự (`lib.ts:32`, `ws.tsx:67`): body mức Dễ (10 từ, cần 5) lặp trung bình 49% từ của ván ngay trước dù có thể 0%; food Dễ 20%; family Khó 80% (tối thiểu 60%). Kế hoạch TT02 (lấy 3x rồi cắt) cũng mất thứ tự ưu tiên, xem P4 | **LỖI** (Mo), rủi ro kế hoạch | 500 ván liên tiếp, đo số từ lặp |
| `seen` sau khi thoát game | Nhớ qua phiên | Mo: `useRef`, mất khi rời màn (`ws.tsx:40`); M: mất khi tải lại; A: bảng `game_word_seen` | chưa làm (Mo) | - |
| Từ bị gỡ xuất bản giữa ván | Ván vẫn chấm được | `getWordsByIds` không lọc status (`prisma-games-store.ts`) | ok | - |

### 2.2 Sinh bảng
20.000 ván mỗi mức, trải đều các chủ đề và "trộn tất cả". Chuỗi xấu chỉ tính khi **không nằm gọn trong một từ ẩn** (nên `ass` trong `class` bị bỏ qua); "hướng đọc" là các hướng mức đó dùng.

| Chỉ số | Dễ | Vừa | Khó |
|---|---|---|---|
| Một lần dựng thất bại | 0/20000 | 1/20000 | 0/20000 |
| Ván không chia được (sau 60 lần thử) | 0 | 0 | 0 |
| Một từ cần tìm xuất hiện 2 chỗ | 2,70% | 3,45% | 4,93% |
| Có từ khác trong kho đọc được (đa số là khúc con như `river` trong `driver`) | 14,4% | 19,8% | 31,1% |
| Hai từ chung ô chữ đầu | 0,7% | 2,2% | 2,6% |
| Chuỗi tục tiếng Anh, mọi hướng | 22,4% | 28,3% | 32,8% |
| Chuỗi tục tiếng Anh, theo hướng đọc | **8,7%** | **19,8%** | **32,8%** |
| Chuỗi tục tiếng Việt không dấu (2 đến 3 chữ), theo hướng đọc | 23,6% | 46,5% | 66,7% |

Chuỗi hay gặp nhất: `ass`, `tit`; hiếm hơn có `rape`, `cum`, `porn`, `slut`, `cunt`, `fuk`, `shit`, `fuck`. Danh sách kiểm là do người nghiên cứu tự chọn; con số tiếng Việt không dấu mang tính tham khảo vì chuỗi 2 đến 3 chữ rất dễ trùng ngẫu nhiên.

| Tình huống | Kỳ vọng | Code | Trạng thái | Ý tưởng test |
|---|---|---|---|---|
| Không đặt được từ | Thử lại, hết lượt thì báo | M `do…while` vô hạn (`mock:127`); Mo trả `null` và im lặng; A 409 | ok trên dữ liệu hiện tại | Ép 8 từ 10 chữ |
| Từ cần tìm xuất hiện 2 chỗ | Khoanh chỗ nào cũng tính | M, Mo so chữ, không so vị trí (`lib.ts:57`, `mock:163`). Gợi ý vẫn chỉ chỗ đặt chính | ok | Bảng dựng tay có 2 `bear` |
| Chuỗi tục do ngẫu nhiên | Không có | `grid.ts` chỉ lấp một lần, không kiểm | **LỖI** (cả bốn bản) | 10.000 seed, danh sách cấm, 0 kết quả |
| Chuỗi tục do **hai từ ẩn ghép lại** | Không có | Không kiểm | LỖI | Kiểm sau khi đặt, dựng lại bảng |
| Palindrome | Đọc hai chiều chỉ tính một | Kho không có | ok | - |
| Chữ lấp làm lộ đáp án | Giống chữ trong từ | chữ các từ ẩn + `aeiounrst` (`grid.ts`, chưa commit; A đang dùng chung file) | ok | đã có test |
| Dựng lại cùng seed | Giống hệt | `rng` mulberry32 | ok | snapshot đã có |

### 2.3 Thao tác chọn
| Tình huống | Kỳ vọng | M | Mo | W | Ý tưởng test |
|---|---|---|---|---|---|
| Kéo chuột | Vệt theo chuột, bắt 8 hướng | ok | - | chưa làm (chỉ `onClick`, `wg.tsx:48`; chú thích dòng 7 nói có kéo là sai) | Playwright |
| Kéo ngón tay | Như trên | ok (`touch-action:none`) | ok trong jest; chưa thử máy | chưa làm | Thử máy thật |
| Kéo lệch hướng, ra ngoài bảng | Bắt đường gần nhất, không vượt mép | ok (`mock:134`) | ok (`cellAt` kẹp mép, `board.tsx:84`) | - | đã có test `snapSelection` |
| Chạm hai đầu | Tính | ok | ok | ok | đã có test (Mo) |
| Ngón run khi chạm, lấn qua ô bên | Vẫn hiểu là chạm | **LỖI**: đổi ô là thành "kéo", chọn 2 ô rồi báo sai; ở lần chạm thứ hai còn bỏ mất chữ đầu (`mock:226`) | **LỖI** giống hệt (`board.tsx:103`) | ok (click) | Chạm sát ranh ô, lệch 2px |
| Đọc ngược | Tính | ok | ok | ok | đã có |
| Bàn phím | Mũi tên di chuyển, Enter chọn, Esc hủy ([APG grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/)) | Chỉ Tab qua tới 100 ô; **mất focus sau mỗi từ đúng** vì `render()` thay `innerHTML` (`mock:165,206`); không có Esc | - | Tab từng ô, không mũi tên dù khai `role="grid"` | Chơi hết ván chỉ bằng phím |
| VoiceOver (iOS) | Chạm kép hai ô | - | Có `onAccessibilityTap` (`board.tsx:170`); ô nằm trong view `pointerEvents="none"`, **chưa thử máy** | Web: ô chỉ đọc chữ, không hàng/cột | Thử iPhone |
| TalkBack (Android) | Như trên | - | **LỖI**: `onAccessibilityTap` chỉ có trên iOS ([tài liệu RN](https://reactnative.dev/docs/accessibility)); cần `accessibilityActions` `activate` | - | Test `accessibilityAction`; thử máy |
| Screen reader biết **đề bài** | Đọc đúng gợi ý của mức | **LỖI**: nhãn thẻ chỉ có nghĩa và số chữ, mức Dễ không đọc từ tiếng Anh, mức Vừa không đọc chữ đầu (`mock:190`) | **LỖI** giống (`ws.tsx:178`) | đọc từ | `getByLabelText` ở mức Dễ |
| Screen reader biết đúng/sai | Được thông báo | `aria-live` (`mock:193`) | `accessibilityLiveRegion` chỉ có trên Android, iOS im lặng | `aria-live` cả khung | `announceForAccessibility` |
| Nhiều ngón | Chỉ theo ngón đầu | ok (`pointerId`) | Không kiểm `identifier` (`board.tsx:93-123`): ngón thứ hai có thể làm vệt nhảy. **Suy từ code, chưa thử** | - | Thử máy hai ngón |
| Kéo trên bảng khi trang cuộn được | Không cuộn | ok | Khóa cuộn bằng state sau `grant` (`ws.tsx:147`); kéo dọc trên Android có thể bị ScrollView giành. **Chưa thử** | - | Thử máy nhỏ, mức Khó |
| Hệ thống cắt thao tác (cuộc gọi, vuốt hệ thống) | Xóa vệt và chữ đang hiện | Xóa vệt, **dải chữ vẫn giữ** (`mock:234`) | Như M: `onSelecting([])` bị bỏ qua (`ws.tsx:162`) | - | Bắn `responderTerminate` |
| Đang chọn chữ đầu, muốn hủy | Chạm lại ô đó | ok | ok | ok | - |
| Đổi kích thước, xoay máy | Vệt khớp ô | ok (SVG theo tỉ lệ) | Khóa dọc (`app.json`); rộng theo `useWindowDimensions` | ok (CSS) | Đổi `screenWidth` giữa ván |

### 2.4 Trạng thái ván
| Tình huống | Kỳ vọng | Code | Trạng thái | Ý tưởng test |
|---|---|---|---|---|
| Tạm dừng | Có hoặc không, thống nhất | Không bản nào có | thiếu (xem câu hỏi 6) | - |
| App vào nền, tab ẩn | Đồng hồ dừng | M kiểm `document.hidden` (`mock:209`); Mo `setInterval` không nghe `AppState` (`ws.tsx:52`), hành vi tùy hệ điều hành, **chưa thử**; W đo giờ thực (`rr.tsx`), chỉ ảnh hưởng ngưỡng quá nhanh | thiếu (Mo) | Giả lập `AppState` |
| Bấm ✕ giữa ván | Hỏi xác nhận | M, Mo thoát ngay, mất ván (`ws.tsx:150`); W "Đóng" là link thường | thiếu | Bấm ✕ sau 1 từ |
| Nút Back Android, vuốt cạnh iOS giữa ván | Về màn chọn hoặc hỏi | Không có `BackHandler`/`beforeRemove`: thoát cả route | **LỖI** (Mo) | Bắn hardwareBackPress |
| Tải lại trang giữa ván | Ván mới, không XP | M, W đúng vậy | ok | - |
| Tìm đủ | Sang kết quả sau khi kịp nhìn | M 1,4 s, Mo 1,4 s, W 0,8 s rồi gọi `complete` | ok | đã có |
| Kéo lại từ đã tìm | Không tính lại | `lib.ts:57`, `mock:163`, `wg.tsx:19` | ok; thông báo lại ghi "không có trong danh sách" (**gây hiểu lầm**, M và Mo) | Khoanh hai lần |
| Gửi kết quả hai lần | XP một lần | `svc` + `completeRound` khóa dòng | ok | đã có e2e |
| Gợi ý | Chữ đầu từ chưa tìm nhấp nháy | M, Mo luôn chọn từ chưa tìm **đầu danh sách**, không cho chọn từ muốn hỏi; W không có | ok / chưa làm (W) | - |
| Bấm gợi ý nhiều lần cùng một từ | Theo luật sao | `helped` đếm số **từ** (`ws.tsx:90`, `mock:173`) nhưng màn kết quả ghi "n lần gợi ý" | chữ lệch nghĩa | Bấm 5 lần, vẫn 2 sao |
| Gợi ý khi hai từ chung chữ đầu | Giữ đến khi đúng từ được hỏi | Mo tắt vòng gợi ý nếu **ô đầu** trùng (`ws.tsx:81`) | LỖI nhẹ, hiếm (0,7 đến 2,6%) | Bảng dựng tay |
| Gợi ý khó thấy | Khác hẳn ô đang chọn | Cùng màu `sun` với vệt đang chọn (`board.tsx:65,160`); bật giảm chuyển động thì đứng yên, giống hệt ô đã chạm. M có viền riêng | LỖI nhẹ (Mo) | Ảnh chụp |
| Màn kết quả: XP hôm nay | Hiện XP, trần | M, Mo không có | chưa làm | - |
| Chữ nảy khi đúng (mock) | Có | Mo chưa có | thiếu so với mock | - |

### 2.5 Server và API
| Tình huống | Kỳ vọng | Code hiện tại | Trạng thái | Ý tưởng test |
|---|---|---|---|---|
| Chưa đăng nhập | Web vào màn chào; app mời đăng nhập (AC9) | A: `JwtAuthGuard` ok; Mo chơi không cần đăng nhập | ok (A) / chưa làm (Mo) | đã có 401 |
| Offline | Báo rõ, cho thử lại | M, Mo chơi offline; W "Không tải được ván chơi" | ok; app mới sẽ mất chơi offline (câu hỏi 7) | Tắt mạng |
| **Gửi kết quả lỗi** | Giữ ván, gửi lại cùng `roundId` | `rr.tsx:44-60`: "Thử lại" gọi `load()`, chia ván mới, **kết quả và XP mất** | **LỖI** (W) | Cho `complete` trả 500 một lần |
| Mạng chậm, API ngủ (Render) | Có timeout, báo đang chờ | `lib/games/client.ts` và proxy không đặt timeout; chỉ có "Đang chia từ…" | thiếu | Trễ 60 s |
| Phiên hết hạn giữa ván | Đăng nhập lại, không mất kết quả | 401 đẩy về màn chào (`client.ts:18`), ván mất | thiếu (W) | Xóa cookie trước `complete` |
| Không thấy ván, ván người khác | 404, client chia ván mới | `svc:74`; W báo "Kiểm tra mạng" (sai nguyên nhân) | ok (A) / thông báo sai (W) | đã có 404 |
| Ván để nhiều ngày rồi nộp | Hết hạn hoặc tính ngày chia | Không kiểm tuổi ván | thiếu (nhỏ) | Nộp ván cũ 3 ngày |
| Trần XP ngày | Tối đa 20/ngày | **Ngày tính theo `tzOffsetMinutes` do client gửi** (`svc:77`, `classic-api.ts:20`). Đo: 10 ván cùng múi giờ được 20 XP; đổi offset mỗi phút, 60 ván trong 60 phút được **300 XP** | **LỖI** (A, chung mọi game dùng đường này) | Hai `complete` khác offset, tổng vẫn ≤ 20 |
| Gian lận: nộp mà không chơi | Chấp nhận rủi ro, có trần | Đáp án gửi xuống client; `durationMs` do client gửi, server không so với giờ chia | đã biết (spec); trần cần sửa như trên | Nộp ngay sau khi chia |
| `foundWords` trùng, từ lạ | Đếm một, bỏ từ lạ | `Set` (`svc:111`) | ok | đã có |
| Giới hạn tần suất | Theo người dùng | `ThrottlerGuard` 120/phút theo IP, không thấy `trust proxy`; sau proxy Vercel/Render nhiều người có thể chung một hạn. **Chưa kiểm trên môi trường chạy** | rủi ro (cả API) | Xem IP thật trong log |
| **Client cũ, hợp đồng mới** | Vẫn chơi được (tình huống 5 của spec) | Yêu cầu tương thích, **phản hồi thì không**: `grid.words` đổi từ `string[]` sang mảng object. Tab web cũ vẽ `{w}` (`wg.tsx:58`) sẽ lỗi React; web mới gọi API cũ cũng hỏng | rủi ro hợp đồng | Chạy client cũ với fixture mới |
| Client cũ gửi `{game:"wordsearch"}` | Mức Dễ, trộn | A bỏ qua trường lạ; `level` chưa có | chưa làm | e2e |
| `GET /games/topics` | Cần đăng nhập, đếm từ đã xuất bản | Chưa có. Hợp đồng đếm mọi độ dài, nên số có thể lớn hơn số chơi được ở Dễ | chưa làm | e2e |
| 409 chưa đủ từ | Thông báo đúng | `client.ts` `startErrorText` | ok | - |

### 2.6 Hiển thị và giác quan
| Tình huống | Kỳ vọng | M | Mo | W | Ý tưởng test |
|---|---|---|---|---|---|
| Máy rộng 320 | Ô ≥ 24 px ([WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)) | ok | Tính được: ô 34,5 (Dễ), 27,6 (Khó): đạt 24, dưới mức 44 khuyến nghị | 8x8 ok; chưa chạy 10x10 | Render 320 |
| Màn thấp, mức Khó | Thấy bảng và đề cùng lúc | Bảng tối đa 52vh | Bảng 343 + 4 hàng thẻ: phải cuộn trên máy cỡ iPhone SE (**ước tính**) | - | Thử máy |
| Cỡ chữ hệ thống lớn | Không vỡ | `px` cố định cho phần chữ phụ | Chữ ô khóa cỡ (tốt); thẻ co giãn, hai cột có thể rất cao; **chưa thử** | - | fontScale 2 |
| Chế độ tối | Theo hệ thống | ok | Chỉ sáng (`app.json` `userInterfaceStyle: light`), theo cả app | Chỉ sáng | - |
| Giảm chuyển động (AC8) | Không nảy, nhấp nháy | ok (`mock:66`) | ok (`board.tsx:54`); chưa đọc cài đặt chuyển động của app | ok (`games.css:63`) | Mock `isReduceMotionEnabled` |
| Mù màu | Không chỉ dựa vào màu | Thẻ đổi thành từ + 🔊; không biết vệt nào của từ nào | Như M; màu từ thứ ba `#ffd65c` gần giống vệt đang chọn `#ffc21a` | Ô tím + chữ gạch | Giả lập deuteranopia |
| Tắt âm thanh | Theo cài đặt app | Không có nút | Không có nút, luôn đọc (`ws.tsx:80`). Web có `soundEnabled` nên bản web mới phải tôn trọng | Không có âm thanh | Tắt tiếng, `speak` không được gọi |
| iOS để im lặng | Người dùng biết vì sao không nghe | - | **Không phát tiếng** ([tài liệu expo-speech](https://docs.expo.dev/versions/v58.0.0/sdk/speech/)), không có lời nhắc | - | Thử iPhone |
| Máy không có giọng tiếng Anh, TTS lỗi | Không vỡ | `try/catch` | Không xử lý, chỉ im; **chưa thử** | - | - |
| Chạm nhiều thẻ liên tiếp | Đọc từ mới nhất | `cancel()` trước khi đọc | **LỖI nhỏ**: `Speech.speak` xếp hàng, không `stop()` trước (`ws.tsx:25`) | - | Kiểm thứ tự gọi |
| Chủ đề mới chưa có tên tiếng Việt | Test chặn | - | Hiện khóa tiếng Anh (`ws.tsx:115`) | - | đã có `topics.test.ts` |

## 3. Phát hiện, xếp theo mức độ

Đánh dấu cách kiểm: **[chạy]** đã chạy script/test, **[code]** đọc code, **[tài liệu]** đọc tài liệu thư viện.

| # | Mức | Phát hiện | Bằng chứng | Hướng sửa |
|---|---|---|---|---|
| P1 | Cao | Trần 20 XP/ngày vượt được bằng cách đổi `tzOffsetMinutes`: 300 XP trong 60 phút giả lập | [chạy] `GamesService` + `MemoryGamesStore`, đồng hồ giả; `svc:77` | Server giữ múi giờ (lưu theo người dùng, hoặc cố định UTC+7) |
| P2 | Cao | Bảng sinh ra chữ tục: theo hướng đọc 8,7% (Dễ), 19,8% (Vừa), 32,8% (Khó) số ván | [chạy] 20.000 ván/mức | Thêm danh sách cấm trong shared, dựng lại bảng khi trúng (kiểm cả 8 hướng) |
| P3 | Vừa | Prototype lặp từ dù chủ đề còn từ khác (body Dễ 49% so với 0% có thể đạt); M cùng cách làm | [chạy] 500 ván liên tiếp; `lib.ts:32` | `seen` giữ thứ tự, ưu tiên từ lâu chưa gặp nhất |
| P4 | Vừa | Kế hoạch TT02 "`pickWords` lấy 3x rồi cắt" làm mất ưu tiên từ mới, vì `pickWords` xáo lại kết quả. Lặp từ ván trước: food 8 từ 33%, feelings 8 từ 13%, daily 5 từ 20%; lấy đúng số thì 0% | [chạy] 3000 ván; `core/words.ts` dòng `return shuffle(chosen, rng)` | Lọc lồng nhau **trong lúc** chọn, hoặc giữ thứ tự ưu tiên rồi mới xáo |
| P5 | Vừa | Hợp đồng đổi kiểu `grid.words`: client cũ hỏng, trái với "web hoặc app cũ vẫn chơi" | [code] `wg.tsx:58`, `tim-tu-api-contract.yaml` | Giữ `words: string[]`, thêm trường mới (vd. `clues`), hoặc chấp nhận và yêu cầu tải lại |
| P6 | Vừa | Web mất kết quả và XP khi gửi `complete` lỗi: "Thử lại" chia ván mới | [code] `rr.tsx:44-60` | Giữ body, gửi lại cùng `roundId` (server đã chịu được gửi hai lần). Sửa luôn trong TT03 |
| P7 | Vừa | TalkBack không chơi được (prototype) vì `onAccessibilityTap` chỉ có iOS | [tài liệu] RN; `board.tsx:170` | `accessibilityActions` + `onAccessibilityAction` |
| P8 | Vừa | Screen reader không nghe được đề ở mức Dễ (từ tiếng Anh) và Vừa (chữ đầu) | [code] `ws.tsx:178`, `mock:190` | Ghép `clueFor` vào nhãn |
| P9 | Vừa | Chạm hơi lệch qua ô bên bị hiểu là kéo; hỏng cách chạm hai đầu ở ô 28 đến 35 pt | [code] `board.tsx:103`, `mock:226` | Chỉ coi là kéo khi đi quá khoảng nửa ô tính theo điểm ảnh |
| P10 | Vừa | Back Android hoặc ✕ giữa ván mất ván không hỏi | [code] không có `BackHandler` | Hỏi xác nhận; Back về màn chọn |
| P11 | Thấp | Colors + Khó chỉ có 6 từ trong khi nhãn ghi 8 | [chạy] | Nhãn theo số thật, hoặc thêm từ màu (red, yellow, orange, purple, gray) |
| P12 | Thấp | Khoanh lại từ đã tìm báo "không có trong danh sách" | [code] `ws.tsx:75-77`, `mock:164` | Thông báo "Từ này tìm rồi" |
| P13 | Thấp | Gợi ý và từ tìm được thứ ba trùng màu với vệt đang chọn | [code] `board.tsx:10,65,160` | Viền riêng cho gợi ý, đổi màu thứ ba |
| P14 | Thấp | Chữ đang chọn còn kẹt trên dải khi thao tác bị hệ thống cắt | [code] `ws.tsx:162`, `mock:234` | Đặt lại ghi chú |
| P15 | Thấp | Phát âm xếp hàng, không có nút tắt, iOS im lặng thì không nghe | [tài liệu] expo-speech; `ws.tsx:25` | `stop()` trước `speak`, theo cài đặt âm thanh, nhắc bỏ im lặng |
| P16 | Thấp | Mock mất focus bàn phím sau mỗi từ đúng; đừng chép cách render này sang web (AC8) | [code] `mock:165,206` | Web dùng roving tabindex + mũi tên |

## 4. Câu hỏi sản phẩm cho chủ dự án

1. **Trần XP theo ngày của ai?** Đề xuất: cố định giờ Việt Nam (UTC+7) ở server, giống AC-V5 trong `spec.md`.
2. **Chữ tục:** có chặn cả chuỗi tiếng Việt không dấu không? Đề xuất: chặn hết danh sách tiếng Anh; tiếng Việt chỉ chặn vài chuỗi 3 chữ trở lên rõ nghĩa, tránh chuỗi 2 chữ (chặn sẽ loại quá nhiều bảng).
3. **Chủ đề thiếu từ (colors):** đề xuất bổ sung nội dung cho đủ 8 từ, đồng thời nhãn hiện số thật.
4. **Cách đếm sao:** theo số từ được gợi ý hay số lần bấm? Đề xuất: số từ (như hiện tại), đổi chữ thành "gợi ý n từ".
5. **Gợi ý cho từ nào:** đề xuất cho chạm thẻ chưa tìm để xin gợi ý đúng từ đó; nút chung giữ nguyên.
6. **Tạm dừng và đồng hồ:** đề xuất không làm nút tạm dừng; đồng hồ tự dừng khi app vào nền; cân nhắc ẩn đồng hồ trong lúc chơi, chỉ hiện ở kết quả.
7. **Offline trên app:** khi nối API thì prototype hết chơi offline. Đề xuất: bản đầu yêu cầu mạng (AC9 đã yêu cầu đăng nhập).
8. **Nghe phát âm khi đang tìm (mức Dễ):** đề xuất chạm thẻ từ chưa tìm thì đọc phát âm (chỉ mức Dễ), để nối âm với chữ ngay khi đang tìm.
9. **Hợp đồng `grid.words` (P5):** đề xuất thêm trường mới thay vì đổi kiểu, vì hợp đồng chưa chốt nên sửa bây giờ rẻ nhất.

## 5. Chưa kiểm chứng được
- Mọi hành vi trên thiết bị thật: kéo trong ScrollView, hai ngón, VoiceOver, TalkBack, cỡ chữ lớn, app vào nền, phát âm khi im lặng.
- Mock trong trình duyệt (chỉ đọc code).
- Cấu hình proxy thật ảnh hưởng giới hạn tần suất; độ trễ cold start.
- Trải nghiệm trực tiếp các app gốc (chỉ đọc trang giới thiệu, có cả nhận xét người dùng).
