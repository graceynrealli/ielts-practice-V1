# Report 2: Bắn chữ (`banchu`)

Nhãn: xem [01-inventory.md](01-inventory.md). Nguồn: `docs/planning/features/FEAT-021-game-ban-chu/spec.md` (AC, Q) và `packages/shared/src/games/ban-chu/`.
**Chỉ luật thuần, cấu hình, schema và chữ đã có (kèm test). API, web, mobile chưa làm** (`tasks.md`: T07, T08, T12-T22). Mọi mục về giao diện, mạng, server dưới đây là đặc tả, chưa phải hành vi.

## A. Tổng quan
| Mục | Nội dung | Nhãn |
|---|---|---|
| Mục tiêu, gameplay | Đạn mang nghĩa Việt, bắn vào bóng mang từ Anh; trần trôi; trụ hết giờ | XM (spec mục 1, `engine.ts`) |
| Người chơi | Đã đăng nhập (AC bảng mục 2) | CTK ở UI/API |
| Bắt đầu/kết thúc | Nút "Bắt đầu" sau 4 dòng luật; hết giờ (thắng) hoặc hết 3 tim (thua) | XM luật `engine.ts:50-56,103`; CTK màn hình |
| Chế độ | Một | XM |
| Game gốc | Bắn bóng (bubble shooter) | XM spec mục 4 |

## B. Cấu trúc
Không level, chapter, mở khoá, bỏ qua (spec không có) . Mỗi ván một lô 50-80 từ; bảng mở đầu 5 hàng, tối thiểu 4, tối đa 9 (**XM** `config.ts:9,15`). Không endless: ván 120s. "Chơi lại" = ván mới (AC29, CTK).

## C. Nội dung
| Mục | Nội dung | Nhãn |
|---|---|---|
| Đủ điều kiện | 3-8 chữ, tối đa một cấp trên người học; 209/210 từ (A1: 124, đủ ngưỡng 50) | XM `deal.ts:18`, đếm |
| Không trùng | Không trùng `word`, không trùng phần nghĩa ngăn bởi dấu phẩy | XM `deal.ts:22-31` |
| Gần trùng nghĩa | "đường" và "con đường, phố" vẫn lọt; chờ T10 | CTK (GAP-24) |
| Hết lô | Từ được dùng lại | XM `board.ts` `drawWord` |
| Đáp án | Đúng bóng mang đúng `id` từ trên đạn | XM `turn.ts:95` |
| Quản lý, rà nghĩa | GAP-05, GAP-09; lệnh cập nhật nghĩa (Q16, T09) chưa làm | CTK |

## D. Thời gian
120s, người chơi không chọn (Q22); cảnh báo 10s; trần xuống một hàng mỗi 9s; hết giờ kết thúc ngay, đạn đang bay bỏ; không cộng/trừ giờ (Q19, Q21); tạm dừng đóng băng, che bảng, không giới hạn (AC37). Luật: **XM** (`engine.ts`, `config.ts:14`). Che bảng, tự dừng: **CTK**. Tốc độ 9s **chưa chốt** (spec mục 10, PD-10). Admin đặt thời lượng: chưa lên kế hoạch (Q22).

## E. Gợi ý
Không có hệ thống gợi ý. Trợ giúp gián tiếp: "Đổi" không giới hạn (AC16), đường ngắm (AC13), đáp án hiện khi trượt 1,4s (AC19). Spec không nói có gợi ý hay không: **CĐT** nhưng thiết kế hiện tại đủ để không kẹt (**XM** `rocksCrumbled`, `turn.ts:87`).

## F. Thắng, thua
Thắng: hết giờ còn ≥ 1 tim. Thua: mất tim thứ 3 (bảng quá 9 hàng). Trượt tạo bóng đá, không trừ điểm; không giới hạn số lần sai; không hồi sinh; chơi lại được. Thoát giữa ván: không XP (AC32). **XM** luật (`turn.ts:60-87`, `engine.ts`); xác nhận thoát **CTK**.

## G. Điểm, thưởng
Điểm = (10 × nổ + 20 × rơi) × min(5, 1+⌊chuỗi/2⌋); sạch bảng +500; bóng nổ mỗi 4 lần đúng liền. Điểm chỉ hiển thị, không lưu. XP 1 mỗi từ khác nhau, tối đa 8/ván, trần 20/ngày, tối đa 1 từ mỗi giây theo giờ server. **XM** luật (`turn.ts:36-58`, `xp.ts:10-11`); cộng XP ở server **CTK**. Không sao, huy hiệu, xếp hạng (ngoài phạm vi). Thua có XP: **PO** (Q25), `scoreBanChuRound` hiện không phân biệt thắng thua.

## H. Độ khó
Một mức. Độ khó đến từ cấp từ và tốc độ trần. Mô phỏng spec mục 10: đúng 50% thắng ~56%, đúng 80% thắng 100%, bắn bừa 0% (**CXM**, không tái chạy trong audit).

## I. Tiến trình
Dùng `game_rounds`, `game_word_seen`; chỉ ghi "đã gặp" khi nộp (Q17); không lưu điểm cao; ván bỏ dở mất; hết phiên giữa ván chơi hết rồi đăng nhập lại. **CTK**. Store hiện tại sẽ ném lỗi với `game = banchu` (`prisma-games-store.ts:72`), T07 phải sửa trước.

## J. Máy trạng thái
`phase: playing ⇄ paused → over`; trong `playing`: `ngắm → flight → land`; `banChuOutcome`: `won | lost | null` (**XM** `engine.ts:56,126`). Màn hình (spec mục 6): bắt đầu, đang tải, rỗng, lỗi, tắt, kết thúc, nộp lỗi: **CTK**.

## K. UX/UI
Đặc tả đầy đủ (AC34-AC48, AC53-AC57): sân rộng 390 co đều, chữ ≥ 11px từ 360×640, ký hiệu theo màu, bàn phím web, giảm chuyển động (Q26 **PO**), âm thanh web. Toàn bộ **CTK**; hình học và chữ **XM**. AC34 chưa thử thiết bị thật (**CXM**).

## L. Lỗi và trường hợp biên
| Trường hợp | Đặc tả | Code |
|---|---|---|
| Lỗi khi nộp | Giữ màn điểm, gửi lại đúng ván (mục 6) | CTK. Không được lặp lỗi GAP-01 |
| Nộp trùng, ván người khác | AC32, contract | CTK |
| Hết giờ đồng thời phát bắn | Đạn đang bay không tính | XM `tick` |
| Không còn từ bắn tới được | Đá vỡ, nạp lại | XM |
| Gian lận | Đáp án ở client, chấp nhận (Q3); giờ tính ở server | XM schema; `tzOffset` vẫn từ client (GAP-12) |
| App ra nền, tab ẩn | Tự tạm dừng | CTK |
| < 50 từ | 409 | CTK ở API |

## M. Monetization
Không có. **Không áp dụng**.

## N. Vận hành
Cờ `BAN_CHU_ENABLED` mặc định tắt (AC51): **CTK** (chưa có trong `render.yaml`). Config `mobilePlatforms: ["ios"]` (Q13). Thống kê, analytics, feedback: **CĐT**.
