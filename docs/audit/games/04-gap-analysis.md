# Report 4: Gap Analysis

Mức: CRITICAL (mất dữ liệu học, lộ bí mật, game không chạy), HIGH (người học bị hỏng trải nghiệm hoặc rủi ro phát hành lớn), MEDIUM, LOW.
Số lượng: **CRITICAL 0, HIGH 9, MEDIUM 13, LOW 6**. "Đề xuất" chưa được PO duyệt.
`svc` = `apps/api/src/games/games.service.ts`; `rr` = `apps/web/components/games/round-runner.tsx`.

## HIGH
### GAP-01 · G1, G2, G3 (web) · Nộp lỗi thì mất ván
- **Hiện tại:** nộp kết quả lỗi → "Thử lại" gọi `load()`, chia ván mới. Kết quả và XP mất.
- **Kỳ vọng:** gửi lại đúng ván (API đã idempotent; FEAT-021 spec mục 6 yêu cầu vậy cho Bắn chữ).
- **Evidence:** `rr:42-46,59`. **Tác động:** API Render ngủ nên dễ gặp. **Đề xuất:** giữ body, gửi lại cùng `roundId`. **PO: NO**

### GAP-02 · G2 · Mất mạng bị báo là ghép sai
- **Hiện tại:** `checkWord` lỗi → phán quyết `wrong`, xoá bàn chữ.
- **Kỳ vọng:** báo lỗi mạng, giữ chữ, cho thử lại.
- **Evidence:** `ghepchu-game.tsx:25,35`. **Tác động:** người học tưởng mình sai chính tả. **PO: NO**

### GAP-03 · G2, G3 · Kẹt thì không có lối ra
- **Hiện tại:** không gợi ý, không bỏ qua, không xem đáp án; bỏ ván là mất hết.
- **Kỳ vọng:** chưa có căn cứ trên main; FEAT-022 và `tim-tu-spec` (chưa chốt) có gợi ý.
- **Evidence:** `ghepchu-game.tsx`, `wordsearch-game.tsx`. **Ghép chữ (2026-12-23):** FEAT-022 đã chốt luật gợi ý; chưa có UI, API, nên vẫn mở. **Tác động:** người trình độ thấp bỏ game. **PO: YES** (PD-08)

### GAP-04 · G3 · Không hiện nghĩa tiếng Việt
- **Hiện tại:** chỉ hiện từ tiếng Anh. **Kỳ vọng:** "4 đến 6 từ ngắn kèm nghĩa" (FEAT-019 mục 3, V3).
- **Evidence:** `classic-api.ts` (`words: string[]`), `wordsearch-game.tsx:57`. **Tác động:** tìm chữ mà không học được nghĩa. **Đề xuất:** làm cùng Tìm từ bản mới. **PO: NO**

### GAP-05 · G1-G4 · Nghĩa chưa rà nhưng tự xuất bản
- **Hiện tại:** API khởi động chạy `vocab.js seed --publish`.
- **Kỳ vọng:** ADR 0004 và spec: grace rà từng nghĩa trước khi xuất bản.
- **Evidence:** `apps/api/docker-start.sh:17-21`, `cli/vocab.ts:12,20`, `docs/project-knowledge/game-tu-vung.md` ("Chưa rà nghĩa 210 từ"). **Tác động:** dạy sai cho người mới; FEAT-022 sẽ thêm ~600 từ theo cùng đường. **PO: YES** (PD-03)

### GAP-06 · G1-G4 · Không game nào có trên mobile
- **Hiện tại:** app mobile không có route game. **Kỳ vọng:** "Game nào cũng phải có trên cả web và app" (CLAUDE.md mục Game, **thay đổi chưa commit**).
- **Evidence:** `apps/mobile/app/`, `git diff CLAUDE.md`. **Lật thẻ (bản dở):** đã có màn trên app, chưa phát hành. **Tác động:** người dùng app không có game. **Đề xuất:** merge các nhánh đang dở, rồi Ghép chữ, Bắn chữ. **PO: YES** (PD-04, Android)

### GAP-07 · Toàn module · Nhiều việc dở chồng nhau, chưa commit
- **Hiện tại:** ≥ 6 worktree có thay đổi chưa commit, cùng sửa `classic-api.ts`, `games.service.ts`, `games.css`, `round-runner.tsx`, tab mobile; hai nhánh cùng sửa phản hồi Lật thẻ; refactor R01-R06 của FEAT-021 sẽ di chuyển đúng các file đó.
- **Evidence:** bảng "Việc đang làm dở" ở [01](01-inventory.md); `git status` từng worktree. **Thêm (2026-12-23):** FEAT-022 chờ `latthe` (đã dùng migration `0009`, chưa commit) và `GET /games/topics` của `timtu` (chưa có code API). **Tác động:** xung đột, mất việc; merge vào main là deploy production. **Đề xuất:** commit từng nhánh, chốt thứ tự merge. **PO: YES** (PD-01)

