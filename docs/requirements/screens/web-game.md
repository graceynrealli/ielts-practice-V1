# IELTS Practice — Đặc tả màn hình web: Game và đấu online (SCR-14 đến SCR-21)

> **Phiên bản:** `1.0` · **Ngày:** 02/01/2027 · **Code:** `main` tại PR #224 · **Template:** SRS web v2.2, mục 6.5.x (A đến F) · **Tài liệu mẹ:** [srs.md](../srs.md) (mục 1.2, 1.3, 3, 6.6, 6.7)
>
> Khi tài liệu và code khác nhau, code đúng. Chỗ khác với spec của từng FEAT ghi ở mục cuối. `[TBD]` là chưa xác định được từ code.

## Mục lục

| Mục | Screen ID | Màn hình | Route | Module | FR |
|---|---|---|---|---|---|
| 6.5.14 | SCR-14 | Danh sách game | `/games` | MOD-06 | FR-100 |
| 6.5.15 | SCR-15 | Lật thẻ | `/games/memory` | MOD-06 | FR-101, 105, 106 |
| 6.5.16 | SCR-16 | Ghép chữ | `/games/ghepchu` | MOD-06 | FR-102, 105, 106 |
| 6.5.17 | SCR-17 | Tìm từ | `/games/wordsearch` | MOD-06 | FR-103, 105, 106 |
| 6.5.18 | SCR-18 | Bắn chữ | `/games/ban-chu` | MOD-06 | FR-104, 105, 106 |
| 6.5.19 | SCR-19 | Đấu Ghép chữ (và khung đấu chung) | `/games/ghepchu/duel` | MOD-07 | FR-110..115 |
| 6.5.20 | SCR-20 | Đấu Lật thẻ | `/games/memory/duel` | MOD-07 | FR-110..115 |
| 6.5.21 | SCR-21 | Đấu Tìm từ | `/games/wordsearch/duel` | MOD-07 | FR-110..115 |

## Quy ước chung cho SCR-15 đến SCR-18

**XP và trần ngày (giá trị mặc định, admin chỉnh được ở `/admin/xp`)**

| Game | Một mình | Đấu | Điều kiện được tính |
|---|---|---|---|
| Lật thẻ | 1 XP mỗi 3 cặp, tối đa 6 | 1 XP mỗi cặp | Một mình: ghép ≥ 4 cặp, ≥ 1 giây mỗi cặp |
| Ghép chữ | 1 XP mỗi từ tự ghép được | 1 XP mỗi từ đúng | Xong mọi từ, ≥ 1 giây mỗi từ; từ đã xem đáp án 0 XP |
| Tìm từ | 1 XP mỗi từ | 1 XP mỗi từ lấy được | Một mình: tìm đủ, ≥ 1 giây mỗi từ |
| Bắn chữ | 1 XP mỗi từ khác nhau bắn đúng, tối đa 8 | Không có đấu | Server tính không quá 1 từ mỗi giây |

- Trần XP game mỗi ngày: 20. Một mình tính ngày theo múi giờ máy khách; đấu tính theo giờ Việt Nam.
- Thưởng ván đầu ngày: +5 XP, một lần mỗi ngày (giờ Việt Nam), mặc định nằm ngoài trần. Bắn chữ cần ≥ 5 từ được tính mới đủ điều kiện.

**Khung "màn trước ván"** (Lật thẻ, Ghép chữ, Bắn chữ, Tìm từ): nút "✕" (nhãn `Đóng game`, về `/games`), linh vật, tên game, câu dẫn, nút "▶ Oánh solo", nút "⚔️ Rủ bạn so tài" (chỉ khi công tắc đấu của game đó bật; Bắn chữ không có), dòng thưởng và dòng "Ván đầu hôm nay: thưởng +N XP" hoặc "Đã nhận thưởng ván đầu hôm nay" (không hiện khi N = 0 hoặc không tải được).

**Khác với SRS 1.3:** các màn game phủ kín trang (che header và menu). Trạng thái tải dùng linh vật và chữ, không dùng skeleton.

**Chọn từ:** server chọn từ đã xuất bản, khoảng 70% đúng trình độ người học, còn lại từ cấp dưới, tránh từ gặp gần đây; thiếu thì lấy thêm cấp liền trên, rồi từ lâu chưa gặp.

---

## 6.5.14. `SCR-14` — Danh sách game

#### A. Screen Info, Design Mode & Visual Hierarchy
- **Screen ID / Kiểu hiển thị:** SCR-14 / Full Page
- **Design Mode:** `STRICT`
- **Quyền truy cập:** ROLE-02 trở lên (khách bị đưa về `/welcome`) · **Chức năng:** FR-100
- **Vào → Ra:** menu "Game" → SCR-15, 16, 17, 18
- **Primary Action:** chọn một game
- **Above-the-fold:** (1) tiêu đề "Game từ vựng"; (2) câu giải thích XP; (3) các thẻ game

#### B. Layout & Phân vùng
- **Header:** header và menu chung của app.
- **Main:** tiêu đề → câu mô tả → lưới 4 thẻ theo thứ tự Lật thẻ, Ghép chữ, Tìm từ, Bắn chữ.
- **Footer:** theo App Shell.

#### C. UI Components

| ID | Thành phần & Loại | Vị trí | Label | Nguồn | Ràng buộc UI | Điều kiện hiển thị / Lỗi |
|---|---|---|---|---|---|---|
| CMP-14-01 | Tiêu đề | Đầu trang | "Game từ vựng" | Display | | Luôn |
| CMP-14-02 | Đoạn mô tả | Dưới tiêu đề | "Chơi vài phút để ôn từ. Mỗi ván có từ mới; hoàn thành ván được thêm XP (XP từ game có giới hạn mỗi ngày)." | Display | | Luôn |
| CMP-14-03 | Thẻ game (cả thẻ là liên kết) | Lưới | 🃏 "Lật thẻ" · "Lật từng cặp thẻ, ghép từ tiếng Anh với nghĩa tiếng Việt." · "Chơi" | Display | Tông xanh lá | Luôn |
| CMP-14-04 | Thẻ game | Lưới | 🔤 "Ghép chữ" · "Đọc nghĩa, chạm các chữ cái để điền nốt những chữ còn thiếu." · "Chơi" | Display | Tông vàng | Luôn |
| CMP-14-05 | Thẻ game | Lưới | 🔎 "Tìm từ" · "Tìm các từ giấu trong bảng chữ cái." · "Chơi" | Display | Tông xanh trời | Luôn |
| CMP-14-06 | Thẻ game | Lưới | 🎯 "Bắn chữ" · "Bắn vào từ tiếng Anh đúng nghĩa trước khi bóng chạm vạch." · "Chơi" | Display | Tông vàng | Luôn |

#### D. Realistic Sample Data

| Tên | Route | Trạng thái |
|---|---|---|
| Lật thẻ | `/games/memory` | Luôn hiện |
| Ghép chữ | `/games/ghepchu` | Luôn hiện |
| Tìm từ | `/games/wordsearch` | Luôn hiện |
| Bắn chữ | `/games/ban-chu` | Luôn hiện |

Danh sách cố định trong code: không có giá trị rỗng hay công tắc ẩn game một người.

#### E. UI States
- **Default:** 4 thẻ. **Loading / Empty / Error / Success:** `[N/A]` trang tĩnh. **No Permission:** cổng đăng nhập.

#### F. Interaction & Responsive
- Bấm hoặc Enter trên thẻ để vào game. Không có phím tắt riêng.
- Lưới tự chia cột, mỗi thẻ tối thiểu 260 px. Giảm chuyển động: bỏ hiệu ứng nhấn thẻ.

---

## 6.5.15. `SCR-15` — Lật thẻ

#### A. Screen Info
- **Screen ID / Kiểu:** SCR-15 / Full Page (phủ kín khi chơi)
- **Design Mode:** `STRICT`
- **Quyền:** ROLE-02 · **FR:** FR-101, 105, 106
- **Vào → Ra:** SCR-14 → màn trước ván → ván → kết quả → ván mới hoặc SCR-14; "⚔️ Rủ bạn so tài" → SCR-20
- **Primary Action:** "▶ Oánh solo"; trong ván: lật thẻ
- **Above-the-fold:** (1) thời gian còn lại; (2) điểm; (3) bàn thẻ

**Luật đang chạy**

