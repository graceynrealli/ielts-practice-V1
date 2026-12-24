# FEAT-024: kế hoạch thực hiện

**Goal:** hai người (web hoặc app) đấu Ghép chữ thời gian thực.

**Architecture:** luật là hàm thuần `(state, action, now) -> state` và `viewFor(state, seat)` trong `packages/shared/src/games/ghepchu/duel/`; API giữ trạng thái trong PostgreSQL, chạy đồng hồ và gửi `viewFor` qua Socket.IO; web và app chỉ vẽ `RoomView` và gửi hành động.

**Spec:** [spec.md](spec.md) · **Hợp đồng:** [api-contract.yaml](api-contract.yaml) (không sửa khi đang thực thi).

## Ràng buộc chung
- Mọi con số nằm ở `GHEPCHU_DUEL_RULES`: `roundMs 30000, lagMs 1000, countdownMs 3000, revealMs 3000, graceMs 30000, roomTtlMs 600000, sizes [10,15,20], hintsPerMatch 2, xpPerWord 1, ticketTtlMs 60000, joinTriesPerMinute 10`.
- TypeScript strict, không `any`. Chỉ thêm `@nestjs/websockets@^10`, `@nestjs/platform-socket.io@^10`, `socket.io-client`.
- TDD; mỗi việc một nhánh một PR vào main; `reviewer` và `pre-pr-check` trước PR.
- Không đổi hành vi Ghép chữ một người.

## Thứ tự
**Web và app làm đồng thời** (grace, 2026-12-24).

| Đợt | Việc | Xong đợt khi |
|---|---|---|
| 1 | T1 → T2 → T3 → T4 (luật và API, dùng chung) | Test API xanh với hai client giả |
| 2 | T5 (web) **cùng lúc** T7 (app): kết nối, phòng chờ | Một người web và một người app vào chung phòng |
| 3 | T6 (web) **cùng lúc** T8 (app): chơi, kết quả | Web và app chơi trọn một trận |
| 4 | T9 | Bật `DUEL_ENABLED` |

Không sang đợt 3 khi một bên của đợt 2 chưa xong. Không bật tính năng khi mới có một bên. Web và app chạy song song ở hai worktree riêng.

| Mã | Agent | Nhánh | Phụ thuộc | AC |
|---|---|---|---|---|
| T1 | backend | `feature/feat-024-t1-duel-rules` | - | 3-7, 9 |
| T2 | backend | `feature/feat-024-t2-duel-contract` | T1 | 4 |
| T3 | backend | `feature/feat-024-t3-api-rooms` | T2 | 1, 11, 12 |
| T4 | backend | `feature/feat-024-t4-api-match` | T3 | 2-9 |
| T5 | frontend | `feature/feat-024-t5-web-lobby` | T4 | 1, 2, 12 |
| T6 | frontend | `feature/feat-024-t6-web-play` | T5 | 3-7, 9, 11 |
| T7 | frontend | `feature/feat-024-t7-mobile-lobby` | T4 | 1, 2, 12 |
| T8 | frontend | `feature/feat-024-t8-mobile-play` | T7 | 3-7, 9, 11 |
| T9 | backend | `docs/feat-024-wrap-up` | T6, T8 | 8, 10, 13 |

## T1: luật thuần
**Files:** tạo `packages/shared/src/games/ghepchu/duel/{config,state,engine,view,index}.ts` và `engine.test.ts`, `view.test.ts`; sửa `ghepchu/index.ts`. Dùng lại `buildGhepChu`, `isGhepChuSolved`, `maxHintsFor`, `hintTarget`.
- [ ] Test trước: đủ mỗi dòng bảng luật ở spec mục 3; `actionId` lặp; nộp sát hạn và quá hạn; phân hòa.
- [ ] `applyDuel(state, action, now)`; `nextDeadline(state)` để API chỉ cần một đồng hồ; `viewFor(state, seat, now)`.
- [ ] Test lộ dữ liệu: với mọi trạng thái `open`, `JSON.stringify(viewFor(...))` không chứa đáp án hay chữ của đối thủ.

## T2: schema và kiểu dùng chung
**Files:** tạo `packages/shared/src/games/ghepchu/duel/api.ts`, `api.test.ts`.
- [ ] Zod cho mọi body, sự kiện, `Ack`, `RoomView` đúng hợp đồng; test `Puzzle` từ chối trường `word`.

- [ ] Phần client không phụ thuộc giao diện nằm ở `duel/client.ts` (bỏ `version` cũ, bù đồng hồ theo `serverNow`, sinh và gửi lại `actionId`, chữ đang đặt vào ô), có test. Web và app cùng dùng, không viết hai lần.

