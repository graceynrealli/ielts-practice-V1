# Report 2: Ghép chữ (`ghepchu`)

Audit lại ngày 2026-12-23. Nền: `e6c0d37` (`git diff HEAD origin/main` rỗng, `origin/main` = `e193fd2`). Code Ghép chữ trên main **không đổi** từ lần audit trước.
Nhãn: xem [01-inventory.md](01-inventory.md). `gc` = `apps/web/components/games/ghepchu-game.tsx`; `F22` = `docs/planning/features/FEAT-022-ghep-chu-moi` (nhánh `docs/feat-022-ghepchu-moi`, commit `c2af4b0`).

**Spec:** main có FEAT-019 (V2). FEAT-022 (web và app) **đã được người dùng chốt trong chat ngày 2026-12-23**, chưa merge, file vẫn ghi "chờ grace chốt" (GAP-21).
**Việc dở (không tính là đã phát hành):** luật G01 ở `../ielts-practice-ghepchu-rules` và 184 từ A1 ở `../ielts-practice-ghepchu`, đều chưa commit. Lần audit này là tự audit: spec, luật và từ đó do cùng trợ lý viết.

## A. Tổng quan
| Mục | Hiện trạng (main) | Nhãn | Evidence / FEAT-022 |
|---|---|---|---|
| Mục đích | Ôn chính tả từ theo nghĩa | XM | FEAT-019 mục 3 |
| Gameplay | Hiện nghĩa Việt, lộ ~40% chữ, chạm chữ trong khay (2 chữ nhiễu) | XM | `ghepchu/puzzle.ts:15-23`. FEAT-022: lộ ~35% |
| Người chơi | Đã đăng nhập | XM | |
| Bắt đầu, kết thúc | Vào trang là chia ván; giải đúng đủ 3 từ | XM | `gc:36-46` |
| Chế độ | Một | XM | FEAT-022 thêm ván ôn |
| Game gốc làm căn cứ | Không tài liệu nào nêu, kể cả FEAT-022 đã chốt | CĐT, PO (PD-12) | CLAUDE.md mục Game (chưa commit) |

## B. Cấu trúc
| Mục | Hiện trạng | Nhãn | FEAT-022 |
|---|---|---|---|
| Level, stage, mở khoá | Không | CTK | Bản đồ chủ đề, mọi chủ đề mở |
| Số từ mỗi ván | 3 (`games.service.ts:12`) | XM | 10, 15, 20 |
| Hoàn thành | Đúng cả 3 | XM | Mọi từ đã giải hoặc đã xem đáp án |
| Bỏ qua | Không | CTK (GAP-03) | Xem đáp án sau 2 lần sai |
| Chơi lại, endless | Ván mới từ khác; không endless | XM | Thêm ôn từ cần ôn |

## C. Nội dung
| Mục | Hiện trạng | Nhãn |
|---|---|---|
| Kho trên main | 210 từ; 209 đủ điều kiện 4-8 chữ | XM |
| Kho bản dở | 394 từ (A1 308, A2 86); mọi từ ≤ 10 chữ, câu ví dụ chứa đúng từ | XM (đo, test nhánh `vocab-a1` 726 đạt) |
| Mục tiêu FEAT-022 | ≥ 800, B1 ≥ 200, mỗi chủ đề ≥ 20 | CTK (C02, C03 chưa làm) |
| Chủ đề | Có trong DB, game không cho chọn | CTK |
| Chọn từ | 70% cấp hiện tại, tránh 30 từ gần nhất; lỗi cấp GAP-14 | XM. Kế hoạch FEAT-022 chưa có việc sửa trước khi thêm B1 |
| Đáp án, biến thể | Chỉ đúng một chuỗi `word` | XM `puzzle.ts:30` |
| Nghĩa gần trùng | 394 từ có 5 phần nghĩa dùng chung ("to", "tươi", "sớm", "con đường", "thích") và cặp đơn/nhiều: sock/socks, shoe/shoes, tooth/teeth (do 184 từ mới thêm vào) | XM (đo), GAP-24 |
| Duyệt, sửa, gỡ | Nghĩa chưa rà; từ đã vào DB không sửa được | MT (GAP-05, GAP-09) |

## D. Thời gian
Không đồng hồ, không tạm dừng (CTK; không spec nào yêu cầu). Phản hồi đúng 0,9s, sai 0,7s (`gc`). `durationMs` do client gửi; dưới 1s mỗi từ không XP, trên 60 phút bị 400 (**XM**). FEAT-022 giữ cách đo này.

## E. Gợi ý
| Mục | Main | FEAT-022 (đã chốt) | Luật G01 (chưa commit) |
|---|---|---|---|
| Loại | Không có (CTK) | Mở 1 chữ; Nghe và Câu ví dụ miễn phí | chỉ có luật Mở 1 chữ |
| Ban đầu, tối đa | | 5, kho 10, 2 mỗi từ | `config.ts` khớp (XM) |
| Bổ sung | | chuỗi 3: +1; xong ván: +1; 3 sao: +2; ôn: +2; quà ngày: +3 | hàm có test (XM) |
| Khi hết | | vẫn chơi, chỉ cách lấy thêm | CTK (chưa có UI, API) |
| Mua | | Không | |