| Hạng mục | Giá trị |
|---|---|
| Thời gian ván | 120 giây; cảnh báo khi còn ≤ 10 giây |
| Bàn | Bàn 1: 4 cặp, 2 cột, xem trước 3 giây. Bàn 2: 6 cặp, 3 cột, 3 giây. Bàn 3 đến 5: 8 cặp, 4 cột, 4 giây. Tối đa 34 cặp |
| Đồng hồ dừng | Lúc xem trước, lúc "Sạch bàn!" (1,3 giây), lúc tạm dừng |
| Điểm | Đúng 10; cộng thêm 5 cho mỗi cặp đúng liền trước, tối đa thêm 20; sạch bàn +50 |
| Sai cặp | Chuỗi về 0, hai thẻ úp sau 1,1 giây; chạm một trong hai thẻ sai thì chỉ úp; chạm thẻ khác thì úp và mở thẻ đó |
| Kết thúc | Hết giờ, hoặc sạch bàn cuối |
| Sao | 1 / 2 / 3 sao khi ghép được 8 / 14 / 20 cặp |
| Gợi ý, tim | Không có |

#### B. Layout
- **Màn trước ván:** khung chung → 4 thẻ minh hoạ ("apple", "?", "quả táo", "?") → "Mỗi đôi gồm một từ tiếng Anh và một nghĩa tiếng Việt."
- **Trong ván:** thanh trên (✕, đồng hồ, điểm, ❚❚) → linh vật và lời nhắc, combo → bàn thẻ → chân "Bàn N · Đã ghép N cặp".
- **Kết quả:** linh vật, tiêu đề, sao, 3 chỉ số, dòng XP, hai nút, danh sách từ.

#### C. UI Components

| ID | Thành phần & Loại | Vị trí | Label | Nguồn | Ràng buộc UI | Điều kiện / Lỗi |
|---|---|---|---|---|---|---|
| CMP-15-01 | Nút chính | Trước ván | "▶ Oánh solo" | System | | Tagline: "Nhìn thật nhanh, rồi lật từng đôi." |
| CMP-15-02 | Liên kết đấu | Trước ván | "⚔️ Rủ bạn so tài" | System | | Công tắc đấu Lật thẻ bật |
| CMP-15-03 | Dòng thưởng | Trước ván | "⭐ Chơi để nhận XP và sao" + dòng ván đầu ngày | System | | |
| CMP-15-04 | Nút đóng (liên kết) | Thanh trên | "✕" (`Đóng game`) | Input | Về `/games` ngay, không hỏi | Trong ván |
| CMP-15-05 | Thanh giờ (timer) | Thanh trên | số giây (`Còn N giây`) | System | Đổi màu khi ≤ 10 giây | Trong ván |
| CMP-15-06 | Điểm | Thanh trên | số | System | | |
| CMP-15-07 | Nút tạm dừng | Thanh trên | "❚❚" (`Tạm dừng`) | Input | Disable khi ván đã hết | |
| CMP-15-08 | Lời nhắc + linh vật | Dưới thanh trên | "Lật hai thẻ: một từ, một nghĩa." / "Nhớ vị trí nhé!" / "Đúng rồi!" / "Đúng N cặp liền!" (N ≥ 3) / "Chưa khớp, nhớ chỗ nhé." | System | Đọc qua `aria-live` | Theo trạng thái |
| CMP-15-09 | Combo | Cạnh lời nhắc | "xN" | System | | Chuỗi ≥ 2 |
| CMP-15-10 | Thẻ (nút) | Bàn | Từ (`lang=en`) hoặc nghĩa (`lang=vi`); nhãn "Thẻ úp số N", "<chữ>", "<chữ>, đã ghép" | Input | 4 kiểu do admin chọn: Lá bài (mặc định), Hạt tròn, Tổ ong, Bàn bài | |
| CMP-15-11 | Dải thông báo | Giữa màn | số đếm xem trước, hoặc "Sạch bàn! +50" | System | | Xem trước, sạch bàn |
| CMP-15-12 | Hộp tạm dừng | Phủ màn | "Tạm dừng" · "Chơi tiếp" · "Thoát ván" | Input | "Thoát ván" về `/games`, không XP | Tạm dừng hoặc rời tab |
| CMP-15-13 | Kết quả | Toàn màn | "Xuất sắc!" (3 sao) / "Giỏi lắm!" (1–2) / "Thử lại nhé!" (0); "điểm", "cặp đã ghép", "chuỗi dài nhất"; "Chơi ván mới"; "Về danh sách game" | System | | Hết ván |
| CMP-15-14 | Dòng XP | Kết quả | "+N XP (x/y hôm nay)" · "+N XP. Hôm nay bạn đã đạt trần XP từ game." · "Ván này quá nhanh nên chưa được tính XP." · "Ghép ít nhất 4 cặp để được XP." · "Thưởng ván đầu ngày +N XP" | System | | |
| CMP-15-15 | Danh sách từ | Kết quả | "Từ vừa gặp (màu đỏ là từ cần ôn)" | Display | Từ đã ghép trước, từ chỉ ghép sai sau | Có từ |

#### D. Realistic Sample Data

| Từ | Nghĩa | Chủ đề | Trạng thái trong ván |
|---|---|---|---|
| apple | quả táo | food | đã ghép |
| tiger | con hổ | animals | đang ngửa |
| sister | chị gái, em gái | family | úp (cần ôn) |
| waiter | nhân viên phục vụ nam | jobs | nghĩa dài nhất, phải xuống dòng |
| bus | xe buýt | travel | từ ngắn |

Biên: 0 cặp (0 sao, danh sách từ có thể rỗng), 34 cặp (sạch cả 5 bàn).

#### E. UI States
- **Loading:** khung "Lật thẻ" + nút "Đóng" + "Đang chia từ…" (chia ván xong mới hiện màn trước ván).
- **Empty / thiếu từ (409):** "Chưa đủ từ vựng cho game này. Bạn quay lại sau nhé!" + "Thử lại".
- **Error tải:** "Không tải được ván chơi. Kiểm tra mạng rồi thử lại." · API cũ: "Game đang được cập nhật. Bạn thử lại sau ít phút nhé."
- **Error nộp:** "Không gửi được kết quả. Kiểm tra mạng rồi thử lại." + "Thử lại" (gửi lại đúng ván) · Bị từ chối hẳn: "Ván này không gửi được nên không tính XP." + "Chơi ván mới".
- **Success:** màn kết quả sau 0,9 giây từ lúc hết ván.

#### F. Interaction & Responsive
- Chạm hoặc bấm thẻ để lật; bàn phím dùng Tab và Enter/Space (thẻ là nút). Không có phím tắt riêng.
- Rời tab thì tự tạm dừng. Âm thanh theo cài đặt; rung khi đúng, sai, sạch bàn.
- Phủ kín màn, cột giữa rộng tối đa khoảng 448 px; thẻ tự co để cả bàn vừa khung, giữ tỉ lệ; bàn 4 cột dùng chữ nhỏ hơn. Giảm chuyển động: bỏ hiệu ứng.

---

## 6.5.16. `SCR-16` — Ghép chữ

#### A. Screen Info
- **Screen ID / Kiểu:** SCR-16 / Full Page (phủ kín)
- **Design Mode:** `STRICT`
- **Quyền:** ROLE-02 · **FR:** FR-102, 105, 106
- **Vào → Ra:** SCR-14 → bản đồ chủ đề → ván → khu vườn (kết quả) → ôn, ván mới hoặc bản đồ; đấu → SCR-19
- **Primary Action:** "▶ Oánh solo" hoặc một chủ đề; trong ván: chạm chữ
- **Above-the-fold:** (1) nghĩa tiếng Việt; (2) các ô chữ; (3) khay chữ

**Luật đang chạy**

| Hạng mục | Giá trị |
|---|---|
| Số từ mỗi ván | 10 (mặc định), 15, 20; ít hơn nếu chủ đề thiếu; dưới 4 từ không chơi được |
| Từ | 3 đến 10 chữ a-z; lộ sẵn khoảng 20% (ít nhất 1, không lộ hết); khay thêm 2 chữ nhiễu |
| Kiểm | Tự kiểm khi điền đủ ô; sai thì giữ chữ đúng vị trí để thử lại; không giới hạn số lần, không tim, không giờ |
| Xem đáp án | Sau 2 lần sai; từ đó không có XP, ngắt chuỗi |
| Kho gợi ý | Bắt đầu 5, tối đa 10; "Mở 1 chữ" tốn 1, tối đa 2 lần mỗi từ, luôn còn ít nhất 1 chữ tự ghép |
| Miễn phí | Nghe, Câu ví dụ (che từ đáp án bằng "_____") |
| Thưởng gợi ý | +1 mỗi 3 từ đúng ngay liên tiếp; +1 xong ván và tự ghép ≥ 50%; +2 đạt 3 sao; +2 ôn đúng hết từ ≥ 3 từ (một lần mỗi ván gốc); quà ngày +3 (cách lần trước ≥ 6 giờ) |
| Sao | 3: đúng ngay ≥ 90%; 2: ≥ 60%; 1: tự ghép ≥ 50%; còn lại 0 |
| Đúng ngay | Đúng, chưa sai lần nào, không dùng "Mở 1 chữ" |