### GAP-08 · G4 · Mới có luật
- **Hiện tại:** không API, không web, không mobile. **Kỳ vọng:** FEAT-021 spec, grace đã chốt.
- **Evidence:** `FEAT-021/tasks.md` dòng trạng thái; không có `apps/*/…/ban-chu`. **Tác động:** tính năng đã duyệt chưa tới người học. **PO: NO**

### GAP-09 · G1-G4 · Không sửa hay gỡ được từ đang chạy
- **Hiện tại:** seed bỏ qua từ đã có; không có tab Từ vựng ở `/admin`.
- **Kỳ vọng:** AC-V1: soạn, duyệt, xuất bản ở `/admin`.
- **Evidence:** `cli/vocab.ts:39` (`skipDuplicates`), không có route admin vocab. **Tác động:** nghĩa sai chỉ sửa được bằng tay trong DB. **Đề xuất:** ngắn hạn T09 (đã chốt Q16), dài hạn tab admin. **PO: NO** cho T09, YES cho ưu tiên tab (PD-09)

## MEDIUM
| ID | Game | Vấn đề: hiện tại → kỳ vọng | Evidence | Tác động | Đề xuất | PO |
|---|---|---|---|---|---|---|
| GAP-10 | G1-G3 | Không có cờ tắt game → AC-V8 đòi tắt được | `app.module.ts`, `app/games/page.tsx:5-9` | Lỗi production phải deploy để gỡ | Cờ theo game | YES (PD-09) |
| GAP-11 | G1-G3 | Kết quả do client khai (`moves`, `foundWords`, `durationMs`) → FEAT-019 5.2 đòi server kiểm tính hợp lý; G4 đã đo giờ ở server | `svc:82,108-118` | Lấy XP không cần chơi | Đo giờ từ `createdAt` | YES (PD-06) |
| GAP-12 | G1-G4 | `tzOffsetMinutes` từ client quyết định mốc ngày → trần 20 XP/ngày | `svc:21,77`; đo: chọn offset thì cửa sổ tính trần chỉ còn 30s. FEAT-022 (chưa commit): đo quà gợi ý nhận 4 lần/ngày UTC khi đổi offset (`ghepchu/rules.ts` `giftAvailable`) | Trần vượt được nhiều lần | Lưu offset theo người dùng hoặc trần theo 24h trượt | YES (PD-06) |
| GAP-13 | G1-G4 | XP game không vào tổng XP, mục tiêu ngày, streak → FEAT-019 5.1 dự kiến có; mục 11 ghi "chưa làm"; FEAT-021 Q10 để việc riêng | `me.controller.ts`, store không đọc `game_rounds` | Người học thấy "+XP" nhưng không thấy ở đâu khác | Lập feature riêng | YES (PD-05) |
| GAP-14 | G1-G3 | Hết từ mới thì nhánh dự phòng lấy mọi cấp → ADR 0004: ≤ cấp người học, mở rộng một cấp | `core/words.ts:53-58`; đo: người A1 nhận 6 từ C1. FEAT-022 `tasks.md` chưa có việc sửa trước C03 (B1) | Chưa xảy ra với kho A1-A2; sẽ xảy ra khi thêm B1+ (FEAT-022) | Lọc cấp ở nhánh dự phòng | NO |
| GAP-15 | G1-G3 | Thoát/tải lại mất ván không hỏi; từ đã tính "đã gặp" → G4 (Q17) không tính | `rr:53`, `svc:53`. Bản dở Lật thẻ: đã ghi khi nộp và chỉ từ đã hiện (chưa commit) | Từ chưa học bị né | Xác nhận thoát; ghi khi nộp | YES (PD-07) |
| GAP-16 | G3 | Không kiểm từ ẩn trùng/lồng; chọn sai không báo → AC-V4 | `grid.ts:9-37`; đo 13 và 7 trên 2000 ván | Tô nhầm chỗ, rối | `dropOverlapping` (đã có ở bản dở) và kiểm lần hai | NO |
| GAP-17 | G3 | Không kéo được, chỉ chạm hai đầu → comment trong code nói kéo được | `wordsearch-game.tsx:7,48` | Thao tác tự nhiên không chạy, trang không cuộn trên bảng | Làm cùng bản mới | NO |
| GAP-18 | G1-G3 | Không âm thanh → FEAT-019 mục 3 và 3.1 | không có `playSound` trong `components/games`. Bản dở Lật thẻ: web có âm, app chưa | Thiếu phản hồi | Dùng âm sẵn có | NO |
| GAP-19 | G1-G3 | `PrismaGamesStore` không có test DB thật; component game không có test; chưa chạy với API/DB thật hay điện thoại | `games.e2e.test.ts` dùng store bộ nhớ; `game-tu-vung.md`. Bản dở Lật thẻ: `game_config` cũng chưa test với Postgres | Lỗi khoá, trần XP chỉ lộ trên production | Test tích hợp Postgres, e2e web, kiểm tay | NO |
| GAP-21 | Tài liệu | Spec FEAT-019 còn ghi "đề xuất, chờ chốt"; 7×7 và 8×8; `clientAttemptId` không dùng; `/admin/xp` chưa có; `docs/requirements/` không nhắc game; FEAT-022 đã được chốt trong chat 2026-12-23 nhưng file vẫn ghi "chờ grace chốt" | spec FEAT-019 dòng 3, V3, AC-V5; bản dở Lật thẻ thêm `lat-the-spec.md` nhưng `spec.md` chưa trỏ tới | Không biết đâu là luật | Cập nhật spec theo hành vi và quyết định | NO |
| GAP-23 | G1, G3 | Bản dở đổi shape phản hồi (`cards`→`boards`, `words: string[]`→object) → web và API deploy riêng | diff `latthe` `classic-api.ts`; `tim-tu-api-contract.yaml` | Tab web cũ và app cũ lỗi trong lúc chuyển | Thêm trường mới, giữ trường cũ một phiên bản | YES (PD-11) |
| GAP-26 | G2 | FEAT-022 AC5 "không mở chữ trống cuối cùng" ↔ luật G01 vẫn mở ô trống cuối khi các ô khác đã đúng (chỉ giới hạn số lần) | `F22/spec.md` AC5; `ghepchu/rules.ts` `hintTarget` (chưa commit); đo `coffee` → vị trí 3 | Người chơi và test hiểu luật khác nhau | Sửa code theo AC5, hoặc sửa AC5 | YES (PD-14) |

