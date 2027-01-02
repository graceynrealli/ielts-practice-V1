# Đặc tả màn hình chi tiết: app mobile (6.5.x)

| Mục | Nội dung |
|---|---|
| Phiên bản | 1.0 |
| Ngày | 02/01/2027 |
| Căn cứ | Mã nguồn `apps/mobile` trên `main` tại PR #224; ID và quy ước theo `docs/requirements/srs-mobile.md`; cấu trúc theo mục 6.5.x (A đến F) của template SRS mobile |
| Nguyên tắc | Mã nguồn là nguồn đúng. Chữ trong ngoặc kép là nguyên văn trên màn hình. Điều chưa biết ghi `[TBD]` |

**Tình trạng kiểm trên thiết bị thật.** Đặc tả này viết từ mã nguồn; **không mục nào dưới đây được kiểm chứng trên thiết bị thật**. Repo chỉ ghi:

- Bắn chữ (`SCR-M13`) đã chơi thử trên một iPhone bằng Expo Go, đời máy chưa ghi; bản sửa màn nháy, thẻ mất tim và chữ rút gọn chưa được xác nhận trên máy (`docs/planning/features/FEAT-021-game-ban-chu/spec.md`, mục 10). Bản spike hạt Skia đã thử trên iPhone (`00-yeu-cau.md`, `docs/adr/0005-mobile-game-rendering.md`). Toàn bộ checklist "iPhone (Expo Go)" trong `acceptance.md` của FEAT-021 còn chưa đánh dấu.
- `docs/testflight.md`: chưa ai chạy thử các bước TestFlight; đăng nhập Google chưa thử trên iPhone thật.
- Android chưa thử trên máy thật.

## Bảng chỉ mục

| Mục | Screen ID | Màn hình | Route | Kiểu | Khách dùng được | FR | Phần |
|---|---|---|---|---|---|---|---|
| 6.5.1 | SCR-M01 | Trang chủ | `/(tabs)` | Tab Root | Có | FR-01..04, 06 | A–F |
| 6.5.2 | SCR-M02 | Lộ trình | `/(tabs)/roadmap` | Tab Root | Có | FR-01..04 | A–F |
| 6.5.3 | SCR-M03 | Game | `/(tabs)/games` | Tab Root | Chỉ thấy lời mời đăng nhập | FR-100..115 | A, C, E |
| 6.5.4 | SCR-M04 | Của tôi | `/(tabs)/me` | Tab Root | Có | FR-40..48, 51, 55, 56 | A–F |
| 6.5.5 | SCR-M05 | Lý thuyết bài học | `/lessons/[slug]` | Push | Có | FR-20..39a | A–F |
| 6.5.6 | SCR-M06 | Chọn mức | `/lessons/[slug]/practice` | Push | Có | FR-20..39a | A, C, E |
| 6.5.7 | SCR-M07 | Luyện tập và kết quả | `/lessons/[slug]/practice/[difficulty]` | Push (toàn màn hình) | Có | FR-20..39a | A–F |
| 6.5.8 | SCR-M08 | Bộ từ | `/course/[deckId]` | Push | Có | FR-90..92 | A, C, E |
| 6.5.9 | SCR-M09 | Bài từ vựng | `/course/lessons/[lessonId]` | Push | Có (không XP) | FR-90..92 | A–F |
| 6.5.10 | SCR-M10 | Lật thẻ | `/games/memory` | Push | Không | FR-100..107 | A–F |
| 6.5.11 | SCR-M11 | Ghép chữ | `/games/ghep-chu` | Push | Không | FR-100..107 | A–F |
| 6.5.12 | SCR-M12 | Tìm từ | `/games/tim-tu` | Push | Không | FR-100..107 | A–F |
| 6.5.13 | SCR-M13 | Bắn chữ | `/games/ban-chu` | Push (chỉ có lối vào trên iOS) | Không | FR-100..107 | A–F |
| 6.5.14 | SCR-M14 | Đấu Lật thẻ | `/games/memory-duel` | Push | Không | FR-110..115 | A–F |
| 6.5.15 | SCR-M15 | Đấu Ghép chữ | `/games/ghep-chu-duel` | Push | Không | FR-110..115 | A–F |
| 6.5.16 | SCR-M16 | Đấu Tìm từ | `/games/tim-tu-duel` | Push | Không | FR-110..115 | A–F |
| 6.5.17 | SCR-M17 | Bảng IPA | `/phat-am` | Push | Có | FR-120..122 | A–F |
| 6.5.18 | SCR-M18 | Nguồn dữ liệu | `/data-sources` | Push | Có | [TBD] | A, C, E |

## Quy ước chung (chỉ ghi phần khác ở từng màn)

- **Design Mode:** `STRICT` cho mọi màn (mô tả đúng giao diện đã code).
- **Deep link:** scheme `ielts://` (`app.json`); Expo Router ánh xạ đường dẫn thành link. Chưa thử trên máy `[ASSUMPTION]`.
- **Khung:** Stack ẩn header mặc định; màn nào cần thì tự bật. 4 tab "Trang chủ", "Lộ trình", "Game", "Của tôi"; thanh tab nổi, cao 68 (tăng theo cỡ chữ), cách mép bên 14, cách đáy inset+8, bo 30; nhãn 11pt, `maxFontSizeMultiplier` 1.3, một dòng, tự co. Header tab (trừ Trang chủ): "IELTS Practice", chip "⭐ N XP" và "🔥 N" (chuỗi ẩn khi bằng 0, đang tải hoặc lỗi).
- **Màn khởi động:** nền trống đến khi phông Nunito sẵn sàng; chỉ chế độ sáng, khoá dọc; không hỗ trợ tablet (`supportsTablet: false`).
- **Trạng thái dùng chung:** `LoadingView` (mặc định "Đang tải..."), `MessageView`, `ErrorView` (linh vật lo lắng, nút "Thử lại"). Không màn nào có pull-to-refresh.
- **Vùng chạm:** tối thiểu 44, trong game 56 (`theme.ts`).
- **Cỡ chữ hệ thống:** theo cỡ chữ máy, trừ chỗ ghi `allowFontScaling false` (chữ ô game, bảng Tìm từ, toàn bộ Bắn chữ, nhãn hình miệng IPA).
- **Âm thanh, rung:** không có file hiệu ứng âm thanh; không dùng `expo-haptics`. Chỉ có đọc từ (`expo-speech`), file mp3 âm IPA (`expo-audio`) và `Vibration` ở Lật thẻ, Bắn chữ. Không có màn cài đặt để tắt.
- **Khác web:** không có màn chào/cổng đăng nhập, không có Cài đặt (âm thanh, mục tiêu ngày), không có hiệu ứng âm thanh, không có trang con của "Của tôi", trang quyền riêng tư, quản trị.

---

## MOD-01. Trang chủ và lộ trình

### 6.5.1. Đặc tả màn hình: `SCR-M01` — Trang chủ

#### A. Screen Info, Design Mode & Visual Hierarchy
- **Screen ID / Kiểu:** `SCR-M01` · Tab Root · STRICT
- **Quyền:** ROLE-01, ROLE-02 · **FR:** FR-01..04, 06 · **Deep link:** `ielts://`
- **Vào → Ra:** mở app (`/` chuyển sang `/(tabs)`) → M05 hoặc M08/M09 (thẻ học tiếp), M17, M03, M04.
- **Primary Action:** "Học tiếp" / "Bắt đầu học".
- **Above-the-fold:** lời chào và chuỗi ngày; XP và linh vật; bài học tiếp.

#### B. Layout
- **Top App Bar:** header tab bị ẩn; màn tự vẽ "IELTS Practice" và chuỗi ngày. Safe area trên, trái, phải.
- **Main (cuộn):** thương hiệu → lời chào → thẻ nổi bật (XP, linh vật 168) → thẻ học tiếp → link khách → "Luyện thêm".
- **Bottom:** thanh tab.

#### C. UI Components
| ID | Thành phần & Loại | Vị trí | Label / Hint | Nguồn | Ràng buộc | Điều kiện hiển thị & lỗi |
|---|---|---|---|---|---|---|
| CMP-M01-01 | Thương hiệu + chuỗi ngày | Đầu | "IELTS Practice", "🔥 N" | Display | | Chuỗi ẩn khi 0 |
| CMP-M01-02 | Tiêu đề chào | Đầu | "Chào bạn" (đang kiểm tra), "Chào bạn mới" (khách), "Chào, {tên}" | System-generated | | |
| CMP-M01-03 | Chip XP, linh vật | Thẻ nổi bật | "⭐ N XP" | Display | | Lỗi XP: ẩn chip |
| CMP-M01-04 | Thẻ học tiếp | Giữa | "Vừa học" / "Bài đầu tiên" · lộ trình + trình độ; nút "Học tiếp" / "Bắt đầu học"; dòng "Cũng đang học · …" | Display | | Bài từ vựng: "Bài {n} · xong {done}/{total} bài". Hết bài: "Bạn đã học hết các bài hiện có!" |
| CMP-M01-05 | Link | Dưới thẻ | "Đăng nhập để lưu tiến độ" | Display | | Chỉ khách |
| CMP-M01-06 | 2 ô "Luyện thêm" | Dưới | "Phát âm" / "Nghe mẫu từng âm"; "Game" / "Chơi để nhớ từ" | Display | | |