#### B. Layout
- **Bản đồ:** nút kho gợi ý và "✕" → linh vật, "Ghép chữ", "Đọc nghĩa, ghép từ, trồng cả khu vườn." → thông báo → quà → chọn số từ → "▶ Oánh solo" → đấu → thưởng → "Hoặc chọn một chủ đề để oánh solo" + đường đi chủ đề (uốn lượn).
- **Trong ván:** thanh trên (✕, tiến độ, 🔥, 💡) → khung chơi (loại từ, ô chữ, khay, khu vườn) → linh vật và bong bóng nghĩa → bệ nút dưới đáy.
- **Kết quả:** linh vật → sao → thẻ tổng kết → 3 nút → danh sách từ.

#### C. UI Components

| ID | Thành phần & Loại | Vị trí | Label | Nguồn | Ràng buộc UI | Điều kiện / Lỗi |
|---|---|---|---|---|---|---|
| CMP-16-01 | Nút kho gợi ý | Trên trái | "💡 N ＋" (`Kho gợi ý`) | System | Disable khi chưa tải | Bản đồ |
| CMP-16-02 | Nút quà | Bản đồ | "🎁 Quà hôm nay: +3 💡" → "+N 💡 quà hôm nay" / "Kho gợi ý đã đầy" | Input | | Còn quà. Lỗi: "Chưa nhận được quà. Bạn thử lại nhé." |
| CMP-16-03 | Nhóm nút số từ | Bản đồ | "10 từ", "15 từ", "20 từ" (`Số từ mỗi ván`) | Input | Chọn một | |
| CMP-16-04 | Nút chơi trộn | Bản đồ | "▶ Oánh solo" + "🌈 Trộn tất cả · đã học/tổng từ" | Input | | |
| CMP-16-05 | Nút chủ đề | Đường đi | biểu tượng, tên Việt, ★ (0–3), "đã học/tổng từ" | System | Disable khi tổng < 4 | |
| CMP-16-06 | Bảng kho gợi ý (bottom sheet) | Phủ màn | "💡 Bạn có N/10 gợi ý"; "Mỗi gợi ý mở 1 chữ. Mỗi từ dùng tối đa 2 lần và chữ cuối bạn luôn tự ghép."; "Lấy thêm" (5 cách); "Hết gợi ý vẫn chơi tiếp được: nghe và câu ví dụ luôn miễn phí, sai 2 lần thì xem được đáp án."; "Nhận quà hôm nay +3 💡"; "Đóng" | Display | | Mở từ 💡 hoặc khi hết |
| CMP-16-07 | Thanh tiến độ, chuỗi, thoát | Thanh trên | "✕" (`Thoát ván`), "🔥 N" (`Chuỗi đúng ngay N`), "💡 N" | System | "✕" về bản đồ ngay, không hỏi | Trong ván |
| CMP-16-08 | Dòng loại từ | Khung chơi | "<chủ đề> · danh từ / động từ / tính từ / trạng từ · N chữ cái" | Display | | |
| CMP-16-09 | Ô chữ | Khung chơi | `Chữ x` / `Ô trống N` | Input | Trạng thái: cố định, trống, đã điền, sai (đỏ, rung), đúng; chạm ô đã điền để trả chữ | |
| CMP-16-10 | Khay chữ | Khung chơi | các chữ cái | Input | Disable chữ đã dùng | Ẩn khi sai, đúng hoặc đã xem đáp án |
| CMP-16-11 | Khu vườn | Dưới khung | `Từ N: nở hoa / ra lá / cây khô / chưa xong` | System | Hoa: đúng ngay; lá: có sai hoặc gợi ý; khô: xem đáp án | |
| CMP-16-12 | Bong bóng nghĩa | Dưới vườn | nghĩa; câu ví dụ khi bấm | Display | | |
| CMP-16-13 | Nút trợ giúp | Bệ | "🔊 Nghe · Miễn phí", "📖 Câu ví dụ · Miễn phí", "💡 Mở 1 chữ · Còn N lần / Phần còn lại tự ghép", "💡 Hết gợi ý · Cách lấy thêm" | Input | | Đang chơi |
| CMP-16-14 | Khối sai | Bệ | "Chưa đúng. Ô đỏ đang sai chữ." · "Giữ chữ đúng, thử lại" · "Xem đáp án (từ này không có XP)" | Input | Nút xem đáp án khi sai ≥ 2 | |
| CMP-16-15 | Khối đáp án | Bệ | từ, câu ví dụ, "🔊" (`Nghe lại`), "Trồng cây tiếp theo" / "Xem khu vườn" | System | | Đúng hoặc đã xem đáp án |
| CMP-16-16 | Toast thưởng | Khung chơi | "+N 💡 chuỗi M" | System | | Đạt mốc chuỗi |
| CMP-16-17 | Tổng kết | Kết quả | ★☆; "Ghép được x/y từ · +N XP"; "Gợi ý nhận thêm: +N 💡 (đang có M)"; "Kho gợi ý đã đầy."; "Ván này quá nhanh nên chưa được tính XP."; "Hôm nay bạn đã đạt trần XP từ game, vẫn chơi tiếp được." | System | Pháo giấy khi ≥ 2 sao | |
| CMP-16-18 | Nút sau ván | Kết quả | "Ôn N từ" (thêm " để nhận +2 💡" nếu N ≥ 3 và không phải ván ôn), "Ván mới", "Về bản đồ" | Input | "Ôn" chỉ khi có từ chưa đúng ngay | |
| CMP-16-19 | Danh sách từ | Kết quả | từ, nghĩa, " · nên ôn", "🔊" | Display | Từ cần ôn lên đầu; từ xem đáp án viền đỏ | |

#### D. Realistic Sample Data

| Từ | Nghĩa | Loại | Chủ đề | Câu ví dụ | Kết quả |
|---|---|---|---|---|---|
| bread | bánh mì | n | food | We have bread for breakfast. | hoa |
| doctor | bác sĩ | n | jobs | The doctor helps sick people. | lá |
| passport | hộ chiếu | n | travel | Do not forget your passport. | cây khô |
| bus | xe buýt | n | travel | I go to school by bus. | biên 3 chữ |
| afternoon | buổi chiều | n | time | See you this afternoon. | biên dài (9 chữ; giới hạn 10) |
| happy | vui vẻ | adj | feelings | I am happy today. | chưa xong |

Rỗng: chủ đề 0/N đã học, 0 sao; kho 0 gợi ý.

#### E. UI States
- **Loading:** bản đồ "Đang mở bản đồ…"; chia ván "Đang gieo hạt…".
- **Thiếu từ:** về bản đồ, "Chưa đủ từ cho lựa chọn này. Bạn chọn chủ đề khác nhé."
- **Error bản đồ:** "Không tải được bản đồ. Kiểm tra mạng rồi thử lại." hoặc "Game đang được cập nhật. Bạn thử lại sau ít phút nhé." + "Thử lại".
- **Error chia ván:** câu lỗi như SCR-15, nút "Thử lại", "Về bản đồ".
- **Mất mạng trong ván:** "Mất kết nối." + "Thử lại"; bàn giữ nguyên, khoá thao tác; gửi lại không trừ gợi ý hai lần.
- **Ván hỏng (404/409):** "Ván này không còn chơi tiếp được." + "Về bản đồ".

#### F. Interaction & Responsive
- Chạm chữ trên khay để điền ô trống đầu tiên; chạm ô để trả. Bàn phím: gõ chữ cái, Backspace trả chữ cuối; nút tiếp tục được focus sẵn.
- Đúng thì đọc phát âm. Giảm chuyển động (cài đặt app hoặc thiết bị) tắt hiệu ứng.
- Cột tối đa 440 px; màn ≥ 600 × 700 hiện khung cỡ điện thoại; cao ≤ 700 px thu nhỏ ô, khay, vườn. Ô chữ co theo độ dài từ. Không cuộn ở 360 × 640 với từ 10 chữ: `[TBD]` chưa kiểm.

