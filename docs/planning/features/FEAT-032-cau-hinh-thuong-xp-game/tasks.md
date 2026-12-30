# FEAT-032. Việc và thứ tự

Mỗi việc một nhánh (tách từ origin/main mới nhất), một PR, merge theo thứ tự T1 đến T7. Hợp đồng: `api-contract.yaml`.

| Mã | Nơi làm | Nhánh | Việc | File dự kiến sửa | Phụ thuộc | AC liên quan |
|---|---|---|---|---|---|---|
| T1 | packages/shared | `feature/feat-032-t1-shared-xp-rules` | Schema cấu hình + mặc định; hàm thuần tính XP ván và `settleGameXp`; trường mới trong response | `games/xp-config.ts` (mới), `classic-xp.ts`, `memory/xp.ts`, `ban-chu/{api,xp}.ts`, `classic-api.ts`, `duel/{api,rules}.ts`, `games/{ghepchu,memory,wordsearch}/duel/*view*.ts`, `api.ts`, `client.ts`, `index.ts` | Không | 5, 11-16, 25 |
| T2 | apps/api | `feature/feat-032-t2-api-xp-config` | Bảng cấu hình, GET/PUT admin, ba đường tính XP đọc cấu hình và trần, lưu độ khó Tìm từ | migration `game_xp_config`, `prisma/schema.prisma`, `cms/{admin.controller,cms-store,prisma-cms-store,memory-cms-store}.ts`, `xp/game-xp-config.service.ts` (mới), `games/{games.service,ghepchu/service,ban-chu/ban-chu.service,duel/match-record.service}.ts`, `app.module.ts` | T1 | 10-20, 24, 26 |
| T3 | apps/api | `feature/feat-032-t3-api-first-win` | Thưởng ván đầu ngày ở mọi đường; `GET /games/first-win`; `xpBonus`, `capReached` | migration `game_rounds` (`xp_bonus`, `bonus_in_cap`, `bonus_day`), `games/{games-store,prisma-games-store,memory-games-store,games.controller}.ts`, các service ở T2 | T2 | 1-9, 24, 25, 26 |
| T4 | apps/web | `feature/feat-032-t4-web-xp-bonus` | Dòng thưởng trước ván và kết quả; trần động; mục "Game"; cập nhật tổng XP | `components/games/{start/start-screen,ghepchu/*,memory-screens,wordsearch-screens,ban-chu/*,round-runner,duel/result-shell}.tsx`, `lib/games/duel-match.ts`, `app/games/page.tsx`, `lib/{session,use-activity}.ts`, `components/me/{stat-cards,me-view}.tsx` | T3 | 21-24, 29, 30 |
| T5 | apps/mobile | `feature/feat-032-t5-mobile-xp-bonus` | Như T4 cho app (không có admin) | `components/games/{memory-start,memory-game,word-search-screens,ghepchu/*,ban-chu/*,duel/result-shell}.tsx`, `app/games/ban-chu.tsx`, `lib/{me-data,use-progress,session}`, `components/{app-header,me/xp-card}.tsx` | T3 | 21-24, 29, 30 |
| T6 | apps/api | `feature/feat-032-t6-total-xp` | Tổng XP gồm XP game ở mọi nơi trả `totalXp`; thêm `gameXp` | `store/{store,prisma-store,memory-store}.ts`, `me/me.controller.ts`, test | T4 (T5 nên xong), FEAT-031 đã vào main | 27, 28, 30, 25 |
| T7 | apps/web | `feature/feat-032-t7-web-admin-game-xp` | Mục "XP trò chơi" ở `/admin/xp`; nhãn nhật ký | `components/admin/{game-xp-config (mới),audit-log}.tsx`, `app/admin/xp/page.tsx`, `lib/{admin-api,game-xp-form (mới)}.ts` | T2, T4 | 10, 12, 13, 17, 18 |

## Chi tiết và test