#### D. Sample Data
| Trạng thái | Lời chào | Thẻ học tiếp |
|---|---|---|
| Khách mới (rỗng, XP 0) | "Chào bạn mới" | "Bài đầu tiên" · "Bài 01: Động từ to be (am, is, are)" (A1) |
| Đang học từ vựng | "Chào, Lan" | "Từ vựng A1" · "Bài 1 · xong 0/92 bài" |
| Giá trị dài | "Chào, Nguyễn Thị Minh Khuê" | "Bài 22: Quá khứ đơn: động từ bất quy tắc, phủ định và câu hỏi" |
| Biên: hết bài | "Chào, Lan" | "Bạn đã học hết các bài hiện có!" |

#### E. UI States
- **Default:** như B.
- **Loading:** "Đang tải tiến độ..." trong thẻ.
- **Empty:** khách chưa học thấy bài đầu tiên.
- **Error / Offline:** "Không tải được tiến độ." + "Thử lại" (khi lộ trình ngữ pháp tải lỗi).
- **Success:** [N/A]. Nội dung tải lại khi màn được focus.
- **No Permission:** khách có thêm CMP-M01-05.

#### F. Gestures, Keyboard, Safe Area
- **Gestures:** cuộn dọc. **Bàn phím:** [N/A].
- **Safe area / màn nhỏ:** cuộn được; chừa chỗ cho thanh tab nổi. Tablet [N/A].
- **iOS / Android:** không có nhánh riêng. **Giảm chuyển động / âm / rung:** linh vật [TBD]; không âm, không rung.
- **Khác web:** không bị chặn bởi màn chào đăng nhập.

### 6.5.2. Đặc tả màn hình: `SCR-M02` — Lộ trình

#### A. Screen Info
- `SCR-M02` · Tab Root · STRICT · ROLE-01, 02 · FR-01..04 (từ vựng FR-90) · `ielts://roadmap` `[ASSUMPTION]`
- **Vào → Ra:** tab, link "Lộ trình" → M05, M08, M17.
- **Primary Action:** "Học tiếp: {tên bài}".
- **Above-the-fold:** tab lộ trình; lối vào phát âm; bài đang học.

#### B. Layout
- **Top:** header tab. **Main:** tab "IELTS" / "CEFR" / "Ngữ pháp" (mặc định "Ngữ pháp") → thẻ "🔊 Phát âm" → đường học hoặc danh sách bộ từ (cuộn) → gợi ý cuối. Safe area trái, phải. **Bottom:** thanh tab.

#### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-M02-01 | Tab lộ trình | Đầu | "IELTS", "CEFR", "Ngữ pháp" | Input | Chọn một | |
| CMP-M02-02 | Thẻ phát âm | Đầu danh sách | "🔊 Phát âm" / "Bảng IPA: nghe 41 âm và xem cách đặt miệng" | Display | a11y "Phát âm, bảng IPA" | |
| CMP-M02-03 | Nút học tiếp | Đầu đường học | "Học tiếp: {tên}" | Display | | Hết bài: "Bạn đã học hết các bài hiện có!" |
| CMP-M02-04 | Nhóm trình độ | Thân | "A1 · Căn bản", "A2 · Sơ cấp", "B1 · Trung cấp", "B2 · Trung cấp cao", "C1 · Cao cấp", "C2 · Thành thạo"; "x/y bài hoàn thành" / "N bài" / "Đang soạn" | Display | | |
| CMP-M02-05 | Nút bài (đường uốn) | Thân | ✓ / ▶ + "HỌC TIẾP" hoặc "BẮT ĐẦU" / ổ khoá; "Cao nhất: N%"; "★ Mức Khó" | Display | Ổ khoá chỉ là hình: **vẫn bấm được** | a11y "Bài: …" |
| CMP-M02-06 | Thẻ bộ từ | Tab CEFR | huy hiệu trình độ, tên, "{n} thẻ · {m} bài" | Display | Thay đường học khi có bộ từ | |
| CMP-M02-07 | Gợi ý | Cuối | "Chọn một bài để bắt đầu học." | Display | Luôn hiện, kể cả khi lỗi hoặc đang xem bộ từ | |

#### D. Sample Data
| Loại | Tên | Trạng thái |
|---|---|---|
| Bài | "Bài 01: Động từ to be (am, is, are)" | đã xong, "Cao nhất: 100%" |
| Bài | "Bài 22: Quá khứ đơn: động từ bất quy tắc, phủ định và câu hỏi" (dài) | đang học |
| Bài | "Bài 40: Thức giả định và đảo ngữ điều kiện (Should, Were, Had)" | chưa học |
| Bộ từ | "Từ vựng cơ bản A1", "1092 thẻ · 92 bài" | |
| Rỗng | "{tên lộ trình}: đang soạn" | "Bài học của phần này sắp có." |

#### E. UI States
- **Default:** đường học. **Loading:** "Đang tải lộ trình...". **Empty:** như D. **Error:** "Không tải được lộ trình." + "Thử lại". Tiến độ lỗi: mọi nút ở trạng thái chưa học, vẫn bấm được. **Success:** [N/A]. **No Permission:** khách dùng đầy đủ.

#### F. Gestures, Keyboard, Safe Area
- Cuộn dọc; không vuốt đổi tab lộ trình. Không bàn phím. Độ lệch đường uốn tự thu theo bề rộng màn. Không có nhánh iOS/Android. Không âm, không rung.
- **Khác web:** giao diện khoá học từ vựng mới (FEAT-035) và bộ A1 gộp (FR-95) trên web chưa có ở app.

### 6.5.3. Đặc tả màn hình: `SCR-M03` — Game

#### A. Screen Info
- `SCR-M03` · Tab Root · STRICT · Nội dung chơi chỉ ROLE-02; ROLE-01 thấy lời mời đăng nhập · FR-100..115 · `ielts://games`
- **Vào → Ra:** tab, ô "Game" ở M01 → M10, M11, M12, M13. Đấu online vào từ màn bắt đầu của từng game.
- **Primary Action:** "Chơi {game}". **Above-the-fold:** "Game từ vựng"; thẻ Lật thẻ; thẻ Ghép chữ.

#### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-M03-01 | Tiêu đề | Đầu | "Game từ vựng" | Display | | |
| CMP-M03-02 | Thẻ Lật thẻ | 1 | "🃏 Lật thẻ", "Lật từng đôi thẻ, ghép từ tiếng Anh với nghĩa tiếng Việt trong 120 giây.", "Chơi Lật thẻ" | Display | | Đã đăng nhập |
| CMP-M03-03 | Thẻ Ghép chữ | 2 | "🌱 Ghép chữ", "Đọc nghĩa, ghép từng chữ cái thành từ tiếng Anh và trồng cả khu vườn.", "Chơi Ghép chữ" | Display | | Đã đăng nhập |
| CMP-M03-04 | Thẻ Tìm từ | 3 | "🔎 Tìm từ", "Đọc nghĩa tiếng Việt, khoanh từ tiếng Anh trong bảng chữ.", "Chơi Tìm từ" | Display | | Đã đăng nhập |
| CMP-M03-05 | Thẻ Bắn chữ | 4 | "🎯 Bắn chữ", "Bắn vào từ tiếng Anh đúng nghĩa trước khi bóng chạm vạch.", "Chơi Bắn chữ" | Display | Chỉ iOS (`BAN_CHU.mobilePlatforms`) | Đã đăng nhập |
| CMP-M03-06 | Khối đăng nhập | Thay các thẻ | "Đăng nhập để chơi và nhận XP." + khối tài khoản (CMP-M04-02) | Display | | Khách |

#### E. UI States
- **Default:** 3 thẻ (Android) hoặc 4 thẻ (iOS). **Loading:** không có; màn không chờ khôi phục phiên nên người đã đăng nhập có thể thấy thoáng giao diện khách. **Empty / Error:** [N/A] (nội dung tĩnh). **No Permission:** CMP-M03-06.
- **Khác web:** web có trang game riêng với lối vào đấu; chi tiết khác biệt [TBD].

## MOD-03/04. Của tôi

### 6.5.4. Đặc tả màn hình: `SCR-M04` — Của tôi

#### A. Screen Info
- `SCR-M04` · Tab Root · STRICT · ROLE-01, 02 · FR-40..48, 51, 55, 56 · `ielts://me` `[ASSUMPTION]`
- **Vào → Ra:** tab, link ở M01 → M05 (học tiếp, lịch sử), M18, trang đăng nhập Google.
- **Primary Action:** khách "Đăng nhập bằng Google"; đã đăng nhập "Học tiếp".
- **Above-the-fold:** "Của tôi"; tài khoản; 3 số liệu.

#### B. Layout
- **Top:** header tab. **Main (cuộn):** tiêu đề → ghi chú khách → tài khoản → 3 ô số → "Điểm XP" → "Tuần này" → "Học tiếp" → "Tiến độ theo trình độ" → "Lịch sử làm bài" → "Nguồn dữ liệu". **Bottom:** thanh tab.

#### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-M04-01 | Ghi chú khách | Đầu | "Bạn đang học với tư cách khách: tiến độ lưu trên máy này. Đăng nhập để lưu và đồng bộ." | Display | | Khách |
| CMP-M04-02 | Khối tài khoản | Đầu | Khách: "Đăng nhập để lưu tiến độ trên mọi thiết bị.", "Đăng nhập bằng Google" / "Đang đăng nhập..."; "Đăng nhập thử" (bản dev bật mock). Đã đăng nhập: "Xin chào, {tên}", email, "Đăng xuất" / "Đang đăng xuất..." | Input | | "Đang kiểm tra tài khoản..." |
| CMP-M04-03 | Thông báo gộp | Tài khoản | "Đã gộp tiến độ của bạn: {n} bài." + tuỳ chọn " {k} bài bị bỏ qua.", " Bạn nhận +X XP." hoặc " XP do máy chủ tính: +X XP (trên máy hiện Y XP)."; nút "Đã hiểu" | System-generated | | Sau khi gộp |
| CMP-M04-04 | Kết quả chờ gửi | Tài khoản | "Còn {n} kết quả chưa gửi lên máy chủ." + "Thử gửi lại" | System-generated | | n > 0 |
| CMP-M04-05 | 3 ô số | Thân | "ngày liên tiếp", "bài đã xong", "điểm cao nhất" | Display | Rỗng: "–" | "Bài đã xong" chỉ tính lộ trình Ngữ pháp |
| CMP-M04-06 | XP | Thân | "Điểm XP"; ô Dễ / Vừa / Khó / Game | Display | | "Chưa có dữ liệu XP."; "Hoàn thành một mức trong bài luyện tập để nhận XP."; khách: "XP đang lưu trên máy này. Đăng nhập để giữ XP trên mọi thiết bị." |
| CMP-M04-07 | Tuần này | Thân | "Tuần này", T2..CN | Display | | Ẩn khi lỗi |
| CMP-M04-08 | Học tiếp | Thân | "Học tiếp", tên bài, trình độ, nút "Học tiếp" / "Bắt đầu học" | Display | | |
| CMP-M04-09 | Tiến độ trình độ | Thân | "Tiến độ theo trình độ" | Display | Chỉ Ngữ pháp | |
| CMP-M04-10 | Lịch sử | Thân | "Mức X · thời điểm", "✓ Đạt" / "Chưa đạt", điểm %, "+N XP" | Display | Tối đa 20 | Rỗng: "Bạn chưa làm bài nào. Bắt đầu với bài đầu tiên." + "Bắt đầu" |
| CMP-M04-11 | Nút | Cuối | "Nguồn dữ liệu" | Input | | |

#### D. Sample Data
| Trạng thái | Chuỗi | Bài xong | Điểm cao | XP | Lịch sử |
|---|---|---|---|---|---|
| Rỗng | – | – | – | "Chưa có dữ liệu XP." | trống |
| Thường | 3 | 2 | 100% | 60 (Dễ 10, Vừa 20, Khó 30) | "Bài 01…", Mức Dễ, "✓ Đạt", 100%, "+10 XP" |
| Chưa đạt | 1 | 0 | 80% | 0 | Mức Vừa, "Chưa đạt" |
| Dài / biên | 365 | 40 | 100% | [TBD] | 20 dòng, tên bài 60 ký tự |

#### E. UI States
- **Default:** như B. **Loading:** "Đang tải {điểm XP / tiến độ / lịch sử làm bài}..." theo từng khối. **Empty:** "–" và dòng rỗng. **Error / Offline:** "Không tải được {…}." + thử lại theo khối; đăng nhập: "Đăng nhập không thành công. Hãy thử lại.", "Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại.", "Đang chuẩn bị đăng nhập, hãy thử lại sau giây lát.", chưa cấu hình: "Chưa cấu hình đăng nhập Google (dành cho người phát triển): …"; đăng xuất: "Không đăng xuất được. Hãy kiểm tra mạng rồi thử lại. Dữ liệu của bạn vẫn được giữ."
- **Success:** gộp tiến độ (CMP-M04-03). **Dialog đăng xuất:** "Còn kết quả chưa lưu" / "Còn {count} kết quả chưa lưu lên máy chủ. Đăng xuất sẽ mất chúng." / "Ở lại", "Vẫn đăng xuất". **No Permission:** khách thấy số liệu trên máy.

#### F. Gestures, Keyboard, Safe Area
- Cuộn dọc; không bàn phím. Đăng xuất xoá dữ liệu trên máy và token. Hàng đợi tự gửi lại khi app trở lại trước hoặc có mạng.
- **iOS / Android:** client ID Google riêng; Expo Go không đăng nhập Google được. Không âm, không rung.
- **Khác web:** không có trang con lịch sử / tiến độ / XP, không có Cài đặt.

## MOD-02. Bài học và luyện tập

### 6.5.5. Đặc tả màn hình: `SCR-M05` — Lý thuyết bài học

#### A. Screen Info
- `SCR-M05` · Push · STRICT · ROLE-01, 02 · FR-20..39a · `ielts://lessons/{slug}`
- **Vào (slug) → Ra:** M01, M02, M04, kết quả "Bài tiếp theo" → M06, M02.
- **Primary Action:** "Tiếp theo →" / "Luyện tập".
- **Above-the-fold:** tên bài; "Phần i/n: {tiêu đề}"; nội dung phần.

#### B. Layout
- **Top:** header "Bài học", back "Lộ trình". **Main:** linh vật + tên → thanh "Tiến độ bài học" → chấm bước → nhãn phần → nội dung (cuộn). **Bottom:** "← Quay lại" và nút tiếp. Safe area trái, phải, dưới.

#### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-M05-01 | Thanh tiến độ, chấm bước | Đầu | a11y "Phần i: {tiêu đề}, đã xem / đang xem / chưa xem" | System-generated | | |
| CMP-M05-02 | Nội dung: chữ, ví dụ (en/vi/ghi chú), bảng, phát âm, hộp "Mẹo" / "Lưu ý" | Thân | | Display | Bảng cuộn ngang, cột 120, a11y "Bảng, vuốt ngang để xem thêm" | Phần phát âm chỉ có chữ, không nghe được |
| CMP-M05-03 | Bước luyện tập | Bước cuối | "Sẵn sàng làm bài tập?" / "Chọn mức Dễ, Vừa hoặc Khó. Mỗi câu có đồng hồ. Đúng hết các câu của mức là đạt." | Display | | Bài có bài tập |
| CMP-M05-04 | Nút lùi | Dưới | "← Quay lại" | Input | Tắt ở bước đầu | |
| CMP-M05-05 | Nút tiến | Dưới | "Tiếp theo →" / "Luyện tập" / "Về lộ trình" | Input | | |

#### D. Sample Data (bài `a1-01-dong-tu-to-be`)
| Loại | Nội dung |
|---|---|
| Tiêu đề | "To be là động từ “là, thì, ở” của tiếng Anh" |
| Ví dụ | "I am a student." / "Tôi là sinh viên." / "nghề nghiệp" |
| Bảng | "Chủ ngữ nào đi với dạng nào?" (4 cột) |
| Rỗng | ví dụ không có ghi chú: "My name is Lan." |

#### E. UI States
- **Default:** phần 1. **Loading:** "Đang tải bài...". **Empty:** "Không tìm thấy bài học.". **Error:** "Không tải được bài học." + thử lại. **Success:** [N/A]. **No Permission:** khách xem đủ.

#### F. Gestures, Keyboard, Safe Area
- Cuộn dọc, cuộn ngang bảng; **không vuốt để đổi phần**. Cử chỉ back hệ thống rời bài. Không bàn phím. iOS tự đọc nhãn phần cho VoiceOver. Không âm, không rung.
- **Khác web:** khác biệt khung xem bài [TBD].

### 6.5.6. Đặc tả màn hình: `SCR-M06` — Chọn mức

#### A. Screen Info
- `SCR-M06` · Push · STRICT · ROLE-01, 02 · FR-20..39a · `ielts://lessons/{slug}/practice`
- **Vào → Ra:** M05 → M07 (mức), M05, M02. **Primary Action:** chọn một thẻ mức. **Above-the-fold:** tên bài; thẻ Dễ; thẻ Vừa.

#### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-M06-01 | Header | Đầu | "Chọn mức", back "Bài học" | Display | | |
| CMP-M06-02 | Lời dẫn | Đầu | "Chọn mức phù hợp với bạn. Đúng hết các câu là đạt." | Display | | |
| CMP-M06-03 | Thẻ mức × 3 | Thân | "Dễ" / "Vừa" / "Khó"; "{n} câu · {m} cấp"; "tối đa +X XP" (mặc định 10/20/30); "○ Chưa làm" / "✗ Chưa đạt" / "✓ Đạt" | Input | | |
| CMP-M06-04 | Ghi chú | Cuối | "Đăng nhập để giữ tiến độ trên mọi thiết bị." | Display | | Khách |
| CMP-M06-05 | Cảnh báo | Thân | "Chưa tải được kết quả từng mức. Bạn vẫn làm bài được." | System-generated | | Tiến độ lỗi |

Dữ liệu mẫu (bài 01): Dễ "22 câu · 3 cấp", Vừa "31 câu · 4 cấp", Khó "15 câu · 3 cấp".

#### E. UI States
- **Loading:** 3 khung xương (a11y "Đang tải các mức"). **Empty:** "Bài này chưa có bài tập." + "Về bài học". **Không tìm thấy:** "Không tìm thấy bài này." + "Về lộ trình". **Error:** "Không tải được bài học.". **No Permission:** [N/A].

### 6.5.7. Đặc tả màn hình: `SCR-M07` — Luyện tập và kết quả

#### A. Screen Info
- `SCR-M07` · Push, toàn màn hình khi đã tải xong · STRICT · ROLE-01, 02 · FR-20..39a · `ielts://lessons/{slug}/practice/{easy|medium|hard}`
- **Vào → Ra:** M06 → M06, M05 (bài tiếp theo), M02.
- **Primary Action:** "Kiểm tra". **Above-the-fold:** "Cấp i/n · Câu x/y"; đồng hồ; câu hỏi.

