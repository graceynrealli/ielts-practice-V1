# FEAT-021: việc cần làm (module game và game "Bắn chữ")

Đầu vào: [spec.md](spec.md) (grace đã chốt), [api-contract.yaml](api-contract.yaml), mã nháp `mock/ban-chu.js`, [canvas-research](../FEAT-019-tro-choi/canvas-research.md).

grace đã chốt thêm (spec mục 9):
- **Q15:** iOS phát hành qua **TestFlight** trước; App Store không nằm trong đợt này.
- **T23 để sau:** đợt này grace thử bằng Expo Go. Các bước phát hành: [docs/testflight.md](../../../testflight.md).
- **Q16:** có lệnh tự cập nhật nghĩa trong DB khi API khởi động, chỉ cho từ tự soạn chưa ai duyệt (T09).
- **Q17:** từ của ván bỏ dở **không** tính là "đã gặp". Server chỉ ghi "đã gặp" khi nộp kết quả.

**Cập nhật 2026-12-23 (spec Q18-Q26):** đổi luật chơi. Trạng thái: **R01, T01-T06 đã xong theo luật mới** (làm trước R02 nên T01 không còn chờ R02). T11 đã có bản thử (worktree `ielts-practice-spike`, chỉ để tham khảo giao diện), còn thiếu ADR. Các việc khác chưa làm. Admin đặt thời lượng ván: chưa có việc, cần lập kế hoạch riêng.

## 0. Kế hoạch cập nhật 2026-12-24 (grace đã chốt)

Mục này thay **thứ tự ở mục 3**. Mô tả chi tiết từng việc (T07, T08...) vẫn ở mục 2.

