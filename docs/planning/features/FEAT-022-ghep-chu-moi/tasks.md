# FEAT-022: kế hoạch thực hiện

**Goal:** Ghép chữ bản mới trên web và mobile: bản đồ chủ đề, vườn hoa, kho gợi ý lưu trên server, kho từ 800.

**Architecture:** Luật thuần ở `packages/shared/src/games/ghepchu/`; API giữ trạng thái từng từ trong ván và kho gợi ý; web và mobile chỉ hiển thị và gọi API.

**Tech Stack:** pnpm monorepo, zod, vitest, NestJS + Prisma, Next.js, Expo (jest).

**Spec:** [spec.md](spec.md). **Hợp đồng:** [api-contract.yaml](api-contract.yaml). **Giao diện mẫu:** [mock/ghep-chu.html](mock/ghep-chu.html) (chỉ tham khảo hình và luồng; code viết lại).

## Ràng buộc chung
- Số trong spec mục 4 chỉ nằm ở `GHEPCHU_RULES`.
- TypeScript strict, không `any`. Không thêm thư viện.
- `games/ghepchu/` không import thư mục game khác; thứ dùng chung nằm ở `core/`.
- Làm TDD, mỗi việc một nhánh một PR vào main, `reviewer` và skill `pre-pr-check` trước PR.
- Trước G02 phải có `latthe-stages` và `timtu` trong main (spec mục 8). Đọc lại code sau khi rebase: tên trong hai nhánh đó có thể đã đổi.

## Thứ tự
C01-C03 (nội dung) và G01 làm ngay, song song. Rồi G02 → G03 → G04 → (G05 → G06 web) song song (G07 → G08 mobile) → G09.

| Mã | Nơi | Nhánh | Phụ thuộc | AC |
|---|---|---|---|---|
| C01 | content | `feature/feat-022-vocab-a1` | - | 10 |
| C02 | content | `feature/feat-022-vocab-a2` | C01 | 10 |
| C03 | content | `feature/feat-022-vocab-b1` | C02 | 10 |
| G01 | shared | `feature/feat-022-shared-rules` | - | 3-7 |
| G02 | shared | `feature/feat-022-shared-api` | G01, hai nhánh ở mục 8 | 2 |
| G03 | api | `feature/feat-022-api-store` | G02 | 6, 8 |
| G04 | api | `feature/feat-022-api-round` | G03 | 1-9, 13 |
| G05 | web | `feature/feat-022-web-play` | G04 | 3-6, 9, 13 |
| G06 | web | `feature/feat-022-web-map` | G05 | 1, 2, 7, 11, 12 |
| G07 | mobile | `feature/feat-022-mobile-play` | G04 | 3-6, 9, 13 |
| G08 | mobile | `feature/feat-022-mobile-map` | G07 | 1, 2, 7, 11, 12 |
| G09 | docs | `docs/feat-022-wrap-up` | tất cả | |

## C01-C03: kho từ (agent `content`)
**Files:** `content/vocab/{a1,a2,b1}.json`, `packages/shared/src/vocab-content.test.ts`.
- [ ] Mỗi PR nâng ngưỡng test trước: C01 `A1 >= 300`; C02 thêm `A2 >= 300`; C03 `B1 >= 200`, tổng `>= 800`, mỗi chủ đề trong 15 chủ đề `>= 20`.
- [ ] Soạn từ theo `vocabSeedWordSchema`, độ dài 3-10; `exampleEn` **phải chứa đúng từ đó** (test mới: `exampleEn.toLowerCase().includes(word)` cho từ mới; từ cũ không đạt thì sửa câu).
- [ ] Gửi grace bảng từ, nghĩa để duyệt **trước khi merge**. Nếu FEAT-021 T10 (sửa nghĩa A1, A2) đang mở thì merge nó trước.