---

## 6.5.17. `SCR-17` — Tìm từ

#### A. Screen Info
- **Screen ID / Kiểu:** SCR-17 / Full Page (phủ kín)
- **Design Mode:** `STRICT`
- **Quyền:** ROLE-02 · **FR:** FR-103, 105, 106
- **Vào → Ra:** SCR-14 → chọn độ khó, chủ đề → ván → kết quả → ván mới hoặc màn chọn; đấu → SCR-21
- **Primary Action:** "▶ Oánh solo" hoặc một chủ đề; trong ván: khoanh từ
- **Above-the-fold:** (1) tiến độ và thời gian; (2) bảng chữ; (3) danh sách gợi nghĩa

**Luật đang chạy**

| Mức | Bảng | Số từ | Hướng | Danh sách hiện |
|---|---|---|---|---|
| Dễ (mặc định) | 8×8 | 5 | ngang, dọc (xuôi) | nghĩa và từ tiếng Anh |
| Vừa | 9×9 | 6 | thêm 2 chéo xuôi | nghĩa, chữ đầu, số ô |
| Khó | 10×10 | 8 | đủ 8 hướng | nghĩa, số ô |

- Chủ đề thiếu từ thì ván ít từ hơn, tối thiểu 3. Không từ nào nằm trong từ khác (kể cả đọc ngược); bảng tránh chuỗi tục tiếng Anh.
- Không giới hạn thời gian (đồng hồ đếm lên, dừng khi ẩn tab), không tim. Đọc ngược vẫn tính.
- Gợi ý không giới hạn: chỉ vào chữ đầu của từ chưa tìm đầu tiên; hỏi lại cùng từ không tính thêm.
- Sao: không gợi ý 3; 1–2 từ được gợi ý 2; còn lại 1.
- Kết thúc khi tìm đủ.

#### B. Layout
- **Màn chọn:** khung chung ("Tìm từ", "Đọc nghĩa, khoanh từ trong bảng chữ.") → nhóm độ khó và câu mô tả mức → "▶ Oánh solo" → đấu → thưởng → đường chủ đề.
- **Trong ván:** thanh trên (✕, tiến độ, x/y, đồng hồ) → dải thông tin → bảng chữ → danh sách 2 cột → nút gợi ý.
- **Kết quả:** linh vật, sao, tiêu đề, tóm tắt, XP → danh sách ôn → nút dính đáy.

#### C. UI Components

| ID | Thành phần & Loại | Vị trí | Label | Nguồn | Ràng buộc UI | Điều kiện / Lỗi |
|---|---|---|---|---|---|---|
| CMP-17-01 | Nhóm độ khó | Màn chọn | "Dễ · 5 từ", "Vừa · 6 từ", "Khó · 8 từ"; mô tả: "Thấy sẵn từ tiếng Anh. Chỉ nằm ngang và dọc." / "Đọc nghĩa, biết chữ đầu. Có thêm đường chéo." / "Chỉ có nghĩa và số chữ. Đủ 8 hướng." | Input | Chọn một | |
| CMP-17-02 | Nút trộn | Màn chọn | "▶ Oánh solo" + "🌈 Trộn tất cả · N từ" | Input | | Số từ ẩn khi chưa tải |
| CMP-17-03 | Chủ đề | Màn chọn | tên Việt, "N từ" | System | Chỉ chủ đề ≥ 3 từ | Không tải được thì chỉ còn trộn |
| CMP-17-04 | Thanh trên | Trong ván | "✕" (`Thoát ván`), thanh `Từ đã tìm`, "x/y", "m:ss" | System | "✕" về màn chọn ngay | |
| CMP-17-05 | Dải thông tin | Trên bảng | "Kéo ngón tay qua các chữ cái" / "hoặc chạm chữ đầu rồi chạm chữ cuối"; chữ đang khoanh; "từ · nghĩa" + câu ví dụ; "“xyz” không có trong danh sách. Thử lại nhé."; "Tìm chữ “B” đang nhấp nháy" / "Từ có nghĩa: …" | System | `aria-live` | |
| CMP-17-06 | Bảng chữ (grid) | Giữa | nhãn "Bảng chữ cái, dùng phím mũi tên để di chuyển, Enter để chọn chữ đầu và chữ cuối" | Input | Mỗi từ đã tìm một vệt màu (8 màu) | |
| CMP-17-07 | Thẻ gợi nghĩa | Dưới bảng | nghĩa + gợi ý theo mức; đã tìm: "từ 🔊" | Input | Bấm để nghe chỉ khi đã tìm | |
| CMP-17-08 | Nút gợi ý | Cuối | "💡 Gợi ý một từ" | Input | | |
| CMP-17-09 | Kết quả | Toàn màn | `N sao`; "Tìm đủ N từ"; "Dễ/Vừa/Khó · m:ss · N lần gợi ý / không cần gợi ý" | System | | |
| CMP-17-10 | Dòng XP | Kết quả | như CMP-15-14, câu chưa đủ: "Tìm đủ các từ để được XP." | System | | |
| CMP-17-11 | Danh sách ôn | Kết quả | "từ · nghĩa", câu ví dụ, " · đã dùng gợi ý", "🔊" | Display | | |
| CMP-17-12 | Nút sau ván | Đáy | "Ván mới" (giữ mức, chủ đề), "Đổi độ khó, chủ đề" | Input | | |

#### D. Realistic Sample Data

| Từ | Nghĩa | Mức Dễ / Vừa / Khó hiện | Câu ví dụ | Trạng thái |
|---|---|---|---|---|
| tiger | con hổ | tiger / t _ _ _ _ / _ _ _ _ _ | The tiger is big. | đã tìm |
| lemon | quả chanh vàng | lemon / l _ _ _ _ / _ _ _ _ _ | Add some lemon to the tea. | đã dùng gợi ý |
| kitchen | phòng bếp | kitchen / k _ _ _ _ _ _ / … | Mum is in the kitchen. | chưa tìm (7 chữ) |
| bus | xe buýt | bus / b _ _ / _ _ _ | I go to school by bus. | biên 3 chữ |
| waiter | nhân viên phục vụ nam | waiter / w _ _ _ _ _ / … | The waiter brings the menu. | nghĩa dài |

#### E. UI States
- **Loading:** "Đang chia từ…" + "Quay lại".
- **Thiếu từ:** về màn chọn, "Chủ đề này chưa đủ từ. Bạn chọn chủ đề khác nhé."
- **Error:** câu lỗi như SCR-15, nút "Thử lại" / "Chơi ván mới", "Quay lại".
- **Success:** kết quả sau 1,4 giây từ khi tìm đủ.

#### F. Interaction & Responsive
- Kéo (vệt bắt vào hướng gần nhất trong 8 hướng) hoặc chạm hai đầu; kéo dưới nửa ô vẫn là chạm; chạm lại chữ đầu để bỏ.
- Bàn phím: mũi tên di chuyển, Enter/Space chọn, Esc bỏ chọn. Trình đọc màn hình nghe "Nghĩa: …, N chữ cái".
- Cột tối đa khoảng 428 px, cuộn dọc; bảng vuông tối đa 52% chiều cao màn, tối thiểu 320 px (hoặc bề ngang); chặn cuộn khi kéo trên bảng.
- Màn trong ván và kết quả có giao diện tối khi thiết bị đặt chế độ tối.

---

## 6.5.18. `SCR-18` — Bắn chữ

#### A. Screen Info
- **Screen ID / Kiểu:** SCR-18 / Full Page (phủ kín; phần phía sau bị khoá focus)
- **Design Mode:** `STRICT`
- **Quyền:** ROLE-02 · **FR:** FR-104, 105, 106
- **Vào → Ra:** SCR-14 → màn bắt đầu → ván → kết quả → chơi lại hoặc SCR-14. Không có đấu
- **Primary Action:** "▶ Oánh solo"; trong ván: ngắm và bắn
- **Above-the-fold:** (1) bảng bóng và vạch; (2) nghĩa trên đạn; (3) tim và điểm

**Luật đang chạy**

