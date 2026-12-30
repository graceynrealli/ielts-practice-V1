# FEAT-029: kế hoạch thực hiện (khung đấu chung và Lật thẻ đấu)

**Mục tiêu:** khung đấu nhiều loại game, rồi Lật thẻ đấu trên web và app.

**Kiến trúc:** khung (phòng, sẵn sàng, đấu lại, giữ chỗ, hết hạn, chặn) nằm ở `packages/shared/src/games/duel/`; mỗi game là một bộ luật thuần đăng ký vào khung. API có một gateway, mỗi game một hàm chia bài. Web và app có khung màn chung, mỗi game một "gói màn".

**Spec:** [spec.md](spec.md) · **Hợp đồng:** [api-contract.yaml](api-contract.yaml) (không sửa khi đang thực thi). Tìm từ: [FEAT-030](../FEAT-030-tim-tu-dau-online/tasks.md).

## Ràng buộc chung
- TypeScript strict, không `any`, không thêm thư viện. TDD: viết test đỏ trước.
- `reviewer` và `pre-pr-check` trước mỗi PR.
- Ghép chữ đấu giữ nguyên hành vi. Test hiện có chỉ được sửa đường import, hình dạng gọi trong fixture và trường mới; không đổi kỳ vọng hành vi.
- Lật thẻ và Tìm từ một người không đổi luật.

## Thứ tự
1. T1 rồi T2 (cùng một nhánh, một PR). Merge vào main trước khi mở worktree game.
2. Hai worktree song song: Lật thẻ (T3 rồi T4) và Tìm từ (FEAT-030 T1 rồi T2).
3. T5 khi cả hai game đã merge.

| Mã | Nơi làm | Nhánh | Việc | File dự kiến sửa | Phụ thuộc | AC liên quan |
|---|---|---|---|---|---|---|
| T1 (backend) | packages/shared, apps/api | `feature/feat-029-t1-duel-framework` | Khung nhiều game | xem T1 | - | K1, K3, K4, K6-K9 |
| T2 (frontend) | apps/web, apps/mobile | cùng nhánh T1 (một PR) | Khung màn chung, lối vào, privacy | xem T2 | T1 | K1, K2, K5, K9, K10 |
| T3 (backend) | packages/shared, apps/api | `feature/feat-029-t3-lat-the-api` | Luật, chia bàn, XP Lật thẻ | xem T3 | T2 | 1-9, 14 |
| T4 (frontend) | apps/web, apps/mobile | `feature/feat-029-t4-lat-the-ui` | Màn Lật thẻ đấu | xem T4 | T3 | 8, 10-14 |
| T5 (backend) | docs | `docs/feat-029-t5-wrap-up` | Kiểm chéo hai game, tài liệu | xem T5 | T4, FEAT-030 T2 | 10, K2, K10 |

## T1: khung trong shared và API

**Files**
- Tạo `packages/shared/src/games/duel/`: `config.ts` (`DUEL_GAMES`, `DUEL_STORED_GAME` = `ghepchu-duel` / `memory-duel` / `wordsearch-duel`, `graceMs`, `roomTtlMs`), `state.ts` (phòng, `BaseMatch`), `rules.ts` (giao diện `DuelGameRules`), `engine.ts` (join, connect, leave, ready, rematch, start, tick giữ chỗ và hết hạn, recover), `view.ts`, `api.ts` (schema chung, `games`, mã lỗi mới), `registry.ts`, `session.ts`, `client.ts`, `index.ts`.
- Sửa `ghepchu/duel/*`: chỉ còn luật Ghép chữ cắm vào khung; re-export tên cũ (`DuelView` vẫn là view Ghép chữ). Giữ nguyên tên trường trong `DuelMatch` Ghép chữ để trạng thái đã lưu đọc được.
- Tạo điểm cắm cho hai game: `games/memory/duel/{config,state,rules,view,api,index}.ts`, `games/wordsearch/duel/` tương tự. `api.ts` viết **đầy đủ** theo hợp đồng (schema `duel:flip`, `duel:claim`, view); `rules.ts` là stub ném lỗi. Sửa `memory/index.ts`, `wordsearch/index.ts`, `games/index.ts`.
- API `apps/api/src/games/duel/`: `deals/{types,index,ghepchu,memory,wordsearch}.ts` (mỗi file `canDeal(pool)`, `deal(input)`; input có settings, pool, levels, recentIds, `memoryStyle()`, seed; memory và wordsearch là stub); sửa `deal.service.ts`, `rooms.service.ts`, `match.service.ts`, `match-record.service.ts` (gọi `rules.record`), `duel.gateway.ts` (đủ `duel:flip`, `duel:claim`, giới hạn 2 lần/giây/tài khoản cho claim), `duel.controller.ts`, `duel-store.ts`, `prisma-duel-store.ts`, `memory-duel-store.ts`; tách `duel-test-kit.ts` từ `match.e2e.test.ts`.
- Sửa `config.ts`, `.env.example`, `render.yaml`, `docs/deploy.md` (hai công tắc mới), `games/games-store.ts`, `games/prisma-games-store.ts`, `games/games.service.ts` (`complete` từ chối mọi loại `*-duel`).
- `schema.prisma`, migration `0012_duel_game`: `duel_matches.game TEXT NOT NULL DEFAULT 'ghepchu'`. Loại game của phòng nằm trong `duel_rooms.state` (không có = ghepchu), không cần cột.

