# Report 5: PO Decision Register

PO: grace. **Đang mở** trừ phần ghi "ĐÃ CHỐT". Audit không chọn thay. Nguồn "chat 2026-12-23" là người dùng phiên Ghép chữ trả lời "chốt spec" và "làm cho cả app và web"; nếu người đó không phải grace thì các dòng ĐÃ CHỐT cần grace xác nhận. Cột FE/BE/DB là phần bị ảnh hưởng.

## PD-01 · Thứ tự merge các việc game đang dở (GAP-07) — chặn mọi việc sửa
| Phương án | Được | Mất | Ảnh hưởng |
|---|---|---|---|
| A. latthe → timtu → FEAT-022 → refactor FEAT-021 | Theo phụ thuộc đã ghi trong spec 022 | Refactor phải làm lại trên mã lớn hơn; Bắn chữ chậm | FE, BE, DB |
| B. Refactor FEAT-021 (R01-R06) trước | Ba nhánh sau viết vào cấu trúc đích | Ba nhánh dở phải chuyển tay | FE, BE |
| C. Dừng một nhánh | Ít xung đột | Mất tính năng nhánh đó | tuỳ |
Kèm: bỏ hay merge `ghepchu-longer-round`; `memory-feel` gộp vào `latthe` hay bỏ.

**ĐÃ CHỐT một phần** (chat 2026-12-23, `F22/spec.md` mục 8): FEAT-022 làm sau `latthe-stages` và `timtu`; không merge `ghepchu-longer-round`. Thứ tự với refactor FEAT-021 vẫn mở.

## PD-02 · Sửa lỗi bản hiện tại hay chờ bản mới (GAP-01, 02, 04, 16, 17)
| Phương án | Được | Mất |
|---|---|---|
| A. Sửa ngay GAP-01, 02 trên khung chung | Người học đỡ mất ván sớm | Có thể phải giải quyết xung đột với `latthe` |
| B. Gộp vào bản mới | Làm một lần | Lỗi ở production thêm một thời gian |
Ảnh hưởng: chủ yếu FE.

## PD-03 · Duyệt nghĩa trước khi xuất bản (GAP-05)
| Phương án | Được | Mất | Ảnh hưởng |
|---|---|---|---|
| A. Seed `draft`, chỉ xuất bản từ đã duyệt (`reviewed_by`) | Đúng ADR | Game thiếu từ đến khi duyệt; cần công cụ duyệt | BE, content |
| B. Giữ tự xuất bản, duyệt trên PR nội dung trước khi merge (cách FEAT-022) | Không cần công cụ | Phụ thuộc kỷ luật; 210 từ cũ vẫn chưa rà; phải sửa ADR | content, docs |
| C. Như hiện tại | Không tốn công | Rủi ro dạy sai | |

**ĐÃ CHỐT cho từ mới của FEAT-022** (chat 2026-12-23, `F22/spec.md` mục 5): phương án B. 210 từ cũ và việc sửa ADR 0004 vẫn mở.

## PD-04 · Phạm vi mobile (GAP-06)
(a) Xác nhận và commit quy tắc "mọi game có web và app". (b) Android: chỉ iOS (Q13, chỉ chốt cho Bắn chữ) hay cả Android khi chưa có máy thử.
A. iOS trước cho mọi game: an toàn, người Android chờ. B. Phát hành cả hai: rủi ro lỗi chưa thử. Ảnh hưởng: FE mobile, QA.

**ĐÃ CHỐT cho Ghép chữ** (chat 2026-12-23): web và app. Android và việc commit quy tắc vào CLAUDE.md vẫn mở.

**(a) ĐÃ CHỐT cho mọi game** (grace, phiên "game lật thẻ" 2026-12-23, "viết vào rule"): mọi game có web và app, trừ trường hợp grace chỉ định; game nào cũng dựa trên một game đã có. Đã ghi vào CLAUDE.md, chưa commit.

## PD-05 · XP game có vào tổng XP, mục tiêu ngày, streak? (GAP-13)
| Phương án | Được | Mất | Ảnh hưởng |
|---|---|---|---|
| A. Vào cả ba | Game có ý nghĩa | Cần chống gian lận chặt hơn (PD-06) | FE, BE, có thể DB |
| B. Chỉ tổng XP | Ít đổi | Streak không tính game | FE, BE |
| C. Giữ riêng | Không làm gì | Phải nói rõ trên UI | FE |

## PD-06 · Mức chống gian lận và giấu đáp án (GAP-11, 12; X2, X3)
| Phương án | Được | Mất | Ảnh hưởng |
|---|---|---|---|
| A. Chấp nhận tin client cho mọi game, sửa AC-V3, 5.2 | Đơn giản, khớp FEAT-022, Tìm từ mới | Ai cũng lấy được XP | docs |
| B. Đo giờ ở server + chốt mốc ngày ở server | Chặn gian lận rẻ, không đổi gameplay | Lệch múi giờ khi đi xa | BE, DB nếu lưu offset |
| C. Server giữ trạng thái và đáp án | Chặt nhất | Nhiều lần gọi mạng, Render ngủ | FE, BE, DB |
Nên quyết trước PD-05 A.