| Hạng mục | Giá trị |
|---|---|
| Lô từ | 80 từ (tối thiểu 50), 3 đến 8 chữ a-z, cấp tối đa trình độ + 1, không trùng từ hoặc nghĩa; hết lô thì lặp |
| Bảng | Hàng xen kẽ 6 và 5 bóng, 4 màu kèm ký hiệu ● ▲ ■ ◆; mở đầu 5 hàng, giữ tối thiểu 4, tối đa 9 |
| Trần | Trôi liên tục: 9 giây một hàng, mỗi phút nhanh thêm 1 giây, thấp nhất 5 giây |
| Ngắm | Góc 12° đến 168°, bật tường |
| Trúng | Nổ bóng và chùm cùng màu dính liền; bóng mất chỗ bám rơi |
| Trượt | Đạn thành bóng đá xám; chuỗi về 0; khoanh bóng đúng 1,4 giây |
| Điểm | (10 × bóng nổ + 20 × bóng rơi) × min(5, 1 + ⌊chuỗi/2⌋); sạch bảng +500 |
| Bóng nổ | Mỗi 4 lần đúng liền; xoá mọi bóng trong bán kính 140; trượt vẫn giữ |
| Tim | 3; mỗi lần bảng vượt 9 hàng mất 1 tim (giữ 8 hàng trên) |
| Kết thúc | Hết tim, hoặc người chơi tự kết thúc. Không giới hạn giờ |

#### B. Layout
- **Bắt đầu:** khung chung ("Bắn chữ", "Bắn vào từ tiếng Anh đúng nghĩa.") → "▶ Oánh solo" → dòng thưởng (kèm "🏆 Kỷ lục: N" nếu có) → 3 luật còn lại.
- **Trong ván:** thanh trên (✕, ❚❚, điểm, tim) → sân chơi (bảng, đường ngắm, vạch, đạn, "Đổi") → linh vật và một dòng thông báo.
- **Kết quả:** tiêu đề, 3 chỉ số, kỷ lục, XP, nút, từ trượt.

#### C. UI Components

| ID | Thành phần & Loại | Vị trí | Label | Nguồn | Ràng buộc UI | Điều kiện / Lỗi |
|---|---|---|---|---|---|---|
| CMP-18-01 | Nút bắt đầu | Màn đầu | "▶ Oánh solo" → "Đang chia từ…" | Input | Disable khi đang tải | |
| CMP-18-02 | Luật | Màn đầu | 🎯 "Đúng thì nổ cả chùm cùng màu." · 💣 "Đúng 4 lần liền được bóng nổ." · ❤️ "Bóng chạm vạch mất 1 tim. Hết tim là hết ván." | Display | | |
| CMP-18-03 | Thoát, tạm dừng | Thanh trên | "✕" (`Thoát`), "❚❚" (`Tạm dừng`) | Input | | |
| CMP-18-04 | Điểm, chuỗi | Thanh trên | số, "xN" | System | "x" khi chuỗi ≥ 2 | |
| CMP-18-05 | Tim | Thanh trên | "♥♥♥" (`Còn N tim`) | System | Tim mất chuyển xám | |
| CMP-18-06 | Bóng | Sân | từ tiếng Anh + ký hiệu màu | System | Bóng đá: xám, không chữ; chữ ≥ 11 px | |
| CMP-18-07 | Đường chấm ngắm, vạch | Sân | | System | Vạch cảnh báo khi đủ 9 hàng | |
| CMP-18-08 | Đạn | Bệ | nghĩa tiếng Việt | System | Có dấu hiệu riêng khi là bóng nổ | |
| CMP-18-09 | Nút đổi đạn | Cạnh bệ | "Đổi" + nghĩa kế; nhãn "Đổi đạn, đạn kế tiếp: …" / "Không còn đạn để đổi" | Input | Disable khi không còn đạn kế, đạn đang bay | |
| CMP-18-10 | Dòng thông báo | Dưới sân | "Kéo để ngắm, thả để bắn" · "từ = nghĩa" · "nghĩa là từ" · "Có bóng nổ!" · "Sạch bảng! +500" | System | `aria-live` | |
| CMP-18-11 | Thẻ mất tim | Giữa | "Ối, mất 1 tim!" · "Cố lên nhé!" / "Tim cuối rồi!" | System | Tự ẩn sau 1,7 giây | Còn tim |
| CMP-18-12 | Hộp tạm dừng | Phủ | "Tạm dừng" · "Tiếp tục" · "Thoát" | Input | Che bảng và đạn | |
| CMP-18-13 | Hộp xác nhận thoát | Phủ | "Kết thúc ván?" · "Kết thúc ván này? Bạn vẫn được tính XP." · "Ở lại" · "Kết thúc" | Input | | |
| CMP-18-14 | Kết quả | Toàn màn | "Hết tim!" / "Kết thúc ván"; "điểm", "phát đúng" x/y, "chuỗi dài nhất"; "Kỷ lục mới: N!" / "Kỷ lục: N" | System | Kỷ lục lưu trên máy | |
| CMP-18-15 | XP | Kết quả | "+N XP (x/y hôm nay)" (kèm ". Một số từ bắn quá nhanh nên chưa được tính.") · "+N XP. Hôm nay bạn đã đạt trần XP từ game." · "Thưởng ván đầu ngày +N XP" · thanh `XP game hôm nay` | System | | |
| CMP-18-16 | Nút, từ trượt | Kết quả | "Chơi lại", "Về danh sách game"; tối đa 6 từ trượt (từ, nghĩa) | Input | Ẩn danh sách khi không trượt | |

#### D. Realistic Sample Data

| Từ | Nghĩa | Màu/ký hiệu | Trạng thái |
|---|---|---|---|
| mother | mẹ | xanh ● | nghĩa ngắn nhất |
| apple | quả táo | vàng ▲ | trúng |
| sister | chị gái, em gái | xanh lá ■ | trượt |
| waiter | nhân viên phục vụ nam | đỏ ◆ | nghĩa dài trên đạn |
| passport | hộ chiếu | xanh ● | biên 8 chữ |
| (không có) | | xám | bóng đá |

Biên: 0 điểm, 0/0 phát (thoát ngay), 0 tim.

#### E. UI States
- **Thiếu từ (409):** "Chưa đủ từ cho game này." + "Về danh sách game".
- **404:** "Game đang tắt. Bạn quay lại sau nhé!"
- **Lỗi khác:** "Không tải được ván chơi. Kiểm tra mạng rồi thử lại." + "Thử lại".
- **Nộp:** "Đang lưu XP…"; lỗi "Chưa lưu được XP." + "Thử lại" (ẩn nếu bị từ chối hẳn). Điểm và từ trượt vẫn hiện.
- **Paused:** trần đứng, sân bị che.

#### F. Interaction & Responsive
- Cảm ứng: giữ, kéo để ngắm, thả để bắn; thả dưới bệ thì huỷ. Chuột: rê là ngắm, thả nút trái là bắn.
- Bàn phím: ←/→ xoay 2° (Shift 10°), Space/Enter bắn, X đổi đạn, Esc tạm dừng.
- Ẩn tab hoặc cửa sổ mất focus thì tạm dừng.
- Sân co đều theo khung, rộng tối đa 430 px, giữ tỉ lệ. Giảm chuyển động (theo `data-motion` của app): đạn đến ngay, bỏ hiệu ứng nổ, rơi; trần vẫn trôi.

---

## 6.5.19. `SCR-19` — Đấu Ghép chữ (và khung đấu chung cho SCR-19..21)

#### A. Screen Info
- **Screen ID / Kiểu:** SCR-19 / Full Page (phủ kín)
- **Design Mode:** `STRICT`
- **Quyền:** ROLE-02; đúng 2 người; không chat, không ghép người lạ · **FR:** FR-110..115
- **Vào → Ra:** "⚔️ Rủ bạn so tài" ở SCR-16, hoặc link `/games/ghepchu/duel?code=XXXXXX` (khách đăng nhập xong được đưa lại đúng link) → về SCR-16 ("Về Ghép chữ"). Mã của game khác mở đúng game đó
- **Primary Action:** "Tạo phòng" → "Bắt đầu"/"Sẵn sàng" → "Nộp" → "Đấu lại"
- **Above-the-fold (khi chơi):** (1) thời gian; (2) tỉ số; (3) nghĩa và ô chữ

**Các pha của khung chung**

| Pha | Điều kiện | Hiển thị |
|---|---|---|
| Lobby | Chưa vào phòng | Chọn chủ đề, tạo hoặc nhập mã |
| Waiting | Trong phòng, chưa có trận | Mã, link, 2 người chơi |
| Countdown | 3 giây | "VS", số đếm, "Đi!", "Chuẩn bị nhé!" |
| Play | Theo từng game | |
| Reconnect | Mình hoặc bạn mất mạng | Dải cảnh báo, trận vẫn chạy; giữ chỗ 30 giây |
| Result | Trận xong hoặc huỷ | Thắng/thua/hoà, XP, đấu lại |