**Giao diện khung** (T3 và FEAT-030 T1 chỉ cài đặt, không sửa khung)
```ts
type DuelGameRules<M extends BaseMatch, D, A> = {
  createMatch(base: BaseMatch, deal: D, now: number): M;
  open(match: M, now: number): void;                        // hết đếm ngược
  act(match: M, seat: Seat, action: A, now: number): DuelAck;
  tick(match: M, now: number): DuelFinish | "changed" | null; // DuelFinish: { endReason, winnerSeat }
  nextDeadline(match: M): number;
  hasPlay(match: M): boolean;                               // false + có người rời => hủy
  onForfeit?(match: M, stayed: Seat): void;
  scoreOf(match: M, seat: Seat): number;
  playerExtras?(match: M | null, seat: Seat): object;
  view(match: M, seat: Seat, xp?: DuelXp): unknown;
  record(match: M): { words: { wordId: string; correct: boolean[] }[]; seats: { score: number; seen: string[]; learned: string[] }[] };
};
```
`act` có thể trả về kết thúc bằng cách để `tick` kế tiếp trả `DuelFinish` với `nextDeadline = now`. Ghi XP, trần ngày, người bỏ trận 0 XP, `markSeen`, `markLearned` do khung làm.
Session: `createDuelSession({ ..., games })` gửi `games` khi bắt tay; thêm `move(event, key, body)` (tự thêm `matchId`, `actionId`; cùng `key` thì gửi lại cùng `actionId`).

**Cách kiểm (TDD)**
- Luật khung với một game giả: join/rời/giữ chỗ/hết hạn/recover, hủy theo `hasPlay`.
- Phòng và trận JSON không có `game` (chụp từ code hiện tại làm fixture) chạy tiếp và recover được (K3).
- e2e: client không gửi `games`/`game` chơi trọn trận Ghép chữ với client mới (K2 phía server); join phòng game khác trả 404, không tăng đếm sai, không rời phòng cũ; socket bị từ chối (K4). Dùng phòng memory dựng thẳng vào memory store.
- Một người một phòng xuyên game, chặn xuyên game, 10 mã sai chung (K6, K7); trần 20 XP cộng nhiều loại `game_rounds` (K8); công tắc riêng và công tắc tổng (K9).
- Toàn bộ test Ghép chữ hiện có xanh (K1).

## T2: khung màn web và app

**Files**
- Web: tạo `components/games/duel/` (`duel-page`, `lobby`, `room`, `waiting-room`, `countdown`, `notice`, `leave-sheet`, `report-sheet`, `result-shell`, `lost-overlay`, `use-duel-session`, `entry`, `registry`), chuyển phần chung từ `ghepchu/duel/`; `ghepchu/duel/index.tsx` xuất gói màn Ghép chữ. Tạo stub `components/games/memory-duel/index.ts`, `components/games/wordsearch-duel/index.ts` (xuất `null`); route `app/games/memory/duel/page.tsx`, `app/games/wordsearch/duel/page.tsx`. Sửa `lib/games/duel-client.ts` (link mời theo game, `games` khi join và socket, câu `GAME_DISABLED`), `lib/games/duel-match.ts`, `lib/gate.ts` (ba đường dẫn đấu được quay lại sau đăng nhập), `game-pages.tsx` / `wordsearch-screens.tsx` / `memory-screens.tsx` (đặt `<DuelEntry game>`), `app/privacy/page.tsx` (cả ba game).
- App: như web ở `components/games/duel/`, gói Ghép chữ, stub `components/games/memory-duel/`, `components/games/wordsearch-duel/`; route `app/games/memory-duel.tsx`, `app/games/tim-tu-duel.tsx` (vỏ mỏng), `ghep-chu-duel.tsx` dùng khung; `lib/duel-api.ts`, `lib/use-duel-enabled.ts` (trả `games`), `lib/duel-room-memory.ts` (lưu `game`), `invite.ts` (tên game, đường dẫn, câu "cần app bản mới nhất, hoặc chơi trên web" cho game mới); lối vào ở `app/games/memory.tsx`, `tim-tu.tsx`.

**Gói màn** (`DuelGameUi`, mỗi nền tảng một bản): `title`, `tagline`, `exitPath`, `Options` (lựa chọn khi tạo phòng) và `loadTopics`, `settingsSummary`, `rulesText`, `leaveWarning`, `Match` (từ sau đếm ngược đến kết quả, dùng `ResultShell`).
- Danh sách `games` client khai báo = các game có gói khác `null`. Nhờ vậy bản dựng chỉ có T2 không nhận là chơi được game mới.
- `<DuelEntry>` chỉ hiện khi `config.games[x]` và gói khác `null`.
- Mã của game khác: đổi gói màn theo `RoomRef.game` ngay tại chỗ, web đổi địa chỉ theo game (K5). Link `/games/ghepchu/duel?code=` vẫn chạy.