#### B. Layout
- **Top:** header chỉ khi chưa tải xong ("Mức X" / "Luyện tập", back "Chọn mức"); sau đó hàng ✕ + tiến độ. **Main:** đồng hồ → linh vật + khung lời (tên bài tập, hướng dẫn) → câu hỏi → ô trả lời. **Bottom:** "Kiểm tra"; tấm phản hồi trượt lên. Safe area 4 cạnh.

#### C. UI Components
| ID | Thành phần | Vị trí | Label / Hint | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-M07-01 | Màn mở cấp | Giữa | "Cấp i/n", "{n} câu", "tối đa {s} giây mỗi câu" / "không tính giờ", "Đạt khi đúng hết", "Bắt đầu" | Display | | |
| CMP-M07-02 | Nút thoát | Góc trên | "✕", a11y "Thoát, chọn lại mức" | Input | **Thoát ngay, không hỏi** | |
| CMP-M07-03 | Đếm ngược | Đầu | a11y "Thời gian còn lại"; "⚠ Sắp hết giờ!" | System-generated | choice/tap 20s, fill 30s, order/fix 45s, translate 90s, open không giờ; đổi màu ở ≤10s, ≤5s | VoiceOver đọc "Còn 10 giây", "Còn 5 giây" |
| CMP-M07-04 | Chọn đáp án | Thân | | Input | Một lựa chọn; 2 cột nếu mọi đáp án ≤16 ký tự | |
| CMP-M07-05 | Ô điền | Thân | "Gõ đáp án của bạn" | Input | Không tự viết hoa, không tự sửa | |
| CMP-M07-06 | Ghép câu | Thân | "Câu của bạn", "Chạm các từ bên dưới để ghép câu", "Các từ", "Xóa hết" | Input | a11y "Bỏ từ X" | |
| CMP-M07-07 | Sửa lỗi | Thân | "Chạm vào từ sai[, rồi gõ từ đúng].", "Gõ từ đúng", "Gợi ý" | Input | | |
| CMP-M07-08 | Dịch / viết tự do | Thân | "Gõ câu tiếng Anh", "Gợi ý: …", "Gõ câu trả lời của bạn" | Input | Nhiều dòng | |
| CMP-M07-09 | Chạm từ | Thân | "Chạm vào một từ trong câu." | Input | | |
| CMP-M07-10 | Dạng chưa hỗ trợ | Thân | "Dạng bài này chưa được hỗ trợ. Bạn có thể bỏ qua câu này.", "Bỏ qua" | Display | | |
| CMP-M07-11 | Nút nộp | Dưới | "Kiểm tra" | Input | Tắt đến khi có trả lời | |
| CMP-M07-12 | Tấm phản hồi | Dưới | "Đúng rồi, giỏi quá!" / "Chưa đúng" / "Hết giờ rồi!" / "Đã nộp bài" / "Bạn tự đánh giá: đúng ý"; "Đáp án đúng: " / "Câu mẫu: ", "Tiêu chí: …", "Bài mẫu: …"; tự chấm "Câu của bạn có đúng ý với câu mẫu không?" "Đúng ý" / "Chưa đúng ý"; "Câu tiếp" / "Xong cấp này" / "Xem kết quả" / "Mình đã đối chiếu" | System-generated | Câu tự chấm phải chọn trước | |
| CMP-M07-13 | Xong cấp | Toàn màn | "Bạn đúng r/t câu" / "Đã xong cấp này.", "Sang cấp tiếp" / "Xem kết quả" | Display | | |
| CMP-M07-14 | Kết quả | Toàn màn | "Xong mức X!" / "Gần được rồi!" / "Kết quả làm lại câu sai"; "✓/✗ Mức X: Đạt / Chưa đạt (cần đúng hết)"; "+N XP" / "Đang tính XP..." / "XP sẽ cập nhật khi đồng bộ" / "Bạn đã nhận XP của mức này rồi"; "ĐÚNG", "ĐIỂM"; "Câu sai (N)" hoặc "✓ Bạn không sai câu nào." | System-generated | Đạt = 100% | |
| CMP-M07-15 | Nút sau kết quả | Cuối | "Làm lại mức này", "Làm lại câu sai", "Chọn mức khác", "Bài tiếp theo", "Về lộ trình"; ghi chú "Làm lại câu sai chỉ để ôn, không tính điểm." | Input | | |
| CMP-M07-16 | Trạng thái lưu | Dưới kết quả | "Đã lưu kết quả." / "Đã lưu trên máy. Đăng nhập để giữ tiến độ trên mọi thiết bị." / "Đã lưu trên máy, sẽ đồng bộ khi có mạng." / "Một kết quả không lưu được lên máy chủ." / "Chưa lưu được kết quả. Hãy giữ màn hình này mở rồi thử lại." + "Thử gửi lại" | System-generated | | |

#### D. Sample Data (bài 01)
| Dạng | Câu | Đáp án / biên |
|---|---|---|
| tap | "I am from Vietnam." | "am" |
| choice | "My name ___ Lan." (am, is, are) | "is" |
| fill | "I ___ from Hue." | "am"; bỏ trống khi hết giờ hiện "(trống)" |
| order | brothers, your, are, old, How | "How old are your brothers?" |
| fix | "She are a nurse." | "are" → "is" |
| translate (dài) | "Tôi là sinh viên năm hai ở Đại học Kinh tế." | "I’m a second-year student at the University of Economics." |
| open | "IELTS Speaking Part 1: Let’s talk about your hometown…" | tự so với bài mẫu |

#### E. UI States
- **Default:** màn mở cấp. **Loading:** "Đang tải bài tập...". **Empty:** "Mức này chưa có bài tập." + "Chọn mức khác"; "Bài này chưa có câu hỏi nào." + "Về lộ trình"; "Bài này chưa có bài tập.". **Không tìm thấy:** "Không tìm thấy bài học.". **Error / Offline:** "Không tải được bài tập."; lỗi lưu ở CMP-M07-16. **Success:** kết quả, pháo giấy khi đạt. **No Permission:** khách làm đủ, lưu trên máy.

#### F. Gestures, Keyboard, Safe Area
- **Gestures:** chạm. Cử chỉ back của iOS/Android **không bị chặn**, có thể mất lượt làm.
- **Bàn phím:** `KeyboardAvoidingView` padding; chạm nút khi bàn phím mở vẫn nhận; vuốt xuống ẩn (iOS tương tác, Android khi kéo); ô điền không nộp bằng phím Enter.
- **Giảm chuyển động:** bỏ trượt, nảy, rung lắc, pháo giấy; tấm phản hồi hiện thẳng. Không âm, không rung máy.
- **Khác web:** web có hiệu ứng âm thanh.

## MOD-05. Khoá từ vựng

### 6.5.8. Đặc tả màn hình: `SCR-M08` — Bộ từ

#### A. Screen Info
- `SCR-M08` · Push · STRICT · ROLE-01, 02 · FR-90..92 · `ielts://course/{deckId}`
- **Vào → Ra:** M02 (CEFR), M01 → M09. **Primary Action:** chọn bài đang mở. **Above-the-fold:** tên bộ; số thẻ, số bài; bài đầu.

#### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-M08-01 | Header | Đầu | "Bộ từ", back "Lộ trình" | Display | | |
| CMP-M08-02 | Tóm tắt | Đầu | tên, "{n} thẻ · {m} bài" | Display | | |
| CMP-M08-03 | Dòng bài | Thân | số thứ tự, tên, "{n} thẻ · ★ s/MAX", "Chưa mở" | Input | Mở tuần tự; bài khoá mờ và không bấm được | |

Dữ liệu mẫu: "Từ vựng cơ bản A1", bài 1 "Chào hỏi" (12 thẻ, mở), bài 2 "Con người" (12 thẻ, "Chưa mở").

#### E. UI States
- **Loading:** "Đang tải..." (khi tiến độ chưa có, mọi bài coi như khoá). **Error:** "Không tải được bộ từ."; "Không tải được tiến độ." (danh sách khoá hết). **Empty:** [TBD]. **Success / No Permission:** [N/A].

### 6.5.9. Đặc tả màn hình: `SCR-M09` — Bài từ vựng

#### A. Screen Info
- `SCR-M09` · Push, 3 chế độ: menu, học thẻ, bài tập · STRICT · ROLE-01, 02 · FR-90..92 · `ielts://course/lessons/{lessonId}`
- **Vào → Ra:** M08, M01 → M08. **Primary Action:** "Học thẻ". **Above-the-fold:** tên bài; thẻ "Học thẻ"; số sao.

#### B. Layout
- **Top:** header tên bài (mặc định "Bài từ vựng"), back "Bộ từ". **Main:** nội dung theo chế độ. **Bottom:** nút điều hướng của chế độ. Không có thanh tab.

#### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-M09-01 | Tóm tắt | Menu | "{bộ} · N thẻ · ★ s/M" | Display | | |
| CMP-M09-02 | Học thẻ | Menu | "Học thẻ ★", "Từ → Nghĩa" / "Nghĩa → Từ", "Học thẻ" | Input | | |
| CMP-M09-03 | Bài tập | Menu | "Bài tập", "Dễ" / "Vừa" / "Khó" (★ khi đạt) | Input | "Xem hết thẻ để mở Bài tập." | |
| CMP-M09-04 | Sắp có | Menu | "Nghe viết", "Luyện nói": "Sắp có" | Display | | |
| CMP-M09-05 | Thẻ từ | Học | "Thoát", "i / n", từ, /ipa/, "Nghe", nghĩa, loại từ, ghi chú, ví dụ | Display | Đọc en-US tốc độ 0.85 | |
| CMP-M09-06 | Điều khiển thẻ | Học | "Đã mở x/n thẻ", "Lật thẻ", "Trước", "Sau", "Hoàn tất bài" | Input | "Hoàn tất bài" khi đã mở hết | |
| CMP-M09-07 | Câu hỏi | Bài tập | '“word” có nghĩa là “m”. Đúng hay sai?', '“word” nghĩa là gì?', 'Từ nào có nghĩa “m”?', 'Viết từ tiếng Anh có nghĩa “m” (/ipa/)' | Display | | |
| CMP-M09-08 | Trả lời | Bài tập | "Đúng" / "Sai", lựa chọn, ô viết + "Kiểm tra", "Tiếp" | Input | Tối đa 80 ký tự; nộp được bằng phím return | "Đúng rồi!" / "Chưa đúng. Đáp án: X" |
| CMP-M09-09 | Kết quả | Bài tập | "Hoàn thành bài tập" / "Chưa đạt, thử lại nhé", %, "r/t câu đúng · đạt từ 80%", "Về bài học", "Làm lại" | System-generated | Đạt ≥80% | |
| CMP-M09-10 | Dòng lưu | Dưới | "Đang lưu..." / "Đã lưu trên máy. Đăng nhập để nhận XP." / "+N XP" / "Đã lưu. Phần này đã nhận XP trước đó." | System-generated | | "Chưa lưu được. Thử lại"; "Bài vừa được cập nhật. Tải lại bài" (409) |

#### D. Sample Data (bài "Chào hỏi")
| Từ | IPA | Nghĩa | Ví dụ |
|---|---|---|---|
| hello | /həˈloʊ/ | xin chào | "Hello, I am Lan." |
| goodbye | /ˌɡʊdˈbaɪ/ | tạm biệt | "Goodbye, see you tomorrow." |
| thank you (cụm) | /ˈθæŋk ju/ | cảm ơn | "Thank you for your help." |
| name | /neɪm/ | tên | "What is your name?" |

#### E. UI States
- **Default:** menu. **Loading:** "Đang tải...". **Empty:** [TBD]. **Error / Offline:** "Không tải được bài."; lưu lỗi dùng CMP-M09-10 (không đi qua hàng đợi đồng bộ). **Success:** CMP-M09-09. **No Permission:** khách học được, tiến độ lưu trên máy, không XP; việc gộp tiến độ khoá từ vựng khi đăng nhập không nằm trong `lib/merge-guest.ts` `[TBD]`.

#### F. Gestures, Keyboard, Safe Area
- Đổi thẻ và lật bằng nút; không vuốt, không hiệu ứng lật. **Bàn phím:** chỉ iOS dùng `KeyboardAvoidingView` padding. Không rung. **Khác web:** web có giao diện khoá học mới; khác biệt chi tiết [TBD].

## MOD-06. Game một người

Chung cho M10 đến M13: cần đăng nhập; XP do máy chủ chấm; cử chỉ back hệ thống chỉ bị chặn ở Bắn chữ.

### 6.5.10. Đặc tả màn hình: `SCR-M10` — Lật thẻ

#### A. Screen Info
- `SCR-M10` · Push · STRICT · ROLE-02 (route không tự chặn khách) · FR-100..107 · `ielts://games/memory`
- **Vào → Ra:** M03 → M14, M03. **Primary Action:** "▶ Oánh solo". **Above-the-fold:** "Lật thẻ"; nút chơi; nút đấu.

#### B. Layout
- **Bắt đầu:** ✕ "Đóng", linh vật, tên, "Nhìn thật nhanh, rồi lật từng đôi.", nút, nhãn thưởng, thẻ mẫu "apple" / "quả táo" / "?", "Mỗi đôi gồm một từ tiếng Anh và một nghĩa tiếng Việt.". **Chơi:** HUD, linh vật nói, lưới thẻ. **Kết quả:** sao, số liệu, XP, danh sách ôn, nút. Safe area 4 cạnh.

#### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-M10-01 | Nút chơi / đấu | Bắt đầu | "▶ Oánh solo", "⚔️ Rủ bạn so tài", "⭐ Chơi để nhận XP và sao" | Input | Bận: "Đang chia từ..." | Dòng thưởng ván đầu: "Ván đầu hôm nay: thưởng +N XP" / "Đã nhận thưởng ván đầu hôm nay" |
| CMP-M10-02 | HUD | Chơi | "❚❚" (a11y "Tạm dừng"), "Còn N giây", "Điểm N", "xN", "Bàn N", "Đã ghép N cặp" | System-generated | Ván 120 giây, cảnh báo 10 giây | |
| CMP-M10-03 | Lời linh vật | Chơi | "Nhớ vị trí nhé!", "Lật hai thẻ: một từ, một nghĩa.", "Đúng rồi!", "Đúng N cặp liền!", "Chưa khớp, nhớ chỗ nhé." | System-generated | | |
| CMP-M10-04 | Thẻ | Lưới | a11y "Thẻ úp số N", "X, đã ghép" | Input | Bàn 4, 6, 8 cặp (2/3/4 cột), xem trước 3–4 giây, tối đa 5 bàn | "Sạch bàn! +N" |
| CMP-M10-05 | Tạm dừng | Phủ | "Tạm dừng", "Chơi tiếp", "Thoát ván" | Input | Tự dừng khi app ra nền | |
| CMP-M10-06 | Kết quả | Toàn màn | "Xuất sắc!" / "Giỏi lắm!" / "Thử lại nhé!", "N trên 3 sao", "điểm", "cặp đã ghép", "chuỗi dài nhất", "Chơi ván mới", "Về danh sách game", danh sách "… cần ôn" | Display | Sao ở 8/14/20 cặp | XP: "+N XP (a/b hôm nay)", "+N XP. Hôm nay bạn đã đạt trần XP từ game.", "Ghép ít nhất N cặp để được XP.", "Ván này quá nhanh nên chưa được tính XP.", "Thưởng ván đầu ngày +N XP" |

#### D. Sample Data
| Cặp | Ghi chú |
|---|---|
| mother / mẹ | thường |
| afternoon / buổi chiều | từ dài |
| leg / cái chân (từ hông xuống) | nghĩa dài, chữ tự co |
| Biên | 0 cặp (không XP); bàn cuối |

#### E. UI States
- **Loading:** "Đang chia từ...". **Error / Offline:** "Không tải được ván chơi. Kiểm tra mạng và đăng nhập rồi thử lại."; "Không gửi được kết quả. Kiểm tra mạng rồi thử lại."; "Ván này không gửi được nên không tính XP." + "Chơi ván mới". Màn tải/lỗi **không có nút đóng**. **Empty:** [N/A]. **Success:** CMP-M10-06. **No Permission:** khách vào bằng link chỉ thấy lỗi tải.

#### F. Gestures, Keyboard, Safe Area
- Chạm để lật; không bàn phím. Vuốt back (iOS) / nút Back (Android) rời ván không hỏi.
- **Rung:** iOS chỉ rung khi lật sai; Android rung mẫu khi sai, 40ms ở sự kiện khác (trừ lật). Không âm, không đọc từ.
- **Giảm chuyển động:** thẻ đổi mặt ngay (bình thường co ngang 110ms). **Khác web:** web có âm thanh và cài đặt tắt.

### 6.5.11. Đặc tả màn hình: `SCR-M11` — Ghép chữ

#### A. Screen Info
- `SCR-M11` · Push (bản đồ, chơi, kết quả) · STRICT · ROLE-02 · FR-100..107 · `ielts://games/ghep-chu`
- **Vào → Ra:** M03 → M15, M03. **Primary Action:** "▶ Oánh solo" hoặc chọn chủ đề. **Above-the-fold:** "Ghép chữ"; kho gợi ý; nút chơi.

#### B. Layout
- **Bản đồ:** tên, "Đọc nghĩa, ghép từ, trồng cả khu vườn.", HUD gợi ý và quà, chọn số từ, nút chơi/đấu, đường chủ đề (cuộn). **Chơi:** ✕, tiến độ, khung trời, nghĩa và câu ví dụ, ô chữ, khay chữ, công cụ, vườn. **Kết quả:** sao, thống kê, danh sách từ. Safe area 4 cạnh.

#### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-M11-01 | Kho gợi ý, quà | Bản đồ | "💡 N ＋" (a11y "Kho gợi ý: N"), "🎁 Quà hôm nay: +N 💡" | Input | Bắt đầu 5, tối đa 10 | "+N 💡 quà hôm nay", "Kho gợi ý đã đầy", "Chưa nhận được quà. Bạn thử lại nhé." |
| CMP-M11-02 | Số từ, chủ đề | Bản đồ | "10/15/20 từ", "🌈 Trộn tất cả · a/b từ", đường chủ đề (sao, đã học) | Input | Chủ đề dưới 4 từ bị tắt | |
| CMP-M11-03 | HUD chơi | Chơi | ✕ "Thoát ván", "🔥 N", "💡 N" | Input | Thoát không hỏi | |
| CMP-M11-04 | Đề | Chơi | "{chủ đề} · danh từ/động từ/tính từ/trạng từ · N chữ cái", nghĩa, ví dụ có _____ | Display | | |
| CMP-M11-05 | Ô và khay chữ | Chơi | a11y "Ô i: x", "Ô trống i", "Chọn chữ x" | Input | Chạm để đặt/gỡ, không kéo; đủ ô thì tự chấm; chữ không phóng theo hệ thống | |
| CMP-M11-06 | Công cụ | Chơi | "🔊 Nghe" / "📖 Ví dụ" ("Miễn phí"), "Mở 1 chữ" ("Còn N lần" / "Phần còn lại tự ghép"), "Hết gợi ý" ("Cách lấy thêm") | Input | Tối đa 2 gợi ý/từ | |
| CMP-M11-07 | Đúng / sai | Chơi | Đúng: từ, ví dụ, "Nghe lại", "Trồng cây tiếp theo" / "Xem khu vườn". Sai: "Chưa đúng. Ô đỏ đang sai chữ.", "Giữ chữ đúng, thử lại", "Xem đáp án" ("Từ này không có XP") | System-generated | Xem đáp án sau 2 lần sai | |
| CMP-M11-08 | Tấm gợi ý (bottom sheet) | Phủ | "💡 Bạn có h/cap gợi ý", các cách nhận, "Đóng" | Display | | |
| CMP-M11-09 | Kết quả | Toàn màn | "Ghép được s/n từ · +X XP", "Gợi ý nhận thêm: +a 💡 (đang có h)", "Ôn N từ", "Ván mới", "Về bản đồ", "… · nên ôn" | Display | | "Kho gợi ý đã đầy.", "Ván này quá nhanh nên chưa được tính XP.", "Hôm nay bạn đã đạt trần XP từ game, vẫn chơi tiếp được." |

#### D. Sample Data
| Nghĩa | Từ | Chủ đề | Biên |
|---|---|---|---|
| mẹ | mother | family | 6 chữ |
| buổi chiều | afternoon | time | 9 chữ (tối đa 10) |
| cái chân (từ hông xuống) | leg | body | 3 chữ (tối thiểu) |
| Kho gợi ý | 0 / 10 | | hết / đầy |

#### E. UI States
- **Loading:** "Đang mở bản đồ...", "Đang gieo hạt...", "Đang gửi kết quả...". **Empty:** "Chưa đủ từ cho lựa chọn này. Bạn chọn chủ đề khác nhé.". **Error / Offline:** "Game đang được cập nhật. Bạn thử lại sau ít phút nhé."; "Không tải được bản đồ. Kiểm tra mạng rồi thử lại."; "Không tải được ván chơi. Kiểm tra mạng và đăng nhập rồi thử lại."; "Không gửi được kết quả…"; "Ván này không còn chơi tiếp được." + "Về bản đồ"; "Mất kết nối." + "Thử lại"; "Ván này không gửi được nên không tính XP." **Success:** CMP-M11-09, pháo giấy khi hơn 1 sao. **No Permission:** "Đăng nhập để chơi và nhận XP." + khối tài khoản + ✕.

#### F. Gestures, Keyboard, Safe Area
- Chỉ chạm; không bàn phím. Vuốt back không bị chặn. Tự đọc từ khi đúng. Không rung. Giảm chuyển động: bỏ pháo giấy. **Khác web:** không có hiệu ứng âm thanh.

### 6.5.12. Đặc tả màn hình: `SCR-M12` — Tìm từ

#### A. Screen Info
- `SCR-M12` · Push · STRICT · ROLE-02 · FR-100..107 · `ielts://games/tim-tu`
- **Vào → Ra:** M03 → M16, M03. **Primary Action:** "▶ Oánh solo". **Above-the-fold:** "Tìm từ"; chọn mức; nút chơi.

#### B. Layout
- **Bắt đầu:** tên, "Đọc nghĩa, khoanh từ trong bảng chữ.", mức, nút, chủ đề; nền `#dff4ff`, rộng tối đa 460. **Chơi:** ✕, tiến độ "x/y", đồng hồ m:ss, dải hướng dẫn, bảng, thẻ gợi ý, nút gợi ý. **Kết quả:** sao, thời gian, danh sách từ.

#### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-M12-01 | Mức | Bắt đầu | "Dễ" ("Thấy sẵn từ tiếng Anh. Chỉ nằm ngang và dọc."), "Vừa" ("Đọc nghĩa, biết chữ đầu. Có thêm đường chéo."), "Khó" ("Chỉ có nghĩa và số chữ. Đủ 8 hướng.") | Input | 8×8/5 từ, 9×9/6 từ, 10×10/8 từ | |
| CMP-M12-02 | Chủ đề | Bắt đầu | đường chủ đề "N từ" | Input | Chủ đề từ 3 từ | |
| CMP-M12-03 | Thoát | Chơi | ✕ "Thoát ván" | Input | Không hỏi | |
| CMP-M12-04 | Dải nhắc | Chơi | "Kéo ngón tay qua các chữ cái" / "hoặc chạm chữ đầu rồi chạm chữ cuối"; "“X” không có trong danh sách. Thử lại nhé."; "Tìm chữ “X” đang nhấp nháy" / "Từ có nghĩa: …" | System-generated | | |
| CMP-M12-05 | Bảng chữ | Chơi | a11y "Chữ x, hàng r, cột c" | Input | Kéo hoặc chạm 2 đầu; chữ không phóng | |
| CMP-M12-06 | Thẻ gợi ý | Dưới bảng | nghĩa; a11y "Đã tìm thấy X, nghe phát âm" | Display | | |
| CMP-M12-07 | Gợi ý | Dưới | "💡 Gợi ý một từ" | Input | Không giới hạn; ảnh hưởng sao (0 = 3 sao, 1–2 = 2, ≥3 = 1) | |
| CMP-M12-08 | Kết quả | Toàn màn | "Tìm đủ N từ", "{mức} · m:ss · N lần gợi ý / không cần gợi ý", "Ván mới", "Đổi độ khó, chủ đề", "Nghe X", "… · đã dùng gợi ý" | Display | | |

#### D. Sample Data
| Nghĩa (gợi ý) | Từ | Mức Dễ / Vừa / Khó hiện |
|---|---|---|
| mẹ | mother | "mother" / "m _ _ _ _ _" / "_ _ _ _ _ _" |
| buổi chiều | afternoon | từ dài; Dễ chỉ vừa bảng nếu ≤8 chữ `[TBD]` |
| cái chân (từ hông xuống) | leg | nghĩa dài |
| Biên | 0 lần gợi ý → 3 sao | |

#### E. UI States
- **Loading:** "Đang tải chủ đề...", "Đang chia từ...", "Đang gửi kết quả...". **Empty:** "Chủ đề này chưa đủ từ để chơi." + "Chọn chủ đề khác". **Error:** "Không tải được chủ đề. Kiểm tra mạng rồi thử lại."; lỗi tải ván và gửi kết quả như M10; không gửi được: "Chơi ván mới". **Success:** CMP-M12-08. **No Permission:** lời mời đăng nhập + ✕.

#### F. Gestures, Keyboard, Safe Area
- Khi đang kéo thì khoá cuộn. Trình đọc màn hình: kích hoạt 2 ô. Bảng co theo bề rộng và 52% chiều cao. Không bàn phím. Đọc từ khi tìm đúng; không rung. Đồng hồ không đếm khi app ở nền. Giảm chuyển động: bỏ nảy, nhấp nháy. Vuốt back không bị chặn. **Khác web:** không có hiệu ứng âm thanh.

### 6.5.13. Đặc tả màn hình: `SCR-M13` — Bắn chữ

#### A. Screen Info
- `SCR-M13` · Push (Skia + Reanimated) · STRICT · ROLE-02 · FR-100..107 · `ielts://games/ban-chu`
- Lối vào ở M03 chỉ có trên iOS. Route Android có phản hồi khi vào bằng link hay không: `[TBD]`.
- **Vào → Ra:** M03 → M03. **Primary Action:** "▶ Oánh solo". **Above-the-fold:** "Bắn chữ"; nút chơi; kỷ lục.

#### B. Layout
- **Bắt đầu:** tên, câu dẫn, nút, "🏆 Kỷ lục: N", "⭐ Chơi để nhận XP", thẻ luật (🎯💣❤️). **Chơi:** HUD, sân bóng, vạch nguy hiểm, bệ bắn (đạn hiện tại, đạn kế), dòng nhắc. **Kết thúc:** tấm kết quả.

#### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-M13-01 | Luật | Bắt đầu | "Bắn vào từ tiếng Anh đúng nghĩa.", "Đúng thì nổ cả chùm cùng màu.", "Đúng 4 lần liền được bóng nổ.", "Bóng chạm vạch mất 1 tim. Hết tim là hết ván." | Display | | |
| CMP-M13-02 | HUD | Trên | ✕ "Thoát", "Tạm dừng", điểm, "xN", a11y "Còn N tim" | System-generated | 3 tim | |
| CMP-M13-03 | Sân bóng | Giữa | từ tiếng Anh trên bóng | Input | Kéo ngắm, thả bắn; ngón thứ hai bị bỏ qua | "Có bóng nổ!", "Sạch bảng! +500" |
| CMP-M13-04 | Đạn | Dưới | nghĩa tiếng Việt; "Đổi đạn" / "⇄ đổi" | Input | | |
| CMP-M13-05 | Dòng nhắc | Dưới | "Kéo để ngắm, thả để bắn" | System-generated | | |
| CMP-M13-06 | Mất tim | Phủ | "Ối, mất 1 tim!", "Cố lên nhé!" / "Tim cuối rồi!" | System-generated | Khoảng 1,7 giây, kèm rung | |
| CMP-M13-07 | Tạm dừng / thoát | Phủ | "Tạm dừng", "Tiếp tục", "Thoát"; hỏi "Kết thúc ván?" "Kết thúc ván này? Bạn vẫn được tính XP." "Ở lại" / "Kết thúc" | Input | | |
| CMP-M13-08 | Tấm kết quả | Phủ toàn màn | "Kết thúc ván" / "Hết tim!", điểm, "Kỷ lục mới: N!" / "Kỷ lục: N", "Phát đúng h/s · Chuỗi dài nhất c", thanh XP ngày, từ bắn trượt, "Thử lại", "Chơi lại", "Về danh sách game" | Display | | "Đang lưu XP...", "Chưa lưu được XP.", "+N XP (a/b hôm nay)" |