**Luật chung:** mã 6 ký tự (không có I, O, 0, 1); phòng tự đóng sau 10 phút không bắt đầu; tối đa 10 lần sai mã mỗi phút; một người ở một phòng; biệt danh tự sinh dạng "Mầm 4821"; kết nối mới thay kết nối cũ. Rời trận là thua ngay. Chưa ai có thao tác (hoặc lỗi do máy chủ, cả hai rớt) thì trận huỷ, không XP.

**Luật Ghép chữ đấu:** 10/15/20 từ; 30 giây mỗi từ (server nhận trễ 1 giây); mỗi từ nộp 1 lần, đủ ô mới nộp; đúng 1 điểm; mở đáp án khi cả hai nộp hoặc hết giờ, 3 giây sau sang từ mới; 2 lượt gợi ý mỗi người mỗi trận, tối đa theo từng từ, không dùng kho 💡; xin gợi ý khi chỉ còn ≤ 1 chữ sai/thiếu vẫn mất lượt; bằng điểm thì tổng thời gian các từ đúng ít hơn thắng, vẫn bằng thì hoà. Trình độ lấy theo người thấp hơn.

#### B. Layout
- **Lobby:** "✕" → tiêu đề "Đấu Ghép chữ", "2 người, cùng từ, cùng lúc" → thẻ Chủ đề + Số từ → "Tạo phòng" → thẻ "Có mã phòng?".
- **Waiting:** "Phòng chờ" + "✕" → thẻ mã → người chơi → cài đặt và luật → câu nhắc → nút chính.
- **Play:** thanh trên (✕, thanh giờ, "⏱ N") → tỉ số "Từ x/y" → ô chữ, khay → nghĩa → bệ nút.
- **Result:** linh vật → kết quả → điểm, XP → đấu lại → rời → danh sách từ → báo cáo → "Về Ghép chữ".

#### C. UI Components (CMP-19-01..17 dùng chung cho SCR-19..21)

| ID | Thành phần & Loại | Vị trí | Label | Nguồn | Ràng buộc UI | Điều kiện / Lỗi |
|---|---|---|---|---|---|---|
| CMP-19-01 | Chủ đề (chip) | Lobby | "Trộn tất cả" + chủ đề đủ từ | Input | Chọn một | Tải lỗi: chỉ còn trộn |
| CMP-19-02 | Nút tạo | Lobby | "Tạo phòng" | Input | Disable khi đang gửi | |
| CMP-19-03 | Ô mã + nút | Lobby | "Có mã phòng?", placeholder "Nhập 6 ký tự", "Vào" | Input | Tự viết hoa, bỏ ký tự lạ, nhận cả link dán | "Mã phòng có 6 ký tự. Bạn nhập đủ nhé."; đang gửi: "Đang vào phòng…" |
| CMP-19-04 | Quay lại phòng | Lobby | "Quay lại phòng <mã>" | System | | Lỗi đang ở trận khác và máy nhớ mã |
| CMP-19-05 | Thẻ mời | Waiting | "Mã phòng", mã, "Sao chép link mời" → "Đã sao chép link mời"; "Chọn cả đường link này rồi sao chép: …"; "Phòng tự đóng sau 10 phút không bắt đầu" | System | | |
| CMP-19-06 | Người chơi | Waiting | "Bạn"/biệt danh; "Chủ phòng"/"Khách"; "✓ Sẵn sàng" / "Chưa sẵn sàng" / "Mất kết nối"; "Đang chờ người chơi thứ hai…" | System | | |
| CMP-19-07 | Câu nhắc | Waiting | "Gửi mã hoặc link cho bạn mình để cùng chơi." / "Chờ bạn kia bấm Sẵn sàng." / "Bạn kia đã sẵn sàng." / "Chờ chủ phòng bấm Bắt đầu." / "Bấm Sẵn sàng khi bạn đã chuẩn bị xong." | System | | |
| CMP-19-08 | Nút phòng chờ | Đáy | Chủ: "Bắt đầu"; khách: "Sẵn sàng" / "Bỏ sẵn sàng" | Input | "Bắt đầu" chỉ bật khi khách đang kết nối và sẵn sàng | |
| CMP-19-09 | Đếm ngược | Toàn màn | `Bạn đấu với <biệt danh>`, "3, 2, 1", "Đi!", "Chuẩn bị nhé!" | System | | |
| CMP-19-10 | Hộp rời trận | Phủ | "Rời trận?" · "Rời bây giờ là bạn thua ngay và không được XP." · câu riêng của game · "Chơi tiếp" · "Rời trận" | Input | | Bấm "✕" trong trận |
| CMP-19-11 | Dải bạn mất mạng | Trong trận | "Bạn kia mất kết nối. Giữ chỗ N giây." + câu riêng | System | Không che bàn | |
| CMP-19-12 | Kết quả | Result | "Bạn thắng!" / "Bạn thua rồi" / "Hoà nhau!" / "Trận đã huỷ"; "Bạn x — y <biệt danh>"; "Bạn kia đã rời trận." / "Bạn kia mất kết nối quá lâu." / câu phân hoà / "Trận dừng giữa chừng. Không ai thắng, không tính XP." | System | Điểm ẩn khi huỷ | |
| CMP-19-13 | Dòng XP | Result | "+N XP" · "+N XP. Hôm nay bạn đã đạt trần 20 XP từ game." · "Đang tính XP…" · "Trận này không tính XP." · thưởng ván đầu | System | | |
| CMP-19-14 | Đấu lại | Result | "Đấu lại" → "Đã mời đấu lại"; "<biệt danh> muốn đấu lại!"; "Chờ bạn kia bấm Đấu lại."; "Bạn kia đang mất kết nối." | Input | Cần cả hai | Lỗi: "Chưa đấu lại được. Bạn kia không còn sẵn sàng." Bạn đã rời: "Bạn kia đã rời phòng." + "Về phòng chờ, mời bạn khác" |
| CMP-19-15 | Rời, quay về | Result | "Tạo hoặc vào phòng khác", "Về Ghép chữ / Lật thẻ / Tìm từ" | Input | | |
| CMP-19-16 | Nút báo cáo | Result | "Báo cáo hoặc chặn" → "Đã gửi báo cáo. Cảm ơn bạn." / "Đã chặn. Hai bạn sẽ không gặp lại nhau." | Input | Chặn thì ẩn "Đấu lại" | |
| CMP-19-17 | Bảng báo cáo | Phủ | "Báo cáo hoặc chặn <biệt danh>"; "Chơi gian", "Biệt danh không hay", "Lý do khác"; "Chặn người này" + "Hai bạn sẽ không vào chung phòng được nữa."; "Gửi", "Đóng" | Input | "Gửi" cần lý do hoặc chặn | "Chưa gửi được. Bạn kiểm tra mạng rồi thử lại." |
| CMP-19-18 | Số từ (chip) | Lobby | "Số từ": 10, 15, 20 | Input | Mặc định 10 | |
| CMP-19-19 | Cài đặt phòng | Waiting | "<chủ đề> · N từ · 30 giây mỗi từ"; "Mỗi từ nộp 1 lần. Đúng được 1 điểm. Bằng điểm thì ai nhanh hơn thắng." | Display | | |
| CMP-19-20 | Giờ và tỉ số | Play | "⏱ N", "Từ x/y", "Đang ghép" / "✓ Đã nộp" | System | Thanh giờ cảnh báo khi ≤ 5 giây | |
| CMP-19-21 | Ô chữ, khay, nghĩa | Play | như CMP-16-08..10, 12 | Input | Khoá khi đã nộp, hết giờ, mất mạng | Không phát âm trước khi mở đáp án |
| CMP-19-22 | Nút nộp, gợi ý | Bệ | "Điền đủ ô rồi nộp" / "Nộp" / "Hết giờ"; "💡 Mở 1 chữ" + "Còn N lượt cả trận" / "Hết lượt" / "Phần còn lại tự ghép"; "Mỗi từ chỉ nộp 1 lần." | Input | | |
| CMP-19-23 | Đã nộp | Bệ | "✓ Bạn ghép đúng!" / "✕ Chưa đúng."; "Đang mở đáp án…" / "Chờ bạn kia nộp…" | System | | |
| CMP-19-24 | Mở đáp án | Bệ | "Đáp án", "🔊", chữ mỗi người ("Không nộp"), "✓ Đúng"/"✕ Sai", "x,y giây", "Từ tiếp theo / Xem kết quả sau N giây" | System | | |
| CMP-19-25 | Từ trong trận | Result | từ, nghĩa, "Bạn ✓/✕", "Bạn kia ✓/✕", "🔊" | Display | Câu phân hoà: "Bằng điểm, người ghép đúng nhanh hơn thắng." | |