Mọi PR chạy lint, typecheck, test toàn repo (skill `pre-pr-check`) và qua `reviewer`.

**T1.** Chỉ thêm, API chưa đổi hành vi. `ban-chu/api.ts` bỏ `.max(8)` và thêm `supportsConfiguredXp`. Trường mới trong schema response đều optional. Không thêm trường vào object `.strict()` của duel.
Test: mặc định cho đúng XP như hiện nay; `floor(đúng/N)*X` và max; per_level Lật thẻ 10 cặp = ô 1 + ô 2; per_level Tìm từ; từ chối -1, 1001, 1.5, N=0, per_level ở Ghép chữ/Bắn chữ/đấu; `settleGameXp` hai chế độ trần, trần thấp hơn đã nhận, thưởng 0, bị cắt còn 0; response thiếu trường mới vẫn parse.

**T2.** Cache cấu hình tối đa 30 giây, xóa khi lưu, không timer. Chưa có dòng DB thì dùng mặc định. `createRound` của Tìm từ lưu `state: {level}`; ván thiếu level coi là `easy`. Đấu trả `dailyCap = max(cap, 1)`. Bắn chữ cắt response về 8 khi thiếu `supportsConfiguredXp`. `dailyXpToday = min(tổng, cap)`.
Test: test XP hiện có giữ nguyên (AC11); 401/403/400 đúng ô/409/không đổi thì không ghi nhật ký; đổi cấu hình áp cho ván kết thúc sau, ván cũ không đổi; hạ trần; level lấy từ server dù client gửi khác; Bắn chữ cũ và mới.

**T3.** `settleGameXp` chạy trong transaction đã khóa hàng user (`prisma-games-store.ts` `completeRound`, `recordFinished`, `mutateRound`). Unique index một phần `(user_id, bonus_day) WHERE bonus_day IS NOT NULL` (viết tay trong SQL). Cột mới có default nên rollback được. `bonus_day` tính theo UTC+7 ở server. Thưởng cấu hình 0 thì không ghi `bonus_day`.
Test: ván đầu có, ván hai không; không đủ điều kiện không mất lượt (từng game, trận hủy, bỏ trận); gửi lại và ghi lại trận sau restart trả cùng số; hai ván song song trên Postgres thật chỉ một có thưởng; `tzOffsetMinutes` khác và mốc 00:00 giờ VN; hai chế độ trần; thưởng 0 rồi bật lại; body có `xpBonus` giả bị bỏ qua; fixture response parse được bằng schema cũ (AC25).

**T4.**
- Lỗi hoặc 404 từ `first-win`: giữ dòng hiện nay, không chặn nút chơi. Khách không gọi.
- `xpBonus > 0` mới hiện "Thưởng ván đầu ngày +N XP".
- Thanh XP không chia cho 0 khi trần 0. Câu đạt trần của đấu dùng `capReached`, không so với `score`.
- Gửi `supportsConfiguredXp: true` khi nộp Bắn chữ.
- Bỏ con số "20 XP" viết cứng ở `app/games/page.tsx`.
- Mục "Game" hiện khi `gameXp > 0`, kể cả khi ba mức đều 0. API chưa có `gameXp` thì ẩn.
- Sau kết quả ván và trận đấu gọi làm mới activity (không đợi 30 giây của `use-activity`).

Test: ba trạng thái dòng trước ván, trần 0, kết quả có/không thưởng cho bốn game và ba kiểu đấu, chip cập nhật.

**T5.** Như T4. Tổng XP trên header phải tải lại khi ván hoặc trận xong (hiện `useSourceBlock` chỉ tải lại khi focus hoặc lưu bài). Bắn chữ giữ nguyên nền tảng đang mở. Thẻ XP khi chỉ có XP game không được hiện như "chưa có XP".
Test: jest cho các màn trên, API cũ (thiếu trường). Thử tay trên thiết bị, rồi phát hành bản mới.