Lệch: AC5 ghi "không mở chữ trống cuối cùng", còn `hintTarget` vẫn mở ô trống cuối khi người học đã tự đặt đúng các ô khác (**MT**, GAP-26; đo: `coffee`, đã đặt `c`, `f` → mở vị trí 3).
Quà ngày: đổi `tzOffsetMinutes` nhận được **4 lần trong một ngày UTC** (đo, GAP-12). Chú thích trong `rules.ts` nói đổi múi giờ không nhận hai lần là sai.

## F. Thắng, thua
Không thua; sai thì trả chữ, thử lại không giới hạn (**XM** `gc:33-37`). Không mạng, không hết giờ. Thoát hoặc tải lại mất cả ván (**XM**, GAP-15). Server chấm lại đáp án khi nộp (**XM**, `countDone`). FEAT-022: giữ chữ đúng, xem đáp án sau 2 lần sai (CTK trên main).

## G. Điểm, thưởng
Main: XP 1 mỗi từ, chỉ khi xong cả ván, trần ngày 20 (**XM** `classic-xp.ts`, e2e). Không sao, chuỗi (CTK). Không vào tổng XP (GAP-13).
FEAT-022: XP theo từ tự giải; sao 90% / 60% / 50% (luật có test, **XM** ở nhánh dở). Chưa nói ván ôn có thưởng chuỗi không, và "ván gốc" của ván ôn-của-ván-ôn (**CĐT**, GAP-27).

## H. Độ khó
Một mức: lộ 40%, 2 chữ nhiễu, không đổi theo cấp hay độ dài (**XM**). Quy tắc tăng độ khó **CĐT** ở cả FEAT-019 và FEAT-022.

## I. Tiến trình
Lưu ván ở `game_rounds`; không lưu chữ đã đặt, không "đã học" (**XM**). Puzzle dựng lại từ `seed` khi chấm: đổi tỉ lệ lộ 0.4 → 0.35 (G02) làm ván đang chơi lúc deploy bị chấm sai (**XM** đọc `puzzlesFor`). FEAT-022 thêm ví gợi ý, sao, từ đã học (CTK).

## J. Máy trạng thái
Ván: `loading → playing(từ i) → result`; lỗi → `error → ván mới`. Mỗi từ: `idle → kiểm → right → từ kế | wrong → idle`. Lỗi mạng khi kiểm đi vào `wrong` (GAP-02). Không paused, lost, abandoned (`gc:12-49`).

## K. UX/UI
| Mục | Hiện trạng | Nhãn |
|---|---|---|
| Trước khi chơi | Không màn luật | CTK |
| Trong ván | "Từ i/3", nghĩa, ô, khay | XM |
| Đang kiểm | Không báo; server ngủ thì đứng im | XM |
| Kết quả | Không liệt kê từ đã ôn | XM |
| Người dùng đánh giá | "quá xấu, quá ít từ" | `F22/00-yeu-cau.md` |
| Bản mock mới | Bản đồ, vườn hoa, kho gợi ý; mới xem màn bản đồ và màn chơi trên Chrome headless | CXM |
| Bàn phím | Tab, Enter; không gõ chữ, không Backspace | XM |
| Âm thanh | Không | MT (GAP-18) |
| Mobile | Không có | MT với CLAUDE.md (GAP-06) |

## L. Lỗi và trường hợp biên
| Trường hợp | Hiện trạng |
|---|---|
| Mất mạng khi kiểm | Báo như sai, xoá bàn (**GAP-02**) |
| Mất mạng khi nộp | Mất 3 từ (**GAP-01**; `latthe-stages` đang sửa khung chung) |
| Bấm liên tục, nộp trùng | Khoá khi có phán quyết; nộp idempotent (**XM**) |
| Đọc trước đáp án | Main: client không nhận từ gốc (XM). FEAT-022 gửi cả từ (đã chốt, mục 2) |
| Đổi múi giờ | Vượt trần XP ngày (GAP-12); nhận quà FEAT-022 nhiều lần |
| Chữ lặp trong từ | Theo chỉ số, không lẫn (**XM**; `hintTarget` có test) |
| Từ bị gỡ giữa ván | `getWordsByIds` lọc mất, chỉ số lệch (CXM) |

## M. Monetization
Không có; FEAT-022 loại trừ mua gợi ý, quảng cáo, đổi XP. Không áp dụng.

## N. Vận hành
Main: không bật/tắt (GAP-10), không cấu hình, không analytics (GAP-20). `latthe-stages` đang thêm bảng `game_config` và `/admin` chỉ cho kiểu bàn Lật thẻ; FEAT-022 để số luật trong code, không có cờ tắt. **CTK**

## Sẵn sàng thực hiện FEAT-022
| Phụ thuộc | Trạng thái lúc audit |
|---|---|
| `latthe-stages` (tab Game, khung ván, `completeRound`) | Có trong worktree, **chưa commit**; đã dùng migration `0009` |
| `timtu`: `GET /games/topics`, `topic`, `exampleEn` | Mới có hợp đồng và phần shared, mobile; **chưa có code API** |
| `expo-speech` | Có trong `timtu` (chưa commit) |