Câu rời trận (SCR-19): "Nếu chưa ai nộp từ nào thì trận được huỷ, không ai thua." Câu dải mất mạng: "Quá giờ thì bạn thắng. Trận được huỷ nếu chưa ai nộp từ nào hoặc do máy chủ gặp lỗi."

#### D. Realistic Sample Data

| Từ | Nghĩa | Bạn | Mầm 4821 | Trạng thái |
|---|---|---|---|---|
| bread | bánh mì | đúng, 6,2 giây | đúng, 8,0 giây | đã mở |
| doctor | bác sĩ | sai | Không nộp | đã mở |
| passport | hộ chiếu | đã nộp | đang ghép | đang chơi |
| afternoon | buổi chiều | | | biên dài |

Phòng mẫu: mã `K7M2QX`, chủ đề "Đồ ăn", 10 từ. Biên: phòng 1 người; 0–0.

#### E. UI States (chung cho SCR-19..21)
- **Loading:** "Đang mở…", "Đang vào phòng…", (SCR-19) "Đang mở từ…".
- **Không kết nối được:** "Chưa kết nối được. Đang thử lại…" + "Thử lại" (tự thử lại, giãn dần tối đa 10 giây).
- **Đấu tắt:** "Chưa vào được chế độ đấu đôi. Bạn thử lại sau nhé." · đang trong phòng: "Chế độ đấu đôi vừa tạm đóng. Bạn quay lại sau nhé."
- **Mất ghế:** "Bạn không còn trong phòng này. Thường là do mất kết nối quá lâu."
- **Bị thay:** "Bạn đang mở phòng này ở một tab hoặc thiết bị khác." + "Chơi ở đây".
- **Hết hạn:** "Phòng đã đóng vì để quá lâu."
- **Mình mất mạng:** "Mất kết nối. Đang nối lại…" (khi chơi thêm "Đồng hồ vẫn chạy.").
- **Lỗi vào phòng:** "Không tìm thấy phòng. Bạn kiểm tra lại mã, hoặc nhờ bạn mình tạo phòng mới." · "Phòng này đã đủ 2 người." · "Chủ đề này chưa đủ từ. Bạn chọn chủ đề khác nhé." · "Game đấu này đang tạm đóng. Bạn quay lại sau nhé." · "Bạn đang ở một trận chưa xong. Quay lại phòng đó để chơi tiếp, hoặc đợi trận kết thúc." · "Bạn nhập sai mã quá nhiều lần. Chờ 1 phút rồi thử lại nhé." · "Chế độ đấu đôi đang tạm đóng. Bạn quay lại sau nhé." · "Chưa kết nối được. Bạn kiểm tra mạng rồi thử lại."
- **Thao tác bị từ chối:** "Chưa gửi được. Bạn kiểm tra mạng rồi bấm lại nhé." · "Chưa bắt đầu được. Bạn kia cần đang kết nối và bấm Sẵn sàng." · "Bạn bấm nhanh quá. Chờ vài giây rồi thử lại." · "Hết giờ từ này rồi." · "Trận đã sang từ khác." · "Bạn đã hết gợi ý của trận này." · "Từ này không mở thêm được. Phần còn lại bạn tự ghép nhé." · "Bạn đã nộp từ này rồi." · "Bạn điền đủ các ô rồi mới nộp được." · "Chỉ còn nhiều nhất 1 chữ sai hoặc thiếu, bạn tự kiểm tra nhé. Đã tính 1 lượt gợi ý."

#### F. Interaction & Responsive
- Bàn phím khi chơi: gõ chữ, Backspace, Enter để nộp. Form mã nộp bằng Enter.
- Quay lại tab hoặc có mạng lại thì nối lại ngay. Tải lại trang giữ đúng phòng nhờ `?code=`.
- Cột tối đa 440 px. Rộng ≤ 359 px ẩn avatar; cao ≤ 640 px thu gọn ô, khay, ẩn linh vật, xếp nút "Nộp" và gợi ý cùng hàng.

---

## 6.5.20. `SCR-20` — Đấu Lật thẻ

#### A. Screen Info
- **Screen ID / Kiểu:** SCR-20 / Full Page · **Design Mode:** `STRICT`
- **Quyền, FR:** như SCR-19
- **Vào → Ra:** SCR-15 hoặc link `/games/memory/duel?code=` → "Về Lật thẻ"
- **Primary Action:** lật thẻ trong lượt mình
- **Above-the-fold:** (1) lượt của ai; (2) giờ và số cặp còn lại; (3) bàn 16 thẻ

**Luật:** một bàn 8 cặp, 4 cột, không xem trước; server chọn người đi trước; 15 giây mỗi lượt lật 2 thẻ (trễ 1 giây); trúng thì lấy cặp và được lượt 15 giây mới; sai thì hai thẻ ngửa 2 giây (đồng hồ dừng) rồi đổi lượt; hết giờ mất lượt; 6 lượt liền không ai lật thì kết thúc (chưa có cặp nào: huỷ); hết khi lấy đủ 8 cặp; nhiều cặp hơn thắng, bằng thì hoà; từ 1 đến 16 ký tự (cho phép cụm từ); kiểu thẻ theo cấu hình admin lúc bắt đầu.

#### B. Layout
- **Lobby, Waiting, Countdown, Result:** khung chung; tiêu đề "Đấu Lật thẻ", "2 người, chung một bàn, lật theo lượt"; không có tuỳ chọn số từ.
- **Play:** thanh trên (✕, "Còn N cặp", "⏱ Ns") → tỉ số → dòng lượt → bàn → dòng hướng dẫn.

#### C. UI Components (khung: CMP-19-01..17)

| ID | Thành phần & Loại | Vị trí | Label | Nguồn | Ràng buộc UI | Điều kiện / Lỗi |
|---|---|---|---|---|---|---|
| CMP-20-01 | Cài đặt phòng | Waiting | "<chủ đề> · 8 cặp · 15 giây mỗi lượt"; "Mỗi lượt 15 giây để lật 2 thẻ: một từ tiếng Anh, một nghĩa. Trúng cặp được lật tiếp. Ai nhiều cặp hơn thắng." | Display | | |
| CMP-20-02 | Thanh trên | Play | "Còn N cặp", "⏱ Ns" / "⏸" (`Đồng hồ tạm dừng`) | System | Cảnh báo khi ≤ 5 giây | |
| CMP-20-03 | Tỉ số | Play | "B Bạn · x : y · <biệt danh>" | System | Đánh dấu bên đang có lượt | |
| CMP-20-04 | Dòng lượt | Trên bàn | "Lượt của bạn" / "Lượt của <tên>" / "Trúng cặp! Bạn lật tiếp" / "<tên> trúng cặp, lật tiếp" / "Bạn/<tên> chưa khớp. Nhớ chỗ nhé!" / "Hết giờ!" / "Hết bàn! Đang tính kết quả…" | System | `aria-live` | |
| CMP-20-05 | Thẻ | Bàn | nhãn "Thẻ N, đang úp" / "Thẻ N: <chữ>" / "…, <người> đã lấy"; dấu "Bạn" / "Bạn kia" | Input | `aria-disabled` khi không được lật; tối đa 2 thẻ ngửa | |
| CMP-20-06 | Dòng hướng dẫn / lỗi | Đáy | "Lật 2 thẻ: từ tiếng Anh và nghĩa. Trúng cặp được lật tiếp." / "Nhìn kỹ thẻ <tên> lật và nhớ vị trí." | System | Lỗi thay chỗ | "Hết giờ, thẻ đó không được tính." · "Đã sang lượt khác rồi." · "Chưa đến lượt của bạn." · "Thẻ này chưa lật được." |
| CMP-20-07 | Các cặp | Result | từ, nghĩa, "Bạn" / <tên> / "Chưa ai lấy" | Display | Đủ 8 cặp | |

Rời trận: "Nếu chưa ai lật thẻ nào thì trận được huỷ, không ai thua." Dải mất mạng: "Quá giờ thì bạn thắng. Nếu chưa ai lật thẻ nào thì trận được huỷ."

#### D. Realistic Sample Data