## G01: luật thuần
**Files:** tạo `packages/shared/src/games/ghepchu/{config,rules}.ts`, `rules.test.ts`; sửa `ghepchu/index.ts`.
**Produces:**
- `GHEPCHU_RULES = { hintStart: 5, hintCap: 10, hintPerWord: 2, revealAfterWrong: 2, streakEvery: 3, streakBonus: 1, finishBonus: 1, perfectBonus: 2, reviewBonus: 2, reviewMinWords: 3, giftBonus: 3, giftMinGapMs: 21_600_000, sizes: [10, 15, 20], minWords: 4, minLength: 3, maxLength: 10, revealRatio: 0.2, msPerWord: 1000 } as const`
- `type WordState = { wrong: number; hints: { position: number; letter: string }[]; solved: boolean; revealed: boolean }`
- `type Outcome = "clean" | "helped" | "revealed"`; `outcomeOf(s: WordState): Outcome | null`
- `maxHintsFor(blanks: number): number`
- `hintTarget(word: string, slots: (string | null)[], filled: (string | null)[]): { position: number; letter: string } | null`
- `cleanStreak(states: readonly WordState[], order: readonly number[]): number` (`order` = chỉ số từ theo thứ tự đã xong)
- `ghepChuStars(outcomes: readonly Outcome[]): 0 | 1 | 2 | 3`
- `roundBonus(input: { outcomes: readonly Outcome[]; isReview: boolean; tooFast: boolean }): number`
- `addHints(balance: number, amount: number): { balance: number; added: number }`
- `giftDay(at: Date, tzOffsetMinutes: number): number`, `giftAvailable(lastGift: { at: Date; day: number } | null, now: Date, tzOffsetMinutes: number): boolean`

- [ ] Test trước: `maxHintsFor(1)=0, (2)=1, (5)=2`; `hintTarget` bỏ qua ô đã đúng, trả ô sai đầu tiên; 10 từ với 9 clean là 3 sao, 6 là 2, 5 revealed + 5 helped là 1, 6 revealed là 0; `roundBonus`: 10 clean = 3, ván ôn 3 từ đều không revealed = 2, ván ôn 2 từ = 0, `tooFast` = 0; `addHints(9, 3)` là `{10, 1}`; quà: chưa nhận → true, nhận 23:00 hỏi 01:00 → false, hỏi 08:00 hôm sau → true, cùng ngày cách 12 giờ → false.
- [ ] Cài, chạy `pnpm --filter @ielts/shared test`, commit.

`buildGhepChu` cũ: đã dùng `revealRatio` (grace giảm tỉ lệ lộ xuống 20%). Ván dở lúc deploy sẽ bị dựng lại khác.

## G02: hợp đồng zod
**Files:** tạo `ghepchu/api.ts`, `api.test.ts`; sửa `classic-api.ts`, `ghepchu/puzzle.ts`, `core/` (chuyển `VOCAB_TOPIC_LABELS` từ `wordsearch/topics.ts` sang `core/topics.ts`, giữ tên export), `games-seed.test.ts`.
**Produces:** các schema và type đúng tên trong api-contract: `ghepChuProgressSchema`, `ghepChuCheckSchema`, `ghepChuHintSchema`, `ghepChuRevealSchema`, `GhepChuRound`, `GhepChuSummary`; `GhepChuPuzzle` thêm `word, pos, topic, exampleEn, maxHints`; `roundStartSchema` thêm `size`, `reviewOf`; `GameWord` thêm `pos?`; `RoundResult.ghepchu?`.
- [ ] Test: `size: 12` bị từ chối; `index: 19` qua, `20` không; `filled` nhận `null`; puzzle lộ khoảng 20% và luôn còn ô trống. Cài, chạy test và `pnpm typecheck`, commit.

