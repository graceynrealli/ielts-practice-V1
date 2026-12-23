# Report 2: Tìm từ (`wordsearch`)

Nhãn và viết tắt: xem [01-inventory.md](01-inventory.md) và đầu [02-audit-lat-the.md](02-audit-lat-the.md). `ws` = `apps/web/components/games/wordsearch-game.tsx`, `grid` = `packages/shared/src/games/wordsearch/grid.ts`.
Bản dở: `feature/feat-019-timtu`, `tim-tu-spec.md` (grace duyệt mock 2026-12-23, **chờ chốt spec và hợp đồng**).

## A. Tổng quan
| Mục | Hiện trạng | Nhãn |
|---|---|---|
| Mục đích, gameplay | Tìm 5 từ tiếng Anh giấu trong bảng 8×8; chạm chữ đầu rồi chữ cuối | XM `svc:12,14`, `ws:16-24` |
| Người chơi | Đã đăng nhập | XM |
| Bắt đầu/kết thúc | Vào trang chia ván; đủ 5 từ thì nộp | XM |
| Chế độ | Một; bản dở: Dễ/Vừa/Khó và chọn chủ đề | |
| Game gốc | Word search cổ điển | CĐT trên main; có trong bản dở |

## B. Cấu trúc
Không level, không mở khoá, không bỏ qua, không endless (**CTK**). 5 từ mỗi ván; FEAT-019 ghi 4-6 từ, **bảng 7×7** trong khi code 8×8 (**MT**, GAP-21). Chơi lại = ván mới từ khác (**XM**). Bản dở: 8×8/5 từ, 9×9/6, 10×10/8.

## C. Nội dung
| Mục | Hiện trạng | Nhãn |
|---|---|---|
| Kho đủ điều kiện | 3-7 chữ: 206/210 (A1: 124) | XM |
| Chọn từ | Như các game khác (lỗi cấp GAP-14) | XM |
| Nghĩa tiếng Việt | **Không gửi xuống và không hiển thị**; FEAT-019 V3 yêu cầu "kèm nghĩa" | MT (GAP-04) `classic-api.ts` `WordSearchRound.words: string[]` |
| Từ ẩn ngoài ý muốn | Không kiểm tra. Đo 2000 ván A2: 13 ván có một từ xuất hiện 2 chỗ, 7 ván có từ nằm trong từ khác; 0 ván dựng lỗi | MT với AC-V4 (GAP-16) `grid:9-37` |
| Chữ lấp | Ngẫu nhiên đều a-z | XM `grid:36` |
| Đáp án hợp lệ | Đúng chuỗi của một từ trong danh sách, đọc xuôi hoặc ngược, ở bất kỳ vị trí nào | XM `lib/games/wordsearch-state.ts` |
| Quản lý nội dung | GAP-05, GAP-09 | |

## D. Thời gian
Không đồng hồ, không tạm dừng (**CTK**, FEAT-019 không yêu cầu). Dưới 5s không XP; trên 60 phút bị 400. Bản dở hiện thời gian ở màn kết thúc, không lưu.

## E. Gợi ý
Không có (**CTK**, GAP-03). Bản dở: chữ đầu nhấp nháy, **không giới hạn số lần**, chỉ ảnh hưởng số sao (0: 3 sao, 1-2: 2, còn lại 1); số lần gợi ý không lưu. Cách này khác hẳn kho gợi ý của FEAT-022 (PD-08).

## F. Thắng, thua
Không thua. Thắng khi đủ 5 từ. Chọn sai hoặc không thẳng hàng: chỉ bỏ chọn, **không báo** (**MT** AC-V4, `ws:23`). Thoát giữa ván mất hết. Server chỉ kiểm từ có trong đề (**XM** e2e); client đã có danh sách từ nên nộp được mà không tìm (GAP-11).

## G. Điểm, thưởng
XP 1 mỗi từ = 5 XP khi xong cả ván; thiếu từ = 0; trần 20/ngày (**XM** e2e). Không điểm, sao, chuỗi, huy hiệu, xếp hạng (**CTK**). Không vào tổng XP (GAP-13).

## H. Độ khó
Một mức: 5 hướng (phải, xuống, chéo xuống phải, trái, lên); không có chéo ngược (**XM** `grid:7`). Không điều chỉnh. Bản dở đặc tả 3 mức theo hướng và gợi ý hiển thị.

## I. Tiến trình
Như các game khác: `game_rounds`, từ đã gặp; không lưu từ đã tìm giữa chừng, không kỷ lục, không khôi phục (**CTK**). Lưới không lưu, chỉ lưu `seed`.

## J. Máy trạng thái
`loading → playing(chưa chọn ⇄ đã chọn chữ đầu) → result`; lỗi → `error → ván mới`. Server `started → completed`. Không PAUSED/LOST/ABANDONED.

## K. UX/UI
| Mục | Hiện trạng | Nhãn |
|---|---|---|
| Hướng dẫn | Một câu trên bảng | XM |
| Kéo ngón tay | **Không**; chỉ `onClick`, dù comment ghi kéo được và CSS đặt `touch-action: none` | XM `ws:7,48` (GAP-17) |
| Tiến độ | Từ đã tìm bị gạch | XM |
| Bàn phím, trình đọc | 64 nút tab tuần tự, `role="grid"` nhưng không có phím mũi tên | CXM |
| Ô ở 360px | Chia đều 8 cột; kích thước chạm thật chưa đo | CXM |
| Kết quả, loading, lỗi, rỗng | Khung chung như Lật thẻ | XM |
| Âm thanh, đường nối (mục 3.1 FEAT-019) | Không | MT (GAP-18) |

## L. Lỗi và trường hợp biên
Mất mạng khi nộp: mất kết quả (GAP-01). Kéo lại từ đã tìm: không tính lần hai (**XM** `ws:19`). Chạm cùng một ô hai lần: bỏ chọn (**XM**). Dựng bảng thất bại: 409, client hiện "Chưa đủ từ vựng" (thông báo sai nguyên nhân, **XM** `svc:103`, `client.ts`), và ván đó đã được ghi DB cùng từ "đã gặp" trước khi lỗi. Nộp trùng: idempotent. Gian lận: GAP-11, GAP-12.

## M. Monetization
Không có. **Không áp dụng**.

## N. Vận hành
Không bật/tắt, không cấu hình từ xa, không quản lý từ, không analytics (GAP-09, 10, 20). **CTK**