#### D. Sample Data
| Đạn (nghĩa) | Bóng đúng | Ghi chú |
|---|---|---|
| mẹ | mother | từ 6 chữ |
| cái chân (từ hông xuống) | leg | nghĩa dài, 3 chữ |
| anh trai, em trai | brother | 7 chữ (từ dùng 3–8 chữ) |
| Biên | 0 tim; kỷ lục 0 | |

#### E. UI States
- **Default:** màn bắt đầu. **Loading:** nút bận. **Empty:** "Chưa đủ từ cho game này." + "Về danh sách game". **Error / Offline:** "Game đang tắt. Bạn quay lại sau nhé!"; "Không tải được ván chơi. Kiểm tra mạng và đăng nhập rồi thử lại.". **Success:** CMP-M13-08. **No Permission:** lời mời đăng nhập (hiện cả khi phiên đang được khôi phục); mất phiên: khối tài khoản trong tấm kết quả.

#### F. Gestures, Keyboard, Safe Area
- Kéo thả. iOS tắt vuốt back khi đang chơi; Android nút Back hỏi xác nhận. Tự tạm dừng khi ra nền. Không bàn phím.
- Toàn bộ chữ không phóng theo cỡ chữ hệ thống. Sân thiết kế rộng 390, co theo máy.
- **Rung:** khi mất tim, cả hai nền tảng. Không âm.
- **Giảm chuyển động:** phát bắn trúng ngay, không rung màn, không hạt, không số bay; trần vẫn hạ vì là luật chơi.
- **Khác web:** web có âm thanh, phím điều khiển.

## MOD-07. Đấu online

### Phần chung M14, M15, M16 (một `DuelScreen`)

- **A:** Push · STRICT · ROLE-02 · FR-110..115 · `ielts://games/{memory-duel|ghep-chu-duel|tim-tu-duel}`. Vào từ "⚔️ Rủ bạn so tài" hoặc link → sảnh → phòng chờ → đếm ngược → trận → kết quả. **Primary Action:** "Tạo phòng" / "Vào". **Above-the-fold:** tên trận; "Tạo phòng"; ô mã phòng.
- **B:** ✕ ở trên; nội dung cuộn; safe area 4 cạnh; không thanh tab.
- **C** (`<nn>` = 14, 15, 16):

| ID | Thành phần | Vị trí | Label / Hint | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-M`<nn>`-01 | Quay lại phòng | Sảnh | "Quay lại phòng {mã}" | Input | | Còn giữ chỗ |
| CMP-M`<nn>`-02 | Chủ đề, tạo phòng | Sảnh | "Chủ đề" ("Trộn chủ đề"), "Tạo phòng" | Input | | |
| CMP-M`<nn>`-03 | Mã phòng | Sảnh | "Có mã phòng?", "Mã phòng", "Nhập 6 ký tự", "Vào" | Input | 6 ký tự, không I, O, 0, 1; tự viết hoa; nhận cả link dán | "Mã phòng gồm 6 ký tự, không có chữ I, O và số 0, 1." |
| CMP-M`<nn>`-04 | Phòng chờ | Toàn màn | "Phòng chờ", "Mã phòng", "Chia sẻ link mời", "Phòng tự đóng sau N phút không bắt đầu" (10 phút) | Display | Mời qua Share sheet: "Đấu {tên} với mình nhé! Mã phòng: X" (+ link web nếu cấu hình) | "Không mở được mục chia sẻ. Bạn đọc mã cho bạn mình nhé." |
| CMP-M`<nn>`-05 | Người chơi, sẵn sàng | Phòng chờ | "Bạn", "Chủ phòng", "Đang mất kết nối", "✓ Sẵn sàng" / "Chưa sẵn sàng"; "Sẵn sàng" / "Bỏ sẵn sàng" / "Bắt đầu" / "Chờ người chơi thứ hai" / "Chờ X kết nối lại" / "Chờ X sẵn sàng"; "Rời phòng" | Input | | |
| CMP-M`<nn>`-06 | Đếm ngược | Toàn màn | số giây, "Chuẩn bị nhé!" / "Đang kết nối lại..." | System-generated | 3 giây | |
| CMP-M`<nn>`-07 | Mất mạng | Phủ | "{tên} mất mạng. Giữ chỗ thêm N giây. …"; "Mất kết nối. Đang thử lại...", "Trận vẫn chạy. Bạn có 30 giây để quay lại." | System-generated | Giữ chỗ 30 giây | |
| CMP-M`<nn>`-08 | Kết quả | Toàn màn | "Bạn thắng!" / "Bạn thua rồi" / "Hòa nhau" / "Trận bị hủy"; "Bạn · {tên}", tỉ số, "+N XP" / "Đang tính XP...", "Thưởng ván đầu ngày +N XP", "Hôm nay bạn đã đạt trần XP từ game."; "Đấu lại" / "Chờ X đồng ý" / "Chờ X kết nối lại", "X muốn đấu lại!", "Về trang đấu", "Báo cáo hoặc chặn" | Display | Trận huỷ không hiện tỉ số | "X đã rời phòng. Muốn đấu tiếp, gửi mã {mã} cho bạn của bạn."; "Chưa đấu lại được. Bạn thoát ra rồi tạo phòng mới nhé." |
| CMP-M`<nn>`-09 | Báo cáo (bottom sheet) | Phủ | "Báo cáo hoặc chặn X", "Chọn lý do (không bắt buộc). Chặn thì hai người không gặp lại nhau.", "Tên không phù hợp", "Chơi gian lận", "Lý do khác", "Chặn người này", "Chỉ báo cáo", "Đóng" | Input | | "Đã chặn X. Hai bạn sẽ không gặp lại nhau." / "Đã gửi báo cáo. Cảm ơn bạn." |

- **D:**

| Trường | Mẫu | Ghi chú |
|---|---|---|
| Mã phòng | `K7M2QX` | hợp lệ |
| Mã sai | `K1O0` | thiếu, ký tự cấm |
| Người chơi | "Lan", "Nguyễn Thị Minh Khuê" | tên dài |
| Chưa có đối thủ | — | "Chờ người chơi thứ hai" |

- **E:** **Loading:** "Đang vào phòng...". **Empty:** [N/A]. **Error / Offline:** "Đấu online đang tạm tắt." (người còn giữ chỗ vẫn vào được); máy chủ không tới được: lỗi + thử lại, tự thử sau 3 đến 30 giây; "Chưa kết nối được. Đang thử lại..." + "Thử lại ngay"; "Bạn không còn ở trong phòng này. Thường là do mất mạng quá lâu."; "Phòng này vừa được mở trên thiết bị khác." + "Chơi ở đây"; "Phòng đã hết hạn."; "Không làm được. Kiểm tra mạng rồi thử lại."; "Không tìm thấy phòng. Kiểm tra lại mã, hoặc phòng đã hết hạn."; "Phòng đã đủ 2 người."; "Chủ đề này chưa đủ từ. Bạn chọn chủ đề khác nhé."; "Game đấu này đang tạm đóng. Bạn quay lại sau nhé."; "Bạn đang ở trong một trận chưa xong. Bấm “Quay lại phòng” hoặc nhập mã phòng đó để chơi tiếp."; "Bạn cần đăng nhập lại."; "Bạn nhập sai mã quá nhiều lần. Đợi 1 phút rồi thử lại.". Thao tác trong trận: "Mất kết nối nên chưa gửi được. Bạn thử lại nhé.", "Phòng đã đóng.", "Hết giờ rồi, không kịp nữa.", "Lượt này đã qua rồi.", "Bạn đã hết gợi ý trong trận này.", mặc định "Chưa làm được. Bạn thử lại nhé.". **Success:** CMP-08, pháo giấy khi thắng. **No Permission:** "Đăng nhập để đấu với bạn." + khối tài khoản + ✕.
- **F:** trong phòng tắt vuốt back; Android nút Back và ✕ mở hộp thoại "Thoát trận?" ("Trận chưa bắt đầu sẽ bị hủy." hoặc "Thoát bây giờ là bạn thua ngay và không được XP. …"; "Ở lại" / "Thoát"). Bàn phím chữ hoa, phím "go"; tự chừa chỗ bàn phím bằng `automaticallyAdjustKeyboardInsets` (chỉ iOS). Không rung.

### 6.5.14. `SCR-M14` — Đấu Lật thẻ