## G03: DB và store
**Files:** `apps/api/prisma/schema.prisma`, migration số trống kế tiếp (`NNNN_ghepchu_progress`), tạo `apps/api/src/games/ghepchu/{store,memory-store,prisma-store,store.spec}.ts`, sửa `app.module.ts`.
- Cột `game_rounds.state Json?` (`{ words: WordState[]; order: number[]; topic: string | null; reviewOf: string | null; streakPaid: number }`).
- Bảng `game_hint_wallets(user_id PK, balance Int default 5, last_gift_at?, last_gift_day Int?)`, `game_topic_stars(user_id, topic_key, stars)` khóa (user, topic), `game_words_learned(user_id, word_id)` khóa (user, word). FK cascade theo `users` như `game_rounds`.
**Produces:** `GHEPCHU_STORE`, `GhepChuStore = { wallet(userId); progress(userId); mutateRound<T>(userId, roundId, fn: (ctx: { round, state, balance }) => { state, balance, result: T }): Promise<T | null>; claimGift(userId, now, tzOffset); saveOutcome(userId, { topic, stars, learnedIds }) }`.
- `mutateRound` là **một transaction** khóa dòng user (như `completeRound` hiện nay) để hai yêu cầu song song không tiêu hai lần.
- [ ] Test store trong bộ nhớ: ví mới = 5; sao chỉ tăng; ván người khác trả `null`; hai `mutateRound` đồng thời trừ đúng 2 từ số dư. Chạy migration trên Postgres cục bộ, commit.

## G04: endpoint
**Files:** tạo `apps/api/src/games/ghepchu/{controller,service,e2e.test}.ts`; sửa `games.service.ts` (ghepchu chuyển sang service này), `games.controller.ts`, `games.e2e.test.ts` (hai test ghép chữ cũ).
- Đủ các đường trong api-contract; `complete` tính từ `state`, bỏ qua `answers` của client; `completed` = mọi từ `solved || revealed`; XP = số từ `solved`, qua `applyDailyCap`.
- Thưởng chuỗi trả tại `check`, mỗi mốc 3 một lần (`streakPaid`). Thưởng cuối ván trả một lần khi ván chuyển sang `completed`. Thưởng ôn: từ chối nếu đã có ván `reviewOf` cùng gốc được thưởng.
- Chọn từ: lọc theo `topic` và độ dài, `pickWords`; trả 409 khi dưới `minWords` (ván ôn không áp ngưỡng này).
- API lên production trước web mới, nên ở G04 `attempt` trong `check` là **tùy chọn** (thiếu thì mỗi lần gọi tính một lần) để web cũ vẫn chơi được. G05 gửi `attempt`; G09 chuyển thành bắt buộc như hợp đồng.
- [ ] e2e trước: 401; 404 ván người khác; 400 sai body; ván 10 từ đúng chủ đề; chủ đề 6 từ ra ván 6; dưới 4 từ 409; gửi lại cùng `attempt` và `use` không tính thêm; hết kho `NO_HINTS`; quá 2 lần `WORD_LIMIT`; `reveal` sớm 409; mỗi dòng thưởng một test; `complete` hai lần cộng một lần; nộp nhanh không XP không thưởng; quà lần hai 409; `progress` đếm đúng sao và đã học.
- [ ] Cài, `pnpm --filter @ielts/api test`, commit.