## LOW
| ID | Game | Vấn đề | Evidence | Đề xuất | PO |
|---|---|---|---|---|---|
| GAP-20 | G1-G4 | Không log sự kiện, analytics, chỗ góp ý; chưa đặc tả | không có mã liên quan | PO chốt chỉ số cần đo | YES (PD-13) |
| GAP-22 | Toàn API | Giới hạn 120 lượt/phút theo IP, không cấu hình `trust proxy`: mọi người có thể chung một hạn mức. **Chưa xác minh trên production** | `app.module.ts:30`, `main.ts` | Đo trên production | NO |
| GAP-24 | G1-G4 | Chỉ Bắn chữ chặn nghĩa trùng nguyên phần, không chặn gần trùng; T10 chưa làm. 394 từ (bản dở): 5 phần nghĩa dùng chung và cặp sock/socks, shoe/shoes, tooth/teeth do 184 từ A1 mới | `deal.ts:22-31`; đo ở báo cáo Ghép chữ mục C | T10; bỏ hoặc phân biệt nghĩa 3 cặp trước khi merge C01 | NO (grace duyệt nghĩa) |
| GAP-25 | G1-G4 | Nhỏ: ván mở > 60 phút bị 400 (`classic-api.ts:19`); dựng bảng lỗi báo "chưa đủ từ" (`svc:103`); Q25/Q26 chưa xác nhận; kết quả không liệt kê từ đã ôn | như cột trước. Bản dở Lật thẻ: lỗi vĩnh viễn nay cho chơi ván mới (chưa commit) | Gộp vào việc sửa khung ván | Q25, Q26: YES (PD-10) |
| GAP-27 | G2 | FEAT-022 chưa nói: ván ôn có thưởng chuỗi không; "ván gốc" của ván ôn từ một ván ôn là gì | `F22/spec.md` mục 4; `F22/api-contract.yaml` | Làm rõ trước G04 | YES (PD-14) |
| GAP-28 | G1 | Bản dở: `lat-the-api-contract.yaml` và `lat-the-tasks.md` thiếu `style`, `GET/PUT /admin/game-config/memory`, quyền `game.manage`, migration `0009` (chỉ spec AC10-AC12 có) | hai file trong `FEAT-019` của `latthe` | Đã bổ sung trong bản dở; đóng mã khi commit | NO |