**Cách kiểm (TDD)**
- Test web và app hiện có của Ghép chữ xanh (K1).
- Test mới: chọn gói theo `game`; `games` không chứa game có gói `null`; `gate` chỉ trả về ba đường dẫn đấu; lối vào ẩn khi công tắc tắt (K9); lời mời.
- Tay: app bản build từ commit trước T1 đấu trọn trận với server của nhánh này (K2). Web `/privacy` (K10).

## T3: Lật thẻ, luật và API

**Files:** chỉ `packages/shared/src/games/memory/duel/*`, `apps/api/src/games/duel/deals/memory.ts`, test mới `engine.test.ts`, `view.test.ts`, `deals/memory.test.ts`, `memory.e2e.test.ts`.
- `deal`: 8 từ dài 3-9, từ và nghĩa không trùng, dùng `pickWords` với cấp người thấp hơn, tránh từ gần đây; xáo 16 thẻ bằng `buildMemoryDeck`; `firstSeat` ngẫu nhiên; `style` hiện hành.
- `record`: `seen` = từ có ít nhất một thẻ đã lật; `learned` rỗng.

**Cách kiểm (TDD):** bảng B2 từng dòng (AC4-AC7, gồm 4-4, 6 lượt trống cả hai nhánh, hạn + 1 giây, `actionId` lặp); quét `JSON.stringify(view)` mọi trạng thái không có chữ, loại, `wordId` của thẻ úp (AC3); e2e hai socket chơi trọn trận, kết nối lại, khởi động lại (AC1, AC2, AC8, AC9).

## T4: Lật thẻ, màn web và app

**Files:** chỉ `apps/web/components/games/memory-duel/*` (kèm CSS riêng), `apps/mobile/components/games/memory-duel/*`, test mới. Dùng lại `memory-board.tsx` (web), `memory-card.tsx` (app), `memoryCellSize`; nếu phải đổi hai file này thì chỉ thêm prop, không đổi bản một người (AC14).

**Cách kiểm (TDD):** test hiển thị lượt, giờ, số cặp, ký hiệu người lấy (AC12), 4 kiểu thẻ (AC11), bàn phím, giảm chuyển động, nhãn đọc màn hình; chặn và báo cáo (AC13). Tay: web + điện thoại iOS và Android trọn trận (AC10), màn 390px.

## T5: kiểm chéo và tài liệu
`kiem-cheo.md` ở hai thư mục (ghi kết quả thật: web với app, rớt mạng, thoát, deploy giữa trận, app bản cũ), `docs/architecture.md`. Build app mới sau khi T4 và FEAT-030 T2 đã merge. Bật công tắc do grace quyết, sau khi đã chơi thử Ghép chữ đấu trên điện thoại (spec mục 7) và `/privacy` đã lên (K10).

## Chạy song song Lật thẻ và Tìm từ
Sau T1+T2, hai nhánh game không sửa file chung: mỗi game có thư mục luật, file chia bài, thư mục màn web, thư mục màn app, file test và thư mục tính năng riêng. Không game nào thêm migration, env hay thư viện.

| Chỗ vẫn có thể cùng chạm | Cách tránh |
|---|---|
| Khung (`games/duel/*`, gateway, service, `components/games/duel/*`) khi phát hiện thiếu | Dừng, báo; sửa bằng một PR `fix/feat-029-<nội-dung>` riêng từ main, merge, rồi cả hai nhánh rebase. Không sửa khung trong nhánh game |
| `apps/web/components/games/memory-board.tsx`, `word-search` dùng chung | Mỗi nhánh chỉ chạm component của game mình |
| `docs/architecture.md`, `docs/deploy.md` | Chỉ T1 và T5 sửa |
| Migration | Chỉ T1. Nếu game cần thêm thì là lỗi kế hoạch: báo. Tên tiếp theo phải lấy số sau migration mới nhất trên main lúc merge |

## Rủi ro
- Tách engine Ghép chữ là chỗ dễ hỏng nhất: fixture trạng thái cũ và test hiện có là lưới đỡ.
- Rollback API về bản trước khi còn phòng game mới: code cũ sẽ coi là Ghép chữ và lỗi. Tắt hai công tắc và chờ phòng hết hạn (10 phút) trước khi rollback.
- Mỗi lần lật là một lần ghi database (hạn mức Neon gói miễn phí).
- Deploy giữa trận ngắt kết nối (một instance).
- App cũ không biết game mới; phải phát hành app mới, trong thời gian chờ duyệt store người dùng chơi trên web.
- Mock chưa đọc được: vị trí lối vào đấu ở màn Lật thẻ (vào là chơi ngay) do T2 đặt theo mock, không có thì đặt ở đầu màn chơi.