- **A:** như phần chung; tên "Đấu Lật thẻ", "2 người, chung một bàn, lật theo lượt". **Above-the-fold khi đấu:** lượt của ai; giây còn lại; bàn thẻ.
- **B:** "✕ Thoát trận", "Còn N cặp", giây → tỉ số → dòng lượt → lưới 8 cặp, 4 cột.
- **C:** thêm CMP-M14-10 HUD ("Ns" / "⏸", "Số cặp: bạn a, X b"); CMP-M14-11 dòng lượt ("Lượt của bạn", "Lượt của X", "Hết giờ!", "Trúng cặp! Bạn lật tiếp", "X trúng cặp, lật tiếp", "X chưa khớp. Nhớ chỗ nhé!", "Hết bàn! Đang tính kết quả…"); CMP-M14-12 thẻ (a11y "Thẻ N, đang úp", dấu "Bạn" / "Bạn kia"). Lỗi: "Hết giờ, thẻ đó không được tính.", "Đã sang lượt khác rồi."
- **D:** cặp mẫu "mother / mẹ", "leg / cái chân (từ hông xuống)"; 15 giây/lượt; cặp chưa ai lấy "Chưa ai lấy".
- **E:** thắng do "Bạn lấy nhiều cặp hơn."; hoà "Hai người lấy số cặp bằng nhau."; huỷ "Không ai thắng, không có XP. Trận dừng sớm vì chưa lật được cặp nào, có người rời, mất mạng quá lâu hoặc máy chủ gặp sự cố.". Luật: "Mỗi lượt N giây để lật 2 thẻ: một từ tiếng Anh, một nghĩa. Trúng cặp được lật tiếp. Ai nhiều cặp hơn thắng."
- **F:** chạm thẻ; đọc lượt qua `announceForAccessibility`. Giảm chuyển động: [TBD] riêng cho thẻ đấu.

### 6.5.15. `SCR-M15` — Đấu Ghép chữ

- **A:** "Đấu Ghép chữ", "2 người, cùng từ, cùng lúc". **Above-the-fold:** tỉ số; giây; ô chữ.
- **B:** HUD → bàn chữ → trạng thái đối thủ → công cụ và "Nộp".
- **C:** thêm "Số từ" "{n} từ" (10/15/20) ở sảnh; CMP-M15-10 HUD ("Bạn a · b X", "Từ i/n", thanh giờ); CMP-M15-11 ("Hết giờ!", "X đã nộp", "X đang ghép..."); CMP-M15-12 "Mở 1 chữ" / "Hết gợi ý" ("Còn N gợi ý" / "Phần còn lại tự ghép", 2 gợi ý/trận); CMP-M15-13 "Nộp" ("Chỉ 1 lần"), "Đúng rồi!" / "Chưa đúng", "Chờ X ghép xong..."; CMP-M15-14 công bố ("🔊 Nghe lại", "Không nộp", "x,y giây", "Từ tiếp theo sau N giây", "Sắp có kết quả..."). Lỗi gợi ý phí: "Từ này còn nhiều nhất 1 ô chưa đúng nên không mở chữ. Bạn tự kiểm tra nhé. Bạn đã mất 1 gợi ý."
- **D:** "buổi chiều → afternoon"; mỗi từ 30 giây; kết quả "Bạn ✓ · X ✗".
- **E:** "Bạn đúng nhiều hơn."; "Bằng điểm, bạn nhanh hơn."; "Bằng điểm và bằng thời gian."; huỷ khi có người rời lúc chưa ai nộp. Luật: "Mỗi từ nộp 1 lần. Đúng được 1 điểm. Bằng điểm thì ai nhanh hơn thắng."
- **F:** chạm chữ; tự đọc từ khi công bố; pháo giấy theo cài đặt giảm chuyển động.

### 6.5.16. `SCR-M16` — Đấu Tìm từ

- **A:** "Đấu Tìm từ", "2 người, cùng bảng chữ, ai nhanh lấy trước". **Above-the-fold:** tỉ số; giây; bảng.
- **B:** "Còn N từ", "⏱ Ns", tỉ số → dòng nhắc → bảng → thẻ gợi ý.
- **C:** thêm CMP-M16-10 HUD ("Tỉ số: bạn a, X b"); CMP-M16-11 dòng nhắc ("Đang đua: tìm các từ trong bảng" / "Đang đua: tìm từ theo nghĩa", "Bạn lấy được “w”", "X vừa lấy “w”", "Hết giờ! Đang tính kết quả..."); CMP-M16-12 bảng và thẻ (dấu ★ / ●, "Vuốt trên bảng, hoặc chạm chữ đầu rồi chữ cuối. Ai tìm trước lấy từ đó."). Lỗi: "Hết giờ rồi, đoạn này không được tính.", "Trận chưa mở hoặc đã sang ván khác. Bạn khoanh lại nhé.", "Bạn khoanh nhanh quá. Chờ một chút rồi khoanh lại.", "Mất mạng nên chưa gửi được. Đoạn khoanh này không được tính.", "Mất mạng nên chưa gửi được. Đoạn khoanh lúc này không được tính, đồng hồ vẫn chạy."
- **D:** "mother", "leg"; trận 120 giây, cảnh báo 10 giây; tối đa 2 lần khoanh/giây; mức theo người cấp thấp hơn.
- **E:** kết quả có bảng chỉ đọc và danh sách từ ("Chưa ai lấy"). Luật: "Ai tìm trước lấy từ đó. Khoanh sai không trừ điểm. Bằng số từ thì ai đạt trước thắng."; chưa ai lấy từ nào mà thoát thì huỷ.
- **F:** vuốt hoặc chạm 2 đầu; đọc từ khi mình lấy được; không rung.

## MOD-08 và hệ thống

### 6.5.17. Đặc tả màn hình: `SCR-M17` — Bảng IPA

#### A. Screen Info
- `SCR-M17` · Push · STRICT · ROLE-01, 02 · FR-120..122 · `ielts://phat-am`
- **Vào → Ra:** M01, M02 → màn trước. **Primary Action:** "▶ Nghe". **Above-the-fold:** ký hiệu âm; hình miệng; nút nghe.

#### B. Layout
- **Top:** "‹" (a11y "Quay lại"), "Bảng IPA". **Dính trên:** "/ký hiệu/ loại", hình miệng (cao ≤28% màn, tỉ lệ 4:3), thanh chạy, "▶ Nghe", tốc độ. **Cuộn:** từ ví dụ → bước → mẹo → ghi chú → lưới âm.

#### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-M17-01 | Hình cắt miệng | Trên | a11y "Hình cắt miệng khi đọc âm X" | Display | Vẽ bằng Skia | |
| CMP-M17-02 | Nút nghe | Trên | "▶ Nghe" ("Nghe và xem") | Input | | |
| CMP-M17-03 | Tốc độ | Trên | "0.5x, 0.75x, 1x, 1.5x, 2x" (a11y "Tốc độ Nx") | Input | Chọn một | |
| CMP-M17-04 | Từ ví dụ | Thân | "🔊 {từ}" | Input | mp3; dự phòng đọc máy en-US | |
| CMP-M17-05 | Hướng dẫn | Thân | các bước, mẹo, "Tiếng do máy đọc; một số âm có kèm một nguyên âm ngắn. Nghe thêm từ ví dụ để chắc." | Display | | |
| CMP-M17-06 | Lưới âm | Cuối | "Nguyên âm đơn", "Nguyên âm đôi", "Phụ âm"; "Ô nền xanh là âm hữu thanh (dây thanh rung)."; a11y "Âm X, ví dụ w" | Input | 41 âm | |

#### D. Sample Data
- Theo `IPA_SOUNDS` trong `packages/shared`: 41 âm, 3 nhóm; ví dụ từ khoá học "hello" /həˈloʊ/. Từ ví dụ của từng âm lấy từ dữ liệu gói kèm.

#### E. UI States
- **Default:** một âm được chọn sẵn. **Loading / Empty / Error:** không có, dữ liệu và âm thanh đóng gói trong app, dùng được khi mất mạng. **Success / No Permission:** [N/A].

#### F. Gestures, Keyboard, Safe Area
- Cuộn dọc, chạm. Không bàn phím. Nhãn trên hình không phóng theo cỡ chữ. Phát tiếng cả khi iPhone gạt im lặng (`playsInSilentMode: true`). Không xin quyền micro, không rung. Giảm chuyển động: thanh chạy nhảy tới mốc thay vì chuyển động. **Khác web:** bố cục hai cột và cài đặt âm của web không có ở app.

### 6.5.18. Đặc tả màn hình: `SCR-M18` — Nguồn dữ liệu

#### A. Screen Info
- `SCR-M18` · Push · STRICT · ROLE-01, 02 · FR [TBD] · `ielts://data-sources`
- **Vào → Ra:** M04 → M04, trình duyệt ngoài. **Primary Action:** [N/A] (đọc). **Above-the-fold:** "Nguồn dữ liệu"; lời dẫn; nguồn đầu tiên.

#### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-M18-01 | Header | Đầu | "Nguồn dữ liệu" | Display | | |
| CMP-M18-02 | Lời dẫn | Đầu | "Khoá từ vựng dùng các nguồn mở dưới đây. Nghĩa tiếng Việt, ghi chú và các câu ví dụ còn lại do AI soạn và được người quản trị duyệt trước khi đăng." | Display | | |
| CMP-M18-03 | Thẻ nguồn | Thân | tên, mục đích, "Giấy phép: X.", ghi công (chọn được), "Xem giấy phép", "Mở trang nguồn" | Input | Mở bằng `Linking.openURL` | Lỗi mở link: không xử lý `[TBD]` |
| CMP-M18-04 | Người viết câu | Cuối | "Người viết câu trên Tatoeba", "Số sau mỗi tên là mã câu trên tatoeba.org." | Display | | |

#### E. UI States
- **Default:** danh sách tĩnh (`DATA_SOURCES`, `TATOEBA_CREDITS`). **Loading / Empty / Error / Success / No Permission:** [N/A]. Không dùng `SafeAreaView`; mép dưới chưa chừa inset.