## G05: web, màn chơi và kết thúc (agent `frontend`)
Theo `latthe-stages`: màn kết thúc đi qua `finish(body, renderResult)` của `round-runner.tsx` (đã gửi lại được khi lỗi mạng), không viết khung ván riêng.
**Files:** tạo `apps/web/components/games/ghepchu/{game,play-screen,end-screen,hint-sheet,garden}.tsx`, `ghepchu.css`, `state.ts`, `state.test.ts`, `client.ts`; xóa `ghepchu-game.tsx`, `lib/games/ghepchu-state.ts` và test cũ của nó.
**Produces:** `state.ts`: `initBoard(puzzle)`, `place(board, tile)`, `unplace(board, slot)`, `keepCorrect(board, word)`, `applyHint(board, { position, letter })`, `filled(board)`; dùng lại được ý này ở mobile.
- [ ] Test `state.ts`: `keepCorrect` chỉ trả chữ sai; `applyHint` lấy chữ từ ô sai khác khi khay không còn; chữ đã mở không gỡ được.
- [ ] Dựng màn theo mock bằng màu và mascot sẵn có (`components/practice/mascot.tsx`), âm thanh `playSound`, phím chữ và Backspace, tắt chuyển động khi `motionEnabled` tắt.
- [ ] Lỗi mạng: giữ bàn chữ, hiện "Thử lại" gửi đúng `attempt`/`use` cũ.
- [ ] Kiểm tra tay ở 360x640 với từ 10 chữ; ảnh trước sau vào PR; commit.

## G06: web, bản đồ
**Files:** tạo `components/games/ghepchu/{map-screen,size-picker}.tsx`; sửa `app/games/ghepchu/page.tsx`, `ghepchu.css`.
- [ ] Bản đồ từ `progress` và `VOCAB_TOPIC_LABELS`, nút "Trộn tất cả", chọn 10/15/20, nút quà khi `giftAvailable`, chạm số gợi ý mở `hint-sheet`.
- [ ] Trạng thái tải, lỗi, chưa đủ từ, chưa đăng nhập. Kiểm 360px, chế độ tối, bàn phím; commit.

## G07: mobile, màn chơi và kết thúc
**Files:** tạo `apps/mobile/components/games/ghepchu/{play-screen,end-screen,hint-sheet,garden}.tsx`, `apps/mobile/lib/ghepchu-{state,api}.ts`, `apps/mobile/tests/ghepchu-play.test.tsx`. Route đặt trong `apps/mobile/app/games/`, lối vào ở tab `app/(tabs)/games.tsx` của `latthe-stages`; dùng `completeRound` có sẵn trong `packages/shared` `client.ts`, `lib/ghepchu-api.ts` chỉ thêm các đường riêng của Ghép chữ.
- [ ] Chuyển `state.ts` của web sang `packages/shared/src/games/ghepchu/board.ts` (kèm test), web import lại. Không chép hai bản.
- [ ] Test jest: ghép đúng gọi `check` một lần và hiện nút sang từ sau; sai thì giữ chữ đúng; hết gợi ý mở bảng; lỗi mạng rồi thử lại không trừ hai lần.
- [ ] Dựng bằng `View` và `Animated`, `expo-speech`, `use-reduce-motion`; kiểm trên máy thật bằng Expo Go; commit.

## G08: mobile, bản đồ
**Files:** tạo `map-screen.tsx`, `apps/mobile/tests/ghepchu-map.test.tsx`; sửa thẻ lối vào trong tab Game.
- [ ] Test: hiện sao và "đã học/tổng"; nhận quà một lần; chưa đăng nhập thấy lời mời. Cài, `expo export` chạy được, commit.

## G09: khép việc
- [ ] Cập nhật `docs/project-knowledge/game-tu-vung.md` và V2 trong spec FEAT-019 (trỏ sang đây). Chạy thử một ván trên preview với API và DB thật, web và mobile cùng tài khoản (AC8).

## Trọng tâm review
1. Bấm "Mở 1 chữ" liên tục khi mạng chậm: chỉ trừ một lần (test G04, G07).
2. Mở game trên hai thiết bị, cùng tiêu gợi ý: số dư không âm (test G03).
3. Đóng trang giữa ván rồi quay lại: ván mới, gợi ý đã tiêu vẫn mất, không lỗi.
4. Từ có chữ lặp (`banana`, `coffee`): mở chữ và giữ chữ đúng chọn đúng ô và đúng viên chữ (thêm test ở G01, G05).
5. Từ 10 chữ trên màn 360px hoặc khi phóng to chữ hệ thống: không tràn, không che khay (G05, G07).