**T6.** Cộng ngay trong `readXpTotals` để `/me/stats`, `/me/attempts` và khóa từ vựng cùng đúng (nếu chỉ sửa controller, chip sẽ tụt về số không gồm game sau khi nộp bài). Một aggregate trên index `(user_id, completed_at)` đã có. Không cần migration.
Test: ván cũ được cộng; đổi cấu hình không đổi tổng cũ; dễ+vừa+khó+gameXp = tổng; `totalXp` của attempts và course gồm game; cập nhật `app.e2e.test.ts`; test gộp tiến độ khách vẫn đúng.

**T7.** Một nút lưu riêng cho XP game, kèm trần và thưởng; xử lý 409 như `components/admin/xp-config.tsx`; lỗi lưu giữ giá trị đã nhập; không có quyền thì không thấy mục. Để cuối, sau khi web đã xử lý được cấu hình khác mặc định.
Test: parse form, lỗi đúng ô, 409, đang tải, "Thử lại", không có quyền; chỉ Lật thẻ và Tìm từ solo có "Theo level".

## Độ phủ AC
1-9: T3. 10-20: T1, T2, T7. 21-23: T4, T5. 24: T2, T3, T4, T5. 25: T1, T2, T3, T6. 26: T2, T3. 27-28: T6. 29-30: T4, T5, T6.

## An toàn khi deploy
- T1 đến T3: web và app đang chạy bỏ qua trường mới. Sau T3 người học được thưởng; web hiện dòng thưởng từ T4.
- T4 trước T6: mục "Game" ẩn cho đến khi API trả `gameXp`.
- Sau T7 admin mới có giao diện đổi cấu hình. Bản app cũ vẫn còn giới hạn ở mục Rủi ro, nên chỉ đổi trần về 0 hoặc tăng XP Bắn chữ khi đã chấp nhận.

## Quyết định tạm của tech lead (cần grace xác nhận)
1. "Một lần mỗi ván" dùng cùng điều kiện với thưởng (Bắn chữ từ 5 từ, Ghép chữ và đấu từ 1).
2. Bắn chữ bản cũ: khi admin cho hơn 8 XP, màn kết quả bản cũ chỉ hiện 8 (server vẫn cộng đủ). Không làm vậy thì bản cũ lỗi khi đọc kết quả.
3. Đấu với trần 0: gửi `dailyCap = 1` để bản cũ không kẹt "Đang tính XP".
4. Ván bị trần cắt thưởng còn 0: màn trước ván vẫn hiện "Đã nhận thưởng ván đầu hôm nay".

## Rủi ro và điểm không làm được đúng như spec
- **AC25 với AC27/AC30:** bản app cũ hiện tổng có XP game nhưng phần chia mức không có "Game", nên các số không cộng khớp. Không lỗi, nhưng không sửa được từ server.
- **Bản app cũ:** không biết `xpBonus`; web duel cũ có thể thiếu câu đạt trần khi đổi cách tính. Trần 0 ở Bắn chữ bản cũ cho độ rộng thanh `NaN%` (chưa thử trên máy).
- **FEAT-031:** đã thêm XP khóa học vào `readXpTotals` (`store/prisma-store.ts`) và migration `0012_vocab_course`. Đặt số migration theo main lúc tách nhánh (dự kiến 0013, 0014). T6 rebase sau FEAT-031, nếu không sẽ xung đột hoặc mất XP khóa học khỏi tổng.
- Client biết đáp án Lật thẻ, Tìm từ, Bắn chữ nên giả được ván hợp lệ; per_level và per_round với X lớn làm thiệt hại lớn hơn, trần ngày là chốt chặn (thưởng ngoài trần: tối đa một lần mỗi ngày).
- Cache trong tiến trình dựa vào việc API chỉ chạy một instance (`docs/architecture.md`).
- Neon: thêm truy vấn chỉ khi mở màn trước ván, kết thúc ván, đọc stats; không có truy vấn định kỳ.