**ĐÃ CHỐT cho Ghép chữ** (chat 2026-12-23, `F22/spec.md` mục 2): client nhận cả từ, chống gian lận XP không phải mục tiêu; kho gợi ý do server giữ. Các game khác và trần ngày vẫn mở.

## PD-07 · Từ của ván bỏ dở và số từ nhớ (GAP-15, X1, X6)
(a) Ghi "đã gặp": khi chia (hiện tại) hay khi nộp (như Bắn chữ). (b) Nhớ 30 (Q2) hay 68 (Lật thẻ mới): chung một số hay riêng từng game. Riêng từng game giữ được Q2 nhưng thêm cấu hình. Ảnh hưởng BE.

**(a) Lật thẻ:** ghi khi nộp, chỉ từ đã hiện (grace yêu cầu sửa, 2026-12-23; cách làm do phiên thực hiện chọn, grace đổi được). Ghép chữ, Tìm từ và câu (b) vẫn mở.

## PD-08 · Trợ giúp khi kẹt và sao (GAP-03, X4, X5)
| Phương án | Được | Mất |
|---|---|---|
| A. Một kho gợi ý chung mọi game | Học một lần | Thêm DB, sửa hai spec đang dở |
| B. Mỗi game một luật (như các spec dở) | Hợp gameplay | Người học phải nhớ nhiều luật |
| C. Gợi ý miễn phí, chỉ trừ sao | Đơn giản | Dễ dựa gợi ý |
Kèm: chốt các giả định ở FEAT-022 mục 9 và XP Lật thẻ mới (1 XP mỗi 3 cặp).

**ĐÃ CHỐT cho Ghép chữ** (chat 2026-12-23, `F22/spec.md` mục 4, 9): kho gợi ý riêng, có giới hạn, không mua. Kho chung cho các game và cách tính sao vẫn mở.

## PD-09 · Vận hành không cần deploy (GAP-09, 10)
A. Cờ bằng biến môi trường cho từng game: rẻ, vẫn phải vào Render. B. Trang `/admin/games` (đang có ở `latthe`) thêm bật/tắt: tự phục vụ, cần DB. Riêng: ưu tiên tab Từ vựng ở `/admin` trước hay sau game mới.

**ĐÃ CHỐT cho kiểu bàn Lật thẻ** (grace, `lat-the-spec.md` AC10-AC11): admin chọn một trong 4 kiểu ở `/admin/games`. Bật/tắt game vẫn mở.

## PD-10 · Bắn chữ còn mở
Q25 thua có XP (đề xuất: có). Q26 giảm chuyển động trần vẫn trôi (đề xuất: có). Tốc độ 9s hay 7s một hàng (mục 10).

## PD-11 · Tương thích khi đổi hợp đồng (GAP-23)
A. Giữ trường cũ một phiên bản: an toàn, thêm mã. B. Đổi thẳng, deploy sát nhau: đơn giản, tab cũ lỗi. Bắt buộc A nếu đã có người dùng app TestFlight. Ảnh hưởng BE, FE.

## PD-12 · Game gốc làm căn cứ cho Ghép chữ
CLAUDE.md (chưa commit) đòi mỗi game có game gốc; FEAT-022 chưa nêu. PO chỉ định hoặc miễn. Ảnh hưởng thiết kế.

Vẫn mở: FEAT-022 được chốt mà chưa nêu game gốc. Ứng viên để PO xét (theo hiểu biết chung, chưa nghiên cứu): "4 Pics 1 Word" (ô chữ, khay chữ có chữ nhiễu, gợi ý có giới hạn), Hangman, Wordscapes; hoặc miễn.

## PD-13 · Đo lường (GAP-20)
Cần biết gì (số ván, tỉ lệ bỏ dở, từ hay sai)? A. Chỉ truy vấn `game_rounds`: không tốn, không thấy ván bỏ dở theo lý do. B. Log sự kiện: cần đặc tả và chính sách riêng tư.

## PD-14 · Luật gợi ý và ván ôn của Ghép chữ (GAP-26, GAP-27)
(a) "Mở 1 chữ" khi chỉ còn một ô trống: A. Không cho (đúng chữ AC5): người học luôn tự đặt ô cuối; có thể tốn lượt nhìn mà không dùng được. B. Cho (như code): đơn giản, sửa AC5 thành "tối đa số ô trống trừ 1".
(b) Ván ôn có thưởng chuỗi: A. Có: thêm động lực ôn. B. Không: khó cày gợi ý bằng cách ôn lại từ vừa xem.
Ảnh hưởng: shared, API, giao diện nút gợi ý.