| Vị trí | Mặt thẻ | Loại | Trạng thái |
|---|---|---|---|
| 1 | apple | từ | Bạn đã lấy |
| 7 | quả táo | nghĩa | Bạn đã lấy |
| 3 | tiger | từ | đang ngửa |
| 10 | nhân viên phục vụ nam | nghĩa | Bạn kia đã lấy (dài nhất) |
| 16 | (không gửi xuống máy) | | đang úp |

Biên: 4–4 hoà; 8–0.

#### E. UI States
- Theo SCR-19. Đếm ngược xong chưa nhận thẻ thì vẽ 16 thẻ úp. Mất mạng: không lật được, đồng hồ vẫn chạy.

#### F. Interaction & Responsive
- Chạm hoặc Enter/Space trên thẻ; focus giữ trên thẻ giữa các lượt. Không có phím tắt riêng.
- Bàn dùng cùng cách co như SCR-15; tên dài xuống dòng. Trình đọc màn hình được báo thẻ vừa lật. Giảm chuyển động: bỏ hiệu ứng lật.

---

## 6.5.21. `SCR-21` — Đấu Tìm từ

#### A. Screen Info
- **Screen ID / Kiểu:** SCR-21 / Full Page · **Design Mode:** `STRICT`
- **Quyền, FR:** như SCR-19
- **Vào → Ra:** SCR-17 hoặc link `/games/wordsearch/duel?code=` → "Về Tìm từ"
- **Primary Action:** khoanh từ trước đối thủ
- **Above-the-fold:** (1) giờ; (2) tỉ số; (3) bảng chữ

**Luật:** 120 giây, cảnh báo 10 giây cuối, không tạm dừng, trễ 1 giây; người thấp hơn ở A1 chơi Dễ (8×8, 5 từ), từ A2 chơi Vừa (9×9, 6 từ); không có mức Khó, không gợi ý; đến server trước được tính; khoanh sai không trừ điểm; tối đa 2 lần gửi mỗi giây; hết khi hết giờ hoặc hết từ; nhiều từ hơn thắng, bằng thì người đạt số đó trước, 0–0 hoà.

#### B. Layout
- **Khung chung:** tiêu đề "Đấu Tìm từ", "2 người, cùng bảng chữ, ai nhanh lấy trước"; không có tuỳ chọn mức.
- **Play:** thanh trên (✕, "Còn N từ", "⏱ Ns") → tỉ số → dòng trạng thái → bảng → danh sách → hướng dẫn.

#### C. UI Components (khung: CMP-19-01..17; bảng: như CMP-17-06)

| ID | Thành phần & Loại | Vị trí | Label | Nguồn | Ràng buộc UI | Điều kiện / Lỗi |
|---|---|---|---|---|---|---|
| CMP-21-01 | Cài đặt phòng | Waiting | "<chủ đề> · 120 giây · mức theo người có cấp thấp hơn"; "Ai tìm trước lấy từ đó. Khoanh sai không trừ điểm. Bằng số từ thì ai đạt trước thắng." | Display | | |
| CMP-21-02 | Thanh trên, tỉ số | Play | "Còn N từ", "⏱ Ns"; "Bạn x : y <tên>" | System | | |
| CMP-21-03 | Dòng trạng thái | Trên bảng | "Đang đua: tìm các từ trong bảng" / "Đang đua: tìm từ theo nghĩa" / chữ đang khoanh / "Bạn lấy được “word”" / "<tên> vừa lấy “word”" / "Hết giờ! Đang tính kết quả…" | System | | |
| CMP-21-04 | Lỗi khoanh | Dòng trạng thái | "Đoạn này không phải từ cần tìm." · "Từ này vừa có người lấy rồi." · "Hết giờ rồi, đoạn này không được tính." · "Trận chưa mở hoặc đã sang ván khác. Bạn khoanh lại nhé." · "Bạn khoanh nhanh quá. Chờ một chút rồi khoanh lại." · "Mất mạng nên chưa gửi được. Đoạn khoanh này không được tính." | System | `role=alert` | |
| CMP-21-05 | Thẻ từ | Dưới bảng | nghĩa + từ (Dễ) hoặc chữ đầu và ô trống (Vừa); đã lấy: "★ word · Bạn" / "● word · <tên>" | Input | Bạn: vàng ★; đối thủ: xanh ●; bấm nghe khi đã lấy | |
| CMP-21-06 | Hướng dẫn | Đáy | "Vuốt trên bảng, hoặc chạm chữ đầu rồi chữ cuối. Ai tìm trước lấy từ đó." | Display | | |
| CMP-21-07 | Vị trí và danh sách | Result | `Vị trí các từ trên bảng`; từ, nghĩa, "★ Bạn" / "● <tên>" / "Chưa ai lấy", "🔊"; câu phân hoà "Bằng số từ, người đạt trước thắng." | Display | | |

Rời trận: "Nếu chưa ai lấy được từ nào thì trận được huỷ, không ai thua." Dải mất mạng: "Trận còn giờ mà hết hạn giữ chỗ thì bạn thắng; hết 120 giây thì tính theo số từ. Trận được hủy nếu chưa ai lấy từ nào."

#### D. Realistic Sample Data

| Từ | Nghĩa | Hiện ở mức Vừa | Người lấy |
|---|---|---|---|
| tiger | con hổ | t _ _ _ _ | Bạn (★) |
| garden | khu vườn | g _ _ _ _ _ | Mầm 4821 (●) |
| kitchen | phòng bếp | k _ _ _ _ _ _ | chưa ai |
| bus | xe buýt | b _ _ | biên 3 chữ |

Biên: 0–0 hoà; chủ đề chỉ đủ 3 từ.

#### E. UI States
- Theo SCR-19; thêm "Đang mở bảng…". Mất mạng: "Mất kết nối. Đang nối lại… Đoạn khoanh lúc này không được tính, đồng hồ vẫn chạy."
- Từ người kia lấy không phát âm cho mình; từ mình lấy được đọc.

#### F. Interaction & Responsive
- Kéo, chạm hai đầu, hoặc bàn phím như SCR-17.
- Cột tối đa 440 px, cuộn dọc; luôn giao diện sáng; danh sách 2 cột; bảng vị trí ở kết quả rộng tối đa 320 px.

---

## Khác biệt giữa spec FEAT và code (ghi theo code)

| # | FEAT | Spec nói | Code làm |
|---|---|---|---|
| 1 | 021 | Nút "Bắt đầu", 4 dòng luật | Nút "▶ Oánh solo"; dòng luật 1 là câu dẫn, 3 dòng còn lại là danh sách |
| 2 | 021 | Từ trượt dạng "từ · nghĩa" | Từ in đậm và nghĩa, không có dấu "·" |
| 3 | 022 | Kho từ ≥ 800 (A1 ≥ 300, A2 ≥ 300, B1 ≥ 200) | `content/vocab` có A1 308, A2 86, không có file B1; số từ trong DB `[TBD]` |
| 4 | 022, 019 | Chưa đăng nhập thấy lời mời | Web chuyển về `/welcome` |
| 5 | 019 | Ba game; XP cố định; XP game không vào tổng XP | Bốn game; XP cấu hình được và cộng vào tổng (FEAT-032) |
| 6 | 029 | Công tắc riêng của game đấu mới mặc định tắt | Mặc định bật (`DUEL_MEMORY_ENABLED`, `DUEL_WORDSEARCH_ENABLED` khác `false`) |
| 7 | 029 | Lời mời game mới ghi cần app bản mới hoặc chơi web | Web chỉ sao chép link, không kèm câu nhắc |
| 8 | 029 | Lối vào hiện "Đang kiểm tra đấu online" | "Đang mở…" |
| 9 | 029, 030 | Trần 20 XP cố định | Trần mặc định 20, admin chỉnh được |

## Lệch với srs.md (không sửa srs.md)

1. Mục 1.3 ghi chưa quy ước phím tắt; SCR-16, 17, 18, 19 có phím tắt riêng.
2. Mục 1.2 ghi chỉ Light; Tìm từ một người có giao diện tối theo `prefers-color-scheme`.
3. Mục 6.6 ghi "Game bị tắt → ẩn khỏi danh sách"; `/games` là danh sách cố định, chỉ lối vào đấu được ẩn.
4. Mục 6.6 ghi luồng `POST /games/rounds`; Bắn chữ dùng `/games/ban-chu/rounds`.
5. BR-06 ghi `level ≤ trình độ`; code được mở lên một cấp khi thiếu từ, Bắn chữ luôn cho phép trình độ + 1.
6. MSG-10, MSG-11 khác chữ thật (xem mục E từng màn).
7. Mục 1.3 ghi Loading dùng skeleton; game dùng linh vật và chữ.