### 0.1 Thay đổi so với kế hoạch cũ
- Trên `main` đã có: luật chơi Bắn chữ (R01, T01-T06). Chưa có API, web, app.
- Lật thẻ và Tìm từ đã được làm lại (#117, #124), thêm cấu hình game của admin. Phần R02-R06 (gom code ba game cũ) phải lập lại nếu vẫn muốn làm.
- Đề xuất: **hoãn R02-R06**. Bắn chữ viết vào thư mục riêng `ban-chu/` ở API, web, app; không sửa game đang chạy.
- Kho từ: 308 từ A1, 86 từ A2; đủ cho lô 80 (T06 đã loại nghĩa trùng trong lô). **T09, T10 không còn chặn** việc bật game, làm sau.
- App: main đã có lối vào nhiều game, nên Bắn chữ là một mục trong đó (thay Q9).

### 0.2 Các đợt
| Đợt | Việc | Nội dung | Xong khi |
|---|---|---|---|
| 1. API (**đã xong**) | T07, T08 | Store nhận ván `banchu`; 3 endpoint; cờ `BAN_CHU_ENABLED` mặc định tắt | e2e xanh |
| 2. Web (**đã xong**, hạt nổ dùng CSS thay Canvas) | T12-T16 | Màn bắt đầu, sân chơi, điều khiển, hiệu ứng, thẻ ở `/games` | Chơi được ở máy, 360x640 và màn rộng |
| 3. App (**đã xong**, chờ thử trên iPhone) | T11 (ADR), T17-T22 | ADR: Reanimated cho bóng, Skia `Atlas` cho hạt (theo bản thử); sân chơi, điều khiển, hiệu ứng, lối vào | grace thử trên iPhone |
| 4. Bật | T24 ([acceptance.md](acceptance.md)) | Kiểm tay theo AC; grace đặt `BAN_CHU_ENABLED=true` trên Render | Game hiện trên production |

Đợt 2 và 3 làm sau đợt 1. Luật làm theo TDD; reviewer chạy trước mỗi PR.

### 0.3 grace đã chốt (2026-12-24)
- Hoãn R02-R06; Bắn chữ viết vào thư mục riêng `ban-chu/`.
- Q25, Q26 theo đề xuất; giữ 9 giây một hàng.
- Mỗi đợt một PR (thay quy tắc mỗi việc một PR ở mục 2).
- App đợt này thử bằng Expo Go; TestFlight (T23) làm sau.

## 1. Module game (AC49, AC52)

Toàn bộ phần game nằm trong một module ở mỗi tầng. Trong đó có phần chung và mỗi game một thư mục.

| Tầng | Gốc module | Phần chung (`core/`) | Thư mục game |
|---|---|---|---|
| Luật, cấu hình, schema | `packages/shared/src/games/` | rng, xáo, chia từ, cấp người học, nhớ từ gần đây, trần XP ngày | `memory/`, `ghepchu/`, `wordsearch/`, `ban-chu/` |
| UI web | `apps/web/components/games/` | khung ván, màn kết quả, gọi API, danh sách game, CSS chung | `memory/`, `ghepchu/`, `wordsearch/`, `ban-chu/` |
| UI mobile | `apps/mobile/components/games/` | thẻ lối vào, danh sách game | `ban-chu/` |
| API | `apps/api/src/games/` | store, cấp người học, ngày địa phương, đăng ký controller/provider | `memory/`, `ghepchu/`, `wordsearch/`, `ban-chu/` |

Quy tắc phụ thuộc:
- Thư mục game chỉ import `core/`, thư viện và phần dùng chung của app (mascot, âm thanh, theme). **Không import thư mục game khác.** `core/` không import thư mục game.
- Chỗ duy nhất biết đủ các game là file đăng ký ở gốc module (`index.ts`, `registry.ts`).
- Ba game cũ dùng chung đường `/games/rounds`. Hợp đồng gộp của chúng (`classic-api.ts`, `gameXpFor` trong `classic-xp.ts`) nằm ở gốc `packages/shared/src/games/`. Service của đường đó gọi handler từng game qua registry.
- Thêm game mới: tạo thư mục ở các tầng cần dùng, thêm một dòng vào file đăng ký, thêm file route. Không sửa thư mục game khác.
- Lưu ý: `apps/mobile/components/game/` (số ít, đã có) là bộ UI kiểu game (card, pill, icon), **không phải** module này.

**Không tạo package workspace mới.** Web (`apps/web/next.config.mjs:8`, `vitest.config.mts:6`), mobile (`apps/mobile/metro.config.js:9-18`, `jest.config.js:6`) và Docker của API (`apps/api/Dockerfile:19,25,32`) đã cấu hình cho `@ielts/shared`.
- Chỉ import từ `@ielts/shared`. Metro và jest chỉ nối đúng tên gốc, không dùng đường con. `src/index.ts:27` (`export * from "./games"`) sẽ trỏ vào `games/index.ts`.
- API chạy bản CommonJS trong `dist`, web và mobile đọc `src`. Không dùng API của trình duyệt, Node hay React Native trong phần shared.

`api-contract.yaml` không đổi bởi việc gom module: đường dẫn, body và response giữ nguyên. Các tham chiếu `file:dòng` trong đó là vị trí **trước** khi di chuyển.

### 1.1 Đang ở đâu, chuyển đi đâu

| Hiện tại | Đích |
|---|---|
| `shared/src/games.ts:6-98` (rng, shuffle, `pickWords`, cấp, nhớ từ) | `games/core/` |
| `games.ts:100-203` (memory, ghép chữ, tìm từ) | `games/{memory,ghepchu,wordsearch}/` |
| `games.ts:205-224` (XP, trần ngày) | trần ngày ở `core/`, XP từng game ở thư mục game, `gameXpFor` ở `classic-xp.ts` |
| `shared/src/games-api.ts` | `games/classic-api.ts` |
| `api/src/games/games.service.ts:12-18` (số từ, độ dài, lưới, nhớ 30, ngưỡng thời gian) | cấu hình trong thư mục game và `core/` của **shared** |
| `games.service.ts:21-29,99-120` | ngày địa phương ở `api/.../core/`; dựng ván và chấm ở handler từng game |
| `web/components/games/round-runner.tsx`, `web/lib/games/client.ts`, danh sách ở `web/app/games/page.tsx:5-9` | `components/games/core/` |
| `*-game.tsx`, `lib/games/*-state.ts`, `games.css` theo khối | thư mục game tương ứng |

### 1.2 API công khai phần Bắn chữ (`games/ban-chu/`)
| File | Export |
|---|---|
| `config.ts` | `BAN_CHU` (mọi con số, mục 1.3), `BAN_CHU_GAME = "banchu"`, `BAN_CHU_COLORS` (bg, edge, fg, ký hiệu) |
| `api.ts` | `banChuConfigSchema`, `banChuRoundSchema`, `banChuCompleteSchema`, `banChuResultSchema` và các kiểu `BanChu*` |
| `geometry.ts` | `colsInRow`, `cellCenter`, `aimFromPoint`, `traceShot`, `reachableWords`, `aimDots`, `courtScale`, `bubbleFontSize` |
| `engine.ts` | `createBanChuGame(words, durationSec, rng)`, `startShot(state, angleDeg)`, `landShot(state, rng)`, `swapAmmo`, `tick(state, ms)`, `descend(state, rng)`, `boardOffset`, `banChuInDanger`, `banChuOutcome`, `pauseGame`, `resumeGame`, `banChuSummary`; kiểu `BanChuState`, `BanChuEvent` |
| `text.ts` | `BAN_CHU_TEXT` (4 dòng luật, thông báo, thẻ mất tim), `banChuMessage(events)`, `formatClock` |
| `deal.ts` | `dealBanChuWords({ pool, recentIds, learnerLevel, rng })` |
| `xp.ts` | `scoreBanChuRound({ claimedIds, batchIds, elapsedMs })` |

Nội bộ, không export: `board.ts`, `turn.ts`.

Engine là hàm thuần, không đổi state đầu vào, `rng` luôn truyền vào (không gọi `Math.random`, `Date.now`, hẹn giờ). Góc tính bằng độ, 12 đến 168. UI chỉ vẽ state, chạy hoạt ảnh theo đường đạn rồi gọi `landShot`; mỗi nhịp đồng hồ gọi `tick` rồi `descend`, và vẽ bảng lệch `boardOffset`. Để màn không nháy khi thêm hàng, việc đẩy bóng xuống một hàng và kéo cả lớp lên một hàng phải nằm trong cùng một lần vẽ. Giảm chuyển động thì gọi `startShot` và `landShot` liền nhau.

### 1.3 `BAN_CHU` (giá trị ban đầu theo spec và mock)
- Sân: rộng 390; mép trên 96, mép dưới 800; bệ bắn (195, 736); vạch y = 611; vùng huỷ y > 780.
- Bóng: bán kính 31, cột 64, hàng 56, so le 32, tâm ô đầu (35, 127); cột 6 và 5.
- Khoảng cách: chạm 52, dính chùm 70, bóng nổ 140. Góc 12-168, bước dò 1,5.
- Hàng: mở đầu 5, tối thiểu 4, tối đa 9, chạm vạch giữ 8; trần trôi một hàng mỗi 9000 ms; 3 tim.
- Màu: 28% theo bên trái, 20% theo bóng dưới.
- Điểm: 10, 20, dọn sạch 500, hệ số tối đa 5; bóng nổ mỗi 4 lần đúng liền.
- Thời gian: mặc định 120 giây; cảnh báo 10 giây; khoanh đáp án 1400 ms.
- Từ: lô 80, tối thiểu 50, dài 3-8; XP 1 mỗi từ, tối đa 8 mỗi ván, 1 từ mỗi 1000 ms. Nhớ 30 từ và trần ngày 20 lấy từ `games/core`.
- Nền tảng mobile được mở: `["ios"]` (Q13).

### 1.4 Điểm nối bên ngoài module
| Chỗ | Việc nối |
|---|---|
| `packages/shared/src/index.ts` | bỏ dòng export `games-api` (đã gộp vào `games`) |
| `packages/shared/src/client.ts` | 3 hàm gọi API Bắn chữ cho mobile (dùng cơ chế refresh token sẵn có) |
| `apps/api/src/app.module.ts` | trải `gamesControllers`, `gamesProviders` từ module (một lần) |
| `apps/web/app/games/**/page.tsx` | file route mỏng |
| `apps/web/app/api/games/[...path]/route.ts`, `lib/bff.ts` | proxy đã có, không sửa |
| `apps/mobile/app/games/ban-chu.tsx`, `apps/mobile/app/(tabs)/index.tsx` | route, thẻ lối vào |
| `apps/mobile/package.json`, `jest.config.js`, `jest.setup.ts` | dependency native và mock |
| `render.yaml`, `apps/api/.env.example` | cờ `BAN_CHU_ENABLED` |

## 2. Việc

Mỗi việc một nhánh, một PR, CI xanh (`pnpm lint`, `typecheck`, `test`). Nhánh tách từ `origin/main`; phiên đám mây thêm `claude/` phía trước. Việc luật chơi làm theo TDD.

### 2.1 Gom ba game cũ (không đổi hành vi)

Luật cho mọi việc R: chỉ di chuyển và tách, không sửa luật, chữ hay giao diện. Test cũ chạy xanh trước và sau; chỉ được đổi đường dẫn import, không đổi nội dung kiểm.

| Mã | Nơi làm (apps/packages) | Nhánh | Việc | File dự kiến sửa | Phụ thuộc | AC liên quan |
|---|---|---|---|---|---|---|
| R01 | packages/shared | `refactor/feat-021-games-shared` | **Trước khi chuyển**, thêm test khoá đầu ra theo seed cố định (bộ thẻ, ô chữ, lưới tìm từ) trên mã hiện tại. Sau đó tách `games.ts`, `games-api.ts` theo mục 1.1; giữ nguyên tên export và thứ tự gọi `rng`. `games.test.ts` giữ nguyên chỗ và nội dung | `src/games/{index,classic-api,classic-xp}.ts`, `src/games/{core,memory,ghepchu,wordsearch}/`, `src/index.ts`, xoá `games.ts`, `games-api.ts` | Quyết định về nhánh ghép chữ (mục 5) | 49, 52 |
| R02 | packages/shared, apps/api | `refactor/feat-021-games-config` | Đưa các số ở `games.service.ts:12-18` vào cấu hình từng game và `core/` | `shared/src/games/**/config.ts`, `api/src/games/games.service.ts` | R01 | 49, 52 |
| R03 | apps/api | `refactor/feat-021-games-api-core` | Chuyển store, ngày địa phương, cấp người học (`games.service.ts:20-24,44-47`) vào `core/`; export `gamesControllers`, `gamesProviders`; e2e giữ nguyên nội dung | `src/games/core/**`, `src/games/index.ts`, `src/app.module.ts` | R02 | 49, 52 |
| R04 | apps/api | `refactor/feat-021-games-api-handlers` | Mỗi game cũ một handler (dựng ván, chấm, XP; ghép chữ thêm `check`); controller và service chung gọi qua registry. Đường dẫn và mã lỗi giữ nguyên | `src/games/{memory,ghepchu,wordsearch}/`, `src/games/classic/{controller,service,registry}.ts` | R03 | 49, 52 |
| R05 | apps/web | `refactor/feat-021-games-web-core` | Chuyển khung ván, gọi API, CSS chung, danh sách game (đọc từ `registry`) vào `core/`; trang `/games` chỉ còn route | `components/games/core/**`, `components/games/registry.ts`, `app/games/page.tsx`, `lib/games/client.ts` | R01 | 49, 52 |
| R06 | apps/web | `refactor/feat-021-games-web-folders` | Mỗi game một thư mục (component, state, CSS); giữ class CSS và luật giảm chuyển động (`games.css:63`); bỏ `lib/games/`. Chụp ảnh ba game trước và sau, đính vào PR | `components/games/{memory,ghepchu,wordsearch}/`, `app/games/{memory,ghepchu,wordsearch}/page.tsx` | R05 | 49, 52 |

### 2.2 Bắn chữ

| Mã | Nơi làm (apps/packages) | Nhánh | Việc | File dự kiến sửa (`…/games/ban-chu/` viết là `ban-chu/`) | Phụ thuộc | AC liên quan |
|---|---|---|---|---|---|---|
| T01 | packages/shared | `feature/feat-021-shared-config` | Khung thư mục game: `config.ts`, `api.ts` (khớp api-contract), `xp.ts` | `shared/src/games/ban-chu/{index,config,api,xp}.ts` + test, `games/index.ts` | R02 | 1, 30, 31, 49 |
| T02 | packages/shared | `feature/feat-021-geometry` | Hình học thuần. `traceShot` tính giao điểm đoạn thẳng với đường tròn (không dò từng bước như mock) để `reachableWords` không giật trên điện thoại. Test: bật tường, chạm trần, giới hạn góc, huỷ dưới bệ, từ bị che, co sân không đổi góc | `ban-chu/geometry.ts` + test | T01 | 12-15, 34 |
| T03 | packages/shared | `feature/feat-021-board` | Bảng thuần: nạp hàng (đổi so le), màu theo chùm, từ không trùng trên bảng, loang chùm, bóng lơ lửng, ô trống gần nhất, phá đá; cả trường hợp hết từ chưa dùng (ô để trống) | `ban-chu/board.ts` + test | T02 | 5, 7-10, 18, 19, 23 |
| T04 | packages/shared | `feature/feat-021-turn` | Giải một phát theo đúng thứ tự AC21: trúng/trượt, bóng nổ, điểm, chuỗi, dọn sạch, chạm vạch mất tim, đá vỡ. Trả `BanChuEvent[]` | `ban-chu/turn.ts` + test | T03 | 18-27 |
| T05 | packages/shared | `feature/feat-021-engine` | State của ván: chọn đạn (hai nghĩa đều bắn tới được, chỉ còn một thì không đổi được), đổi, đạn đang bay, đồng hồ, trần trôi, tim, thắng thua, tạm dừng, hết giờ bỏ đạn đang bay, tổng kết (6 từ trượt, `correctWordIds`, `seenWordIds`), chữ thông báo. Test cả một ván với rng cố định | `ban-chu/{engine,text}.ts` + test | T04 | 11, 12, 16, 17, 22, 28, 29, 33, 37, 40, 53-55 |
| T06 | packages/shared | `feature/feat-021-dealer` | `dealBanChuWords`: lọc dài 3-8 và cấp không quá một cấp trên; dùng `pickWords` của `core`; bỏ từ trùng `word` hoặc trùng phần nghĩa (NFC, chữ thường) rồi bù; tối đa 80 | `ban-chu/deal.ts` + test | T01 | 3-6 |
| T07 | apps/api | `refactor/feat-021-games-store` | Store nhận ván `banchu`: kiểu `StoredGameKind` (hiện `prisma-games-store.ts:72` gọi `gameKindSchema.parse`, sẽ ném lỗi), thêm `createdAt` vào `RoundRow` (cột đã có), `check`/`complete` cũ trả 404 cho ván `banchu` | `api/src/games/core/**`, `games/classic/service.ts` | R04 | 32, 49 |
| T08 | apps/api | `feature/feat-021-ban-chu-api` | 3 endpoint theo api-contract; cờ `BAN_CHU_ENABLED` mặc định tắt. Không dùng số từ cố định và ngưỡng 1 giây nhân số từ của game cũ (lô 80 từ sẽ đòi ván dài 80 giây). "Đã gặp" chỉ ghi khi nộp kết quả (Q17). e2e: 401, 404 khi tắt, 409, lô không trùng, trần 8 và 20, 1 từ/giây, nộp lại, ván người khác, id ngoài lô, "đã gặp", ván không nộp không ghi "đã gặp" | `api/src/games/ban-chu/{controller,service,flag,e2e.test}.ts`, `games/index.ts`, `.env.example`, `render.yaml` | T01, T06, T07 | 2-6, 30-33, 51 |
| T09 | apps/api | `feature/feat-021-vocab-meaning-sync` | Lệnh `vocab.js update-meanings` (mặc định chỉ liệt kê, `--apply` mới ghi): chỉ cập nhật `meaningVi` cho dòng `source = self-written` và `reviewedBy` rỗng; `docker-start.sh` chạy với `--apply` sau `seed`, lỗi thì vẫn khởi động, tắt được bằng `VOCAB_SYNC=off` (Q16) | `src/cli/vocab.ts`, `src/cli/vocab-sync.ts` + test, `docker-start.sh` | - | 6 |
| T10 | content | `feature/feat-021-meanings` | Rà nghĩa A1, A2: gần trùng ("đường" với "con đường, phố"; "nhảy" với "nhảy múa"; "mỉm cười" với "cười thành tiếng"), nghĩa dài. Test: không hai từ nào chung một phần nghĩa. **grace duyệt từng nghĩa đổi.** Ảnh hưởng cả 3 game cũ | `content/vocab/{a1,a2}.json`, `shared/src/vocab-content.test.ts` | - (vào DB đang chạy cần T09) | 6, 11 |
| T11 | apps/mobile, docs | `chore/feat-021-mobile-spike` | **Spike, làm ngay, không chờ refactor.** Bản thử trên nhánh riêng, chép `trace`/`reachable` từ `mock/ban-chu.js` (nặng hơn bản thật nên đạt ở đây là đủ): kéo ngắm, đường chấm, 50 bóng có chữ, nổ và rơi. So chỉ Reanimated với thêm Skia `Atlas`; so `PanResponder` với gesture-handler. grace thử trên iPhone bằng Expo Go. Đạt: không giật khi nổ và kéo, không khựng sau mỗi phát. **Chỉ merge ADR** | `docs/adr/0005-mobile-game-rendering.md` | - | 45, 48 |
| T12 | apps/web | `feature/feat-021-web-screens` | Route, màn bắt đầu (4 dòng luật, không chọn thời lượng), thắng/thua, đang chia từ (không bấm lặp), chưa đủ từ, lỗi và "Thử lại", game đang tắt, màn kết thúc, nộp lỗi thì gửi lại đúng ván | `app/games/ban-chu/page.tsx`, `ban-chu/{page,start-screen,result-screen,client}.ts(x)`, `ban-chu.css`, `core/client.ts` | T05, R06 (chạy thật cần T08) | 1, 2, 5, 29, 30, 32 |
| T13 | apps/web | `feature/feat-021-web-court` | Sân chơi: co theo `courtScale`, bóng DOM có ký hiệu màu, bóng đá, đạn 3 dòng, "Đổi", đồng hồ, điểm, 3 tim, trần trôi, thông báo, khoanh đáp án; chuột và cảm ứng (`touch-action: none`), huỷ dưới bệ; rộng tối đa 430; đổi cỡ cửa sổ giữ state. **Kiểm cỡ chữ ở 360x640** với "passport", "remember" | `ban-chu/{court,bubble,hud,ammo,use-game}.ts(x)`, CSS | T12 | 7, 8, 10, 11, 13-17, 19, 28, 34, 41, 44, 53, 54, 57 |
| T14 | apps/web | `feature/feat-021-web-controls` | Phủ toàn màn hình (che header, footer từ trong module, đặt `inert`), thoát có xác nhận, tạm dừng che bảng, tự dừng khi ẩn tab hoặc mất tiêu điểm cửa sổ, bàn phím, tiêu điểm thấy được, nhãn nút | `ban-chu/{controls,pause-overlay,use-keyboard,use-auto-pause}.ts(x)`, CSS | T13 | 35-37, 42, 43, 50 |
| T15 | apps/web | `feature/feat-021-web-polish` | Canvas 2D thuần cho nổ và hạt (khoảng 200, pixelRatio 1), bóng rơi, điểm bay, cảnh báo sắp và vừa mất tim, mascot (`components/practice/mascot.tsx`), âm thanh `playSound` (`correct`, `wrong`, `levelPass`), tắt hoạt ảnh theo `motionEnabled` | `ban-chu/{effects-canvas,use-feedback}.ts(x)`, CSS | T13 | 24, 27, 38-40, 55, 56 |
| T16 | apps/web | `feature/feat-021-web-entry` | Thẻ thứ tư trong `registry`, chỉ hiện khi config bật | `components/games/registry.ts`, `ban-chu/entry-card.tsx` | T08, T14, T15 | 51 |
| T17 | apps/mobile | `chore/feat-021-mobile-deps` | Cài đúng theo ADR bằng `npx expo install` (ứng viên: Skia 2.14.0, Reanimated 4.7.1, worklets 0.13.0, gesture-handler ~3.3.0), mock cho jest, test cũ xanh, `expo export` chạy | `package.json`, `pnpm-lock.yaml`, `jest.config.js`, `jest.setup.ts`, `app/_layout.tsx` (nếu cần) | T11 | 48 |
| T18 | apps/mobile, packages/shared | `feature/feat-021-mobile-screens` | Dựng module game mobile (`core/`, `ban-chu/`); hàm API; route; lời mời đăng nhập; màn bắt đầu, đang tải, rỗng, lỗi, tắt, kết thúc, gửi lại. Hết phiên giữa ván không được gỡ màn chơi | `shared/src/client.ts` + test, `app/games/ban-chu.tsx`, `components/games/ban-chu/{screen,start-screen,result-screen}.tsx`, `tests/ban-chu-screens.test.tsx` | T05 (chạy thật cần T08) | 1, 2, 5, 29, 30, 32, 49 |
| T19 | apps/mobile | `feature/feat-021-mobile-court` | Sân chơi như T13: kéo thả một ngón (bỏ ngón thứ hai), huỷ dưới bệ, vùng an toàn, chữ trên bóng `allowFontScaling={false}`, ký hiệu màu; đo lại độ mượt với hình học thật | `ban-chu/{court,bubble,hud,ammo,use-game,use-aim}.ts(x)`, test | T17, T18 | 7, 8, 10, 11, 13-17, 19, 28, 34, 45, 47, 53, 54, 57 |
| T20 | apps/mobile | `feature/feat-021-mobile-controls` | Thoát có xác nhận, tạm dừng che bảng, tắt vuốt quay lại (`gestureEnabled: false` khi đang chơi), nút Back, tự dừng khi `AppState` khác `active`, nhãn nút | `ban-chu/{controls,pause-overlay,use-auto-pause}.ts(x)`, `app/games/ban-chu.tsx`, test | T19 | 35-37, 45, 46, 50 |
| T21 | apps/mobile | `feature/feat-021-mobile-polish` | Nổ, rơi, điểm bay, cảnh báo mất tim (viền đỏ, rung, thẻ; tim vẽ bằng Skia vì iOS hiện ký tự ♥ thành emoji), mascot (`components/practice/mascot.tsx`), tắt theo `useReduceMotion`, không âm thanh | `ban-chu/{effects,use-feedback}.tsx`, test | T19 | 24, 27, 38-40, 48, 55, 56 |
| T22 | apps/mobile | `feature/feat-021-mobile-entry` | Thẻ "Game từ vựng" ở màn chính; hiện khi config bật **và** nền tảng nằm trong danh sách (iOS) | `app/(tabs)/index.tsx`, `components/games/core/entry-card.tsx`, `components/games/registry.ts`, test | T08, T20, T21 | 51 |
| T23 | apps/mobile | `chore/feat-021-ios-release` | **(Để sau.)** Phát hành **TestFlight** (Q15): `ios.bundleIdentifier`, `version`, profile EAS cho máy thật và nộp TestFlight, `EXPO_PUBLIC_*` trỏ API production, ghi các bước. Không làm hồ sơ App Store | `app.json`, `eas.json`, `README.md` | T22; việc tay của grace (mục 5) | 48 |
| T24 | docs | `docs/feat-021-acceptance` | Danh sách kiểm tay theo AC trên web (360x640, màn rộng) và iPhone, gồm ba game cũ sau refactor; sau đó grace bật cờ | `docs/planning/features/FEAT-021-game-ban-chu/acceptance.md` | T16, T22 | 2, 9, 21, 34, 44-48, 52 |

## 3. Thứ tự

1. Ngay từ đầu, song song: **T11** (spike), T09, T10, và **R01** (sau khi có quyết định về nhánh ghép chữ).
2. R01, R02, rồi hai nhánh: API (R03, R04) và web (R05, R06).
3. Sau R02: T01, rồi T02 đến T05 (nối tiếp, đường găng) và T06.
4. API: T07 (sau R04), T08.
5. Sau T05: web T12, T13, rồi T14 và T15, T16. Mobile T17, T18, T19, rồi T20 và T21, T22, T23.
6. T24, bật cờ.

Refactor đi trước mã Bắn chữ để game mới viết thẳng vào cấu trúc đích. Spike không đạt thì dừng phần mobile và báo grace; web vẫn đi tiếp.

Merge vào main là deploy production: các việc R lên thẳng người dùng nên phải xanh và đã xem tay. Cờ Bắn chữ mặc định tắt.

## 4. Rủi ro

| Rủi ro | Xử lý |
|---|---|
| Nhánh local `feature/feat-019-ghepchu-longer-round` có 2 commit chưa vào main (`764b7ef`, `fccf905`: ván Ghép chữ 10 từ), rất có thể sửa đúng các file sẽ bị tách; chưa xem được diff | grace merge hoặc bỏ **trước R01**. Merge sau refactor thì phải chép tay sang file mới |
| Đổi thứ tự gọi `rng` khi tách làm ván Ghép chữ đang chơi bị chấm sai (ván dựng lại từ `seed`, `games.service.ts:26-29`) | Test khoá theo seed ở R01 |
| Test hiện có không phủ giao diện ba game cũ | R06 chụp ảnh trước và sau; T24 chơi thử |
| `dist` cũ trên máy dev còn `games.js`, che thư mục `games/` mới | Xoá `packages/shared/dist` trước khi build; Docker build mới nên không bị |
| T09 tự ghi nghĩa vào DB production; sửa tay trong DB mà chưa đặt `reviewedBy` sẽ bị JSON ghi đè | Chỉ đụng dòng `self-written` chưa duyệt; log từng từ đã đổi; `VOCAB_SYNC=off` để tắt |
| AC34: ở 360x640 hệ số co khoảng 0,8, chữ 11 px cần cỡ khoảng 13,5 đơn vị; từ 8 chữ rộng xấp xỉ đường kính bóng 62 | Kiểm ở T13. Không đạt thì hỏi grace: giới hạn 7 chữ, bớt khoảng trống dưới vạch, hoặc nới màn tối thiểu |
| Mobile chưa từng chạy trên thiết bị (`docs/project-knowledge/san-pham-va-kien-truc.md`) | grace chạy app hiện tại trên iPhone trước hoặc cùng T11 |
| `reachableWords` làm khựng trên Hermes | T02 tính giao điểm; T11 và T19 đo |
| Mã native mới ảnh hưởng cả app, gồm Android chưa thử được | T17 kiểm `expo export`; không phát hành Android đợt này |
| Đăng nhập Google trên iOS cần development build và Apple Developer (ADR 0002); chưa biết grace đã có tài khoản chưa | Thử giao diện bằng đăng nhập thử với API ở máy; T23 chờ tài khoản |
| Đáp án ở client, `tzOffsetMinutes` do client gửi | Chấp nhận (Q3); trần 8 và 20 |
| Lô 50 từ có thể thiếu so với bảng đầy | Ô để trống; T03 có test |

Worktree `.claude/worktrees/agent-a36ed2c0bbb0a25ad` (nhánh `feature/feat-019-memory-feel`) có thay đổi **chưa commit** ở `memory-game.tsx`, `round-runner.tsx`, `games.css`, `lib/games/`: đúng các file R05 và R06 sẽ chuyển. grace cần chốt (commit và merge, hoặc bỏ) trước R05.

## 5. Việc grace làm tay
1. Quyết định nhánh Ghép chữ 10 từ (merge trước R01, hoặc bỏ).
2. Commit thư mục FEAT-021, `canvas-research.md`, `engine-research.md` (chưa được git theo dõi) trước khi giao việc.
3. Thử spike T11 trên iPhone, ghi đời máy và cảm nhận.
4. Duyệt nghĩa đổi ở T10.
5. Đặt `BAN_CHU_ENABLED=true` trên Render khi T24 đạt; `false` để tắt.
6. Cho TestFlight: kiểm đã có tài khoản Apple Developer chưa, chưa có thì đăng ký (99 USD/năm); tài khoản Expo; bundle id; OAuth client iOS thêm vào `GOOGLE_CLIENT_ID`; chạy `eas build`, nộp TestFlight.
7. Kiểm số từ `published` trong DB production (cần ít nhất 50 từ dài 3-8 trong tầm cấp của người học A1).

## 6. Phủ AC
| AC | Việc | AC | Việc | AC | Việc |
|---|---|---|---|---|---|
| 1 | T01, T12, T18 | 19 | T03, T04, T13, T19 | 37 | T05, T14, T20 |
| 2 | T08, T12, T18, T24 | 20 | T04, T13, T19 | 38 | T15, T21 |
| 3 | T06, T08 | 21 | T04, T24 | 39 | T15, T21 |
| 4 | T06, T08 | 22 | T04, T05 | 40 | T05, T15, T21 |
| 5 | T03, T06, T08, T12, T18 | 23 | T03, T04 | 41 | T13 |
| 6 | T06, T09, T10 | 24 | T04, T15, T21 | 42 | T14 |
| 7 | T03, T13, T19 | 25 | T04 | 43 | T14 |
| 8 | T03, T13, T19 | 26 | T04 | 44 | T13, T24 |
| 9 | T03, T24 | 27 | T04, T15, T21 | 45 | T11, T19, T20 |
| 10 | T03, T13, T19 | 28 | T05, T13, T19 | 46 | T20, T24 |
| 11 | T05, T10, T13, T19 | 29 | T05, T12, T18 | 47 | T19, T24 |
| 12 | T02, T05 | 30 | T01, T08, T12, T18 | 48 | T11, T17, T21, T23 |
| 13 | T02, T13, T19 | 31 | T01, T08 | 49 | R01-R06, T01, T07, T18 |
| 14 | T02, T13, T19 | 32 | T07, T08, T12, T18 | 50 | T14, T20 |
| 15 | T02, T13, T19 | 33 | T05, T08 | 51 | T08, T16, T22 |
| 16 | T05, T13, T19 | 34 | T02, T13, T19 | 52 | R01-R06, T24 |
| 17 | T05, T13, T19 | 35 | T14, T20 | | |
| 18 | T03, T04 | 36 | T14, T20 | | |

AC20 và AC26 đã bỏ. Mới: AC53-AC54 (T05, T13, T19), AC55-AC56 (T05, T15, T21), AC57 (T13, T19).