## T3: API phòng, vé, biệt danh, báo cáo
**Files:** tạo `apps/api/src/games/duel/{duel.controller,rooms.service,duel-store,prisma-duel-store,memory-duel-store,ticket.service,nickname}.ts`, `duel.e2e.test.ts`; sửa `schema.prisma`, `app.module.ts`, `config.ts`, `.env.example`; migration `0011_duel`.
- [ ] Bảng: `DuelRoom` (mã duy nhất, trạng thái, `state` JSON, `version`, hạn), `DuelMatch` (người chơi, kết quả từng từ, người thắng, lý do, giờ bắt đầu và kết thúc), `DuelProfile` (biệt danh), `DuelBlock`, `DuelReport`. Theo skill `supabase-postgres-best-practices` cho khóa ngoại và chỉ mục.
- [ ] Vé: ngẫu nhiên, chỉ lưu băm, dùng một lần.
- [ ] Giới hạn thử mã **theo userId** (web đi qua BFF nên IP là của Vercel).
- [ ] `DUEL_ENABLED` mặc định tắt. Web BFF `/api/games/[...path]` đã chuyển tiếp đường dẫn mới; thêm test.

## T4: gateway và chạy trận
**Files:** tạo `apps/api/src/games/duel/{duel.gateway,match.service,match-clock,rate-limit}.ts`, `match.e2e.test.ts` (hai `socket.io-client`); sửa `main.ts`/module, `package.json`.
- [ ] Xác thực vé và kiểm `Origin` khi bắt tay; kiểm quyền trên từng sự kiện; giới hạn tần suất.
- [ ] Mỗi thay đổi: khóa hàng phòng trong transaction, `applyDuel`, tăng `version`, lưu, rồi gửi `viewFor` cho từng người.
- [ ] Khởi động: dựng lại đồng hồ; trận quá hạn hơn `graceMs` thì `cancelled`.
- [ ] XP: mỗi người một dòng `GameRound` (`game = "ghepchu-duel"`) để dùng chung trần ngày. Kiểm mọi chỗ đọc `GameRound.game` chịu được giá trị mới.
- [ ] Đánh dấu từ đã gặp và đã học cho cả hai.
- [ ] Test: AC4 trên gói tin thô, AC5, AC7, AC8 (dựng lại service từ store).

## T5: web, kết nối và phòng chờ
**Files:** tạo `apps/web/app/games/ghepchu/duel/page.tsx`, `apps/web/components/games/ghepchu/duel/{duel,lobby,room,countdown}.tsx`, `apps/web/lib/games/duel-client.ts` và test; sửa `map-screen.tsx` (lối vào), `gate`/đăng nhập, env example (`NEXT_PUBLIC_REALTIME_URL`).
- [ ] Hook dùng `duel/client.ts`: xin vé, kết nối, kết nối lại xin vé mới, xử lý `duel:replaced`.
- [ ] Link mời `/games/ghepchu/duel?code=XXXXXX`, giữ được mã qua bước đăng nhập.
- [ ] Kiểm CSP (nếu có) cho phép kết nối tới API.

## T6: web, chơi và kết quả
**Files:** `apps/web/components/games/ghepchu/duel/{play,reveal,lost-overlay,result}.tsx`; dùng style `ghepchu.css`.
- [ ] Theo màn 4-8 của mock; màn 7 đổi câu theo spec C3; không phát âm trước khi lộ đáp án.
- [ ] Chạm và bàn phím; thử ở 390px và màn thấp.

## T7: app, kết nối và phòng chờ
**Files:** tạo `apps/mobile/app/games/ghep-chu-duel.tsx`, `apps/mobile/components/games/ghepchu/duel/*`, client socket và test; sửa `map-screen.tsx`.
- [ ] Như T5, dùng Bearer để xin vé; nhập mã, chia sẻ link bằng `Share`.
- [ ] App chạy nền rồi mở lại: kết nối lại, lấy trạng thái mới.

## T8: app, chơi và kết quả
**Files:** `apps/mobile/components/games/ghepchu/duel/{play,reveal,lost-overlay,result}.tsx` và test.
- [ ] Như T6; thử trên iPhone qua Expo Go. Android ghi rõ nếu chưa thử.

## T9: kiểm chéo và tài liệu
- [x] Một người web, một người app: trận đủ, rớt mạng, thoát, deploy giữa trận (AC8, AC10); ghi kết quả thật ([kiem-cheo.md](kiem-cheo.md); phía app chạy trong Jest, chưa trên điện thoại).
- [x] `/privacy` (AC13), `docs/deploy.md` (biến mới, tránh deploy giờ đông), `docs/architecture.md`, `.env.example`.
- [ ] Bật `DUEL_ENABLED` trên Render do grace quyết.
