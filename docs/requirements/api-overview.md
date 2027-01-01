# Tổng quan API

Phiên bản 1.1, ngày 02/01/2027, đối chiếu `main` tại PR #224. REST JSON (NestJS) và một namespace Socket.IO. Nguồn: controller, service, guard trong `apps/api/src`, zod trong `packages/shared/src`, BFF trong `apps/web`. Hợp đồng theo tính năng: `docs/planning/features/*/api-contract.yaml`. Khi khác nhau, code đúng. Mã `API-01`..`API-13` trùng bảng mục 9 của [srs.md](srs.md).

Tổng cộng 96 endpoint HTTP của API (`/health` không có trong bảng SRS nên ghi ở mục 2).

## 1. Quy ước chung

### 1.1. Xác thực và quyền
| Ký hiệu | Nghĩa |
|---|---|
| Công khai | Không cần token |
| Token | `Authorization: Bearer <accessToken>`; thiếu, sai hoặc hết hạn: 401 |
| `tên.quyền` | Token và `PermissionGuard`; thiếu quyền: 403. Nhiều quyền thì cần đủ tất cả. Quyền được đọc từ vai trò ở mỗi yêu cầu |
| Admin bất kỳ | Token, guard cho qua; service có thể kiểm thêm (ghi ở cột lỗi hoặc ghi chú) |

- Access token: JWT HS256, 15 phút. Refresh token: chuỗi ngẫu nhiên, 30 ngày, xoay vòng, server chỉ lưu bản băm.
- Handler dùng `PermissionGuard` mà không khai quyền thì bị từ chối (403).

### 1.2. Giới hạn tần suất và kích thước
- Toàn cục: 120 yêu cầu/phút. `/auth/*`: 10 yêu cầu/phút. Tính theo từng route và địa chỉ IP mà API nhìn thấy; vượt: 429. Cột lỗi bên dưới không nhắc lại 429 này.
- API chưa đặt `trust proxy`, web gọi qua BFF nên nhiều người dùng web có thể chung một địa chỉ. Địa chỉ thực tế khi chạy production: `[TBD]`.
- Thân JSON: tối đa 512 KB; route `/admin/*` tối đa 2 MB; vượt: 413.
- CORS: chỉ origin `WEB_ORIGIN`.

### 1.3. Lỗi, thời gian, ghi trùng
- Thân lỗi theo NestJS. Lỗi dữ liệu 400 có hai dạng: `message: ["path: lý do"]` (auth, me) hoặc `{ errors: [{ path, message }] }` (admin, từ vựng, khoá). Một số route trả 400 chỉ có câu ngắn (game, `attempts`/`stats` query).
- `POST` trả 201 trừ khi ghi khác ở cột "Trả về".
- Thời gian: ISO 8601 UTC. `tzOffsetMinutes` (-720..840, mặc định 420) do client gửi.
- `rowVersion`: khoá lạc quan. Gửi số đã đọc; lệch thì 409 và không ghi gì.

## 2. Sức khỏe (ngoài bảng SRS)
| Method, đường dẫn | Quyền | Mục đích | Trả về, lỗi |
|---|---|---|---|
| GET `/health` | Công khai | Tiến trình còn sống | `{ status: "ok" }` |
| GET `/health/db` | Công khai | Chạy một truy vấn DB | `{ status: "ok" }`; 503 khi không kết nối được DB |

## 3. API-01 Đăng nhập
Tất cả công khai, 10 yêu cầu/phút. Token trả về: `{ accessToken, refreshToken, expiresIn }`.

| Method, đường dẫn | Mục đích | Yêu cầu | Trả về | Lỗi, ghi chú |
|---|---|---|---|---|
| POST `/auth/google` | Đăng nhập Google | `{ idToken }` | 200 token | 401 token sai hoặc email chưa xác minh. Email trong `ADMIN_EMAILS` được gán vai trò Quản trị |
| POST `/auth/password` | Đăng nhập tài khoản quản trị | `{ username, password }` | 200 token | 401 một thông báo chung cho sai tên, sai mật khẩu, đang khoá. Sai 5 lần liên tiếp khoá 15 phút |
| POST `/auth/mock` | Đăng nhập demo (dev/test) | không | 200 token | 404 trừ khi `AUTH_MOCK=true`; API không khởi động nếu bật cờ này ngoài development/test |
| POST `/auth/refresh` | Đổi refresh token | `{ refreshToken }` | 200 token mới | 401. Token dùng một lần |
| POST `/auth/logout` | Thu hồi refresh token | `{ refreshToken }` | 204 | Không cần access token; token lạ vẫn 204 (gọi lại được) |

## 4. API-02 Lộ trình, bài
| Method, đường dẫn | Quyền | Mục đích | Yêu cầu | Trả về, lỗi |
|---|---|---|---|---|
| GET `/roadmap` | Công khai | Lộ trình của một tab | `?track=grammar\|cefr\|ielts` (mặc định `grammar`) | `{ track, levels: [{ level, lessons: [{ id, slug, title, order }] }] }`; 400 track sai |
| GET `/lessons/:slug` | Công khai | Nội dung bài | | `Lesson`; 404 không có, chưa xuất bản hoặc không xếp ở tab nào |

Chỉ phục vụ bản đã xuất bản. Nhiều instance thì bản mới có thể trễ tới khoảng 30 giây.

## 5. API-03 Tiến độ
Tất cả cần Token.

| Method, đường dẫn | Mục đích | Yêu cầu | Trả về | Lỗi, ghi trùng |
|---|---|---|---|---|
| GET `/me` | Hồ sơ | | `{ id, email, name }` | 401 khi tài khoản không còn |
| GET `/me/progress` | Tiến độ bài | | `[{ lessonId, status, score, updatedAt, highestDifficulty, levels }]` | |
| PUT `/me/progress/:lessonId` | Ghi tiến độ, gộp tiến độ khách | `status` (`in_progress`\|`completed`), `score?` 0..100, `difficulty?`, `levels?` (tối đa 3: `{ difficulty, status: attempted\|passed, score? }`) | 200 dòng tiến độ và `xpAwarded` | 404 bài không có. Không hạ độ khó cao nhất |
| POST `/me/attempts` | Nộp một lượt làm | `lessonId`, `answers`, `score` 0..100, `clientAttemptId?` (UUID), `difficulty?`, `mode?` (`full`\|`retry`), `passed?` | 201 `{ id, xpAwarded, firstPass, totalXp }` | 404 bài không có; 413 `answers` > 64 KB. Gửi lại cùng `clientAttemptId` trả kết quả đã lưu, không cộng XP lần nữa. Server tự chấm "đạt" khi độ khó có câu chấm được |
| GET `/me/attempts` | Lịch sử | `?lessonId=&limit=` (1..50, mặc định 20) | `[{ id, lessonId, score, createdAt, difficulty, xpAwarded }]` | 400 query sai |
| GET `/me/stats` | Chuỗi ngày, XP | `?tzOffsetMinutes=` | `{ currentStreakDays, longestStreakDays, completedLessons, attemptsCount, totalXp, xpByDifficulty, gameXp }` | 400 query sai |

## 6. API-04 Cấu hình XP
| Method, đường dẫn | Quyền | Trả về |
|---|---|---|
| GET `/xp-config` | Công khai | `{ easy, medium, hard }`; `Cache-Control: public, max-age=30` |

## 7. API-05 Khoá từ vựng (học viên)
| Method, đường dẫn | Quyền | Mục đích | Yêu cầu | Trả về, lỗi |
|---|---|---|---|---|
| GET `/course/decks` | Công khai | Các bộ có bài đã đăng | | danh sách bộ (`level`, `lessonCount`, `cardCount`) |
| GET `/course/decks/:deckId` | Công khai | Một bộ và các bài | | 404 |
| GET `/course/lessons/:lessonId` | Công khai | Thẻ của một bài | | `{ id, deckId, deckTitle, order, title, version, cards }`; 404 nếu ẩn hoặc chưa đăng |
| GET `/me/course` | Token | Tiến độ khoá | | `[{ lessonId, cardsDone, passed[], updatedAt }]` |
| POST `/me/course/:lessonId/cards` | Token | Báo đã học hết thẻ | `{ version }` | 200 `{ xpAwarded, totalXp }`; 404; 409 `reason: stale` hoặc `locked` |
| POST `/me/course/:lessonId/quiz` | Token | Nộp bài tập, server chấm | `{ version, difficulty, seed, answers[] }` | 200 điểm, `passed`, `xpAwarded`, `totalXp`; 400 sai số câu; 404; 409 `stale` hoặc `cards_not_done` |

Thân yêu cầu của hai `POST` là strict (trường lạ: 400). XP chỉ tính một lần cho mỗi bài và chế độ.

## 8. API-06 Game một người
Cần Token, trừ `/games/ban-chu/config`.

| Method, đường dẫn | Mục đích | Yêu cầu | Trả về | Lỗi, ghi trùng |
|---|---|---|---|---|
| GET `/games/topics` | Chủ đề để chọn | | `{ topics: [{ key, count }] }` | |
| GET `/games/first-win` | Thưởng ván đầu trong ngày | | `{ xp, claimed }` | |
| POST `/games/rounds` | Chia ván Lật thẻ, Tìm từ, Ghép chữ | `game` (`memory`\|`wordsearch`\|`ghepchu`), `level?`, `topic?`, `size?`, `reviewOf?` | 201 `{ roundId, game, ... }` theo game | 400; 404 `reviewOf` không hợp lệ; 409 không đủ từ hoặc không có từ cần ôn |
| POST `/games/rounds/:id/check` | Ghép chữ: kiểm một từ | `index`, `letters[]`, `attempt?` | 201 `{ correct, added, hints, wrongCount, canReveal, streak }` | 400; 404; 409 `WORD_DONE`. Gửi lại cùng `attempt` không đếm thêm |
| POST `/games/rounds/:id/hint` | Ghép chữ: mở một chữ | `index`, `filled[]`, `use` (1..2) | 201 `{ position, letter, hints, used, max }` | 400; 404; 409 `WORD_DONE`, `WORD_LIMIT`, `NO_HINTS`. Gửi lại cùng `use` không trừ thêm |
| POST `/games/rounds/:id/reveal` | Ghép chữ: xem đáp án | `index` | 201 `{ revealed: true }` | 404; 409 `WORD_DONE` khi chưa sai đủ 2 lần. Gọi lại được |
| GET `/games/ghepchu/progress` | Gợi ý, sao theo chủ đề | `?tzOffsetMinutes=` | `{ hints, hintCap, giftAvailable, topics }` | 400 |
| POST `/games/ghepchu/gift` | Quà gợi ý hằng ngày | `tzOffsetMinutes?` | 201 `{ hints, added }` | 409 đã nhận |
| POST `/games/rounds/:id/complete` | Kết thúc ván, tính XP | `durationMs` (tối đa 1 giờ), `tzOffsetMinutes?`, `foundWords?`, `pairs?`, `moves?`, `answers?` | 201 `{ roundId, completed, wordsDone, wordsTotal, xpEarned, xpAwarded, xpBonus, dailyXpToday, dailyCap, capReached, reason? }` | 400; 404 ván không phải của mình hoặc thuộc Bắn chữ, đấu. Gửi lại không cộng XP lần nữa. Ghép chữ tự tính từ trạng thái server |
| GET `/games/ban-chu/config` | Bật/tắt Bắn chữ | | Công khai; luôn `{ enabled: true }` | |
| POST `/games/ban-chu/rounds` | Chia lô từ | không | 201 `{ roundId, game, words }` | 409 không đủ từ |
| POST `/games/ban-chu/rounds/:id/complete` | Kết thúc ván | `correctWordIds`, `seenWordIds`, `tzOffsetMinutes?`, `supportsConfiguredXp?` | 201 `{ roundId, wordsCounted, xpEarned, xpAwarded, xpMaxPerRound, xpBonus, dailyXpToday, dailyCap, capReached, reason? }` | 400; 404. Gửi lại không cộng XP lần nữa |

## 9. API-07 Đấu online

### 9.1. HTTP
Cần Token. Khi `DUEL_ENABLED=false`, mọi route trừ `config` trả 404.

| Method, đường dẫn | Mục đích | Yêu cầu | Trả về | Lỗi |
|---|---|---|---|---|
| GET `/games/duel/config` | Game đấu nào đang bật | | `{ enabled, games: { ghepchu, memory, wordsearch } }` | |
| POST `/games/duel/ticket` | Vé một lần mở socket | không | 201 `{ ticket, expiresAt }` (sống 60 giây) | 404 |
| POST `/games/duel/rooms` | Tạo phòng | `game?` (mặc định `ghepchu`), `topic?`, `size` 10\|15\|20 (bắt buộc với Ghép chữ) | 201 `{ roomId, code, game }` | 400; 409 `GAME_DISABLED`, `NOT_ENOUGH_WORDS`, `ALREADY_IN_ROOM` (đang trong trận) |
| POST `/games/duel/rooms/join` | Vào phòng bằng mã | `code` (6 ký tự), `games?[]` | 200 `{ roomId, code, game }` | 400; 404 `ROOM_NOT_FOUND` (cả khi bị chặn hoặc client không hỗ trợ game); 409 `ROOM_FULL`, `GAME_DISABLED`, `ALREADY_IN_ROOM`; 429 sau 10 mã sai/phút/tài khoản |
| POST `/games/duel/reports` | Báo cáo, chặn đối thủ | `matchId` (UUID), `block`, `reason?` (`nickname`\|`cheating`\|`other`) | 204 | 400; 404 không phải người chơi của trận |

Đang ở phòng chờ khác thì được rời tự động khi tạo hoặc vào phòng mới. Không có `clientRequestId`; vào lại phòng mình đang ở trả cùng kết quả.

### 9.2. Socket.IO
- Namespace `/duel`, chỉ transport `websocket`. Web nối thẳng tới API, không qua BFF.
- Handshake `auth: { ticket, roomId, games? }`. Mỗi lần kết nối cần vé mới. Origin phải trống, bằng `WEB_ORIGIN` hoặc trùng host API.
- `connect_error.message`: `UNAUTHORIZED` (tắt đấu, origin lạ, vé sai, đã dùng, hết hạn) hoặc `NOT_IN_ROOM` (không có ghế, hoặc client không hỗ trợ game của phòng).
- Mỗi người một kết nối; kết nối mới thay kết nối cũ. Ping 8 giây, timeout 8 giây. Mất kết nối trong trận được giữ ghế 30 giây.

**Server gửi**
| Sự kiện | Payload |
|---|---|
| `duel:state` | Trạng thái đầy đủ cho riêng người nhận: `{ game, version, serverNow, you, roomId, code, roomStatus, settings: { topic, size? }, players[], match }`. Client bỏ bản có `version` cũ hơn |
| `duel:replaced` | Không payload; kết nối bị thiết bị khác thay, không tự nối lại |

`roomStatus`: `waiting`, `ready`, `in_match`, `closed`, `expired`. `players[]`: `seat`, `nickname`, `owner`, `ready`, `connected`, `graceEndsAt`, `score` (Ghép chữ thêm `submitted`, `hintsLeft`).

| `match` theo game | Trường chính |
|---|---|
| Chung | `matchId`, `status` (`countdown`\|`in_progress`\|`completed`\|`cancelled`), `deadlineAt`, `result` |
| `ghepchu` | `roundIndex`, `total`, `phase` (`open`\|`reveal`), `puzzle` (không kèm đáp án), `yourResult`, `openedHints`, `reveal` |
| `memory` | `style`, `turn`, `turnSeat`, `phase` (`turn`\|`show`), `cards[]` (thẻ úp không lộ mặt) |
| `wordsearch` | `level`, `size`, `cells`, `words[]` (gợi ý; `word` chỉ có khi được lộ) |
| `result` | `winnerSeat`, `endReason` (`finished`, `left`, `disconnect_timeout`, `cancelled`), `xpAwarded`, `dailyXpToday`, `dailyCap` (0 khi chưa ghi XP), `xpBonus?`, `capReached?`, danh sách từ |

**Client gửi** (mỗi sự kiện có ack `{ ok: true }` hoặc `{ ok: false, code }`)
| Sự kiện | Payload | Mục đích, ghi chú |
|---|---|---|
| `duel:ready` | `{ ready }` | Sẵn sàng |
| `duel:start` | không | Chủ phòng bắt đầu; `NOT_OWNER`, `NOT_READY`, `GAME_DISABLED` |
| `duel:submit` | `{ actionId, matchId, roundIndex, letters[] }` | Ghép chữ: nộp từ |
| `duel:hint` | `{ actionId, matchId, roundIndex, filled[] }` | Ghép chữ: gợi ý |
| `duel:flip` | `{ actionId, matchId, turn, position }` | Lật thẻ |
| `duel:claim` | `{ actionId, matchId, start: [row, col], end: [row, col] }` | Tìm từ; tối đa 2 lần/giây/tài khoản |
| `duel:leave` | không | Rời phòng; đang chơi thì có thể bị xử thua |
| `duel:rematch` | không | Đấu lại; người thứ hai đồng ý thì bắt đầu ngay |

- `actionId` là UUID: gửi lại cùng `actionId` chỉ được tính một lần.
- Chống spam: quá 30 thông điệp trong 5 giây trên một kết nối trả `RATE_LIMITED` (`claim` vượt giới hạn riêng cũng vậy).
- Payload sai hoặc nước đi của game khác: `INVALID`.

| Mã lỗi | Nghĩa |
|---|---|
| `NOT_IN_ROOM`, `ROOM_CLOSED`, `ROOM_FULL` | Không còn ghế, phòng đã đóng, phòng đầy |
| `NOT_OWNER`, `NOT_READY`, `GAME_DISABLED` | Không phải chủ phòng, chưa đủ điều kiện, game đã tắt |
| `WRONG_ROUND`, `TOO_LATE` | Sai trận, vòng, lượt; hết giờ |
| `ALREADY_SUBMITTED`, `INCOMPLETE`, `NO_HINTS`, `WORD_LIMIT` | Ghép chữ |
| `NOT_YOUR_TURN`, `CARD_UNAVAILABLE` | Lật thẻ |
| `NO_WORD`, `WORD_TAKEN` | Tìm từ |
| `INVALID`, `RATE_LIMITED` | Dữ liệu sai hoặc lỗi server; quá nhanh |

## 10. API-08 Admin bài
| Method, đường dẫn | Quyền | Mục đích, yêu cầu | Trả về, lỗi |
|---|---|---|---|
| GET `/admin/me` | Admin bất kỳ | Quyền của mình (mọi người đăng nhập) | `{ permissions }` |
| GET `/admin/lessons` | `lesson.read_draft` | Mọi bài, không phân trang | `[{ id, slug, title, level, order, publishedNumber, latestNumber, latestStatus, archived }]` |
| GET `/admin/lessons/export` | `lesson.read_draft` | `?ids=a,b` (tối đa 200), `source=published\|latest` | `{ lessons, skipped: [{ id, reason }] }`; 400 |
| POST `/admin/lessons/import/preview` | `lesson.edit` | `{ content, placement? }`, không ghi | 200 `{ status, lessonId, latestNumber, errors, warnings, changes }`; `status`: `new`, `changed`, `identical`, `open_draft`, `archived`, `invalid` |
| POST `/admin/lessons/import` | `lesson.edit` | `{ content, expectedLatest, placement? }` | 201 phiên bản nháp; 400; 409 bài lưu trữ, đang có nháp, giống hệt, hoặc `expectedLatest` lệch |
| POST `/admin/lessons` | `lesson.edit` | `{ content, placement? }` tạo bài | 201 phiên bản nháp; 400 (cả trùng mã, slug, thứ tự); 409 trùng khi ghi đồng thời |
| GET `/admin/lessons/:id/versions` | `lesson.read_draft` | Các phiên bản | `[{ lessonId, number, status, rowVersion, content, authorId, updatedAt }]`; 404 |
| POST `/admin/lessons/:id/versions` | `lesson.edit` | Mở nháp mới từ bản mới nhất | 201; 404; 409 kèm bản nháp đang mở |
| GET `/admin/lessons/:id/versions/:number` | `lesson.read_draft` | Một phiên bản | 404 |
| PUT `/admin/lessons/:id/versions/:number` | `lesson.edit` | `{ content, rowVersion }`; lưu đưa bản về `draft` | 200; 400 (cả thiếu `rowVersion`); 409 đã xuất bản hoặc lệch `rowVersion` |
| POST `/admin/lessons/:id/versions/:number/submit` | `lesson.submit` | `{ rowVersion }` | 200; 400; 409 |
| POST `/admin/lessons/:id/versions/:number/publish` | `lesson.publish` | `{ rowVersion }`; bản `in_review`, hoặc quay lại bản `superseded` (tạo phiên bản mới) | 200; 400 nội dung lỗi; 409 bản nháp chưa gửi duyệt, đang xuất bản, lệch `rowVersion` |
| POST `/admin/lessons/:id/archive` | `lesson.archive` | Lưu trữ bài | 204; 404 |

`placement` = `{ programId, groupId, levelCode? }`. Không kiểm người xuất bản có phải người viết bản đó hay không.

## 11. API-09 Admin người dùng, vai trò, nhật ký
Danh sách có phân trang trả `{ items, total, page, pageSize }`, 25 dòng/trang.

| Method, đường dẫn | Quyền | Yêu cầu | Trả về, lỗi |
|---|---|---|---|
| GET `/admin/users` | `user.manage` | `?q=&roleId=&page=` | trang người dùng; 400 tham số lạ |
| PUT `/admin/users/:userId/roles` | `user.manage` | `{ roleIds[] }` | 200 `{ ok: true }`; 400 vai trò không có; 404; 409 phải còn ít nhất một Quản trị |
| GET `/admin/roles` | `role.manage` | | danh sách vai trò |
| POST `/admin/roles` | `role.manage` | `{ name, permissions[] }` | 201; 400; 409 trùng tên |
| PUT `/admin/roles/:roleId` | `role.manage` | `{ name, permissions[] }`; vai trò Quản trị luôn giữ đủ quyền | 200; 404; 409 trùng tên |
| GET `/admin/audit` | `audit.read` | `?page=&action=&q=&from=&to=` (ngày theo giờ Việt Nam) | trang nhật ký |

Quyền hiện có (14): `lesson.read_draft`, `lesson.edit`, `lesson.submit`, `lesson.publish`, `lesson.archive`, `user.manage`, `role.manage`, `audit.read`, `xp.manage`, `game.manage`, `vocab.read`, `vocab.edit`, `vocab.publish`, `program.manage`. Server không giới hạn người có `user.manage` hoặc `role.manage` chỉ được cấp quyền mình đang có.

## 12. API-10 Admin XP, cấu hình game
| Method, đường dẫn | Quyền | Yêu cầu | Trả về, lỗi |
|---|---|---|---|
| GET `/admin/xp-config` | `xp.manage` | | `{ easy, medium, hard, rowVersion, updatedBy, updatedAt }` |
| PUT `/admin/xp-config` | `xp.manage` | `{ easy, medium, hard, rowVersion }` (strict) | 200; 400; 409 kèm cấu hình mới. Giá trị không đổi thì không ghi |
| GET `/admin/game-xp-config` | `xp.manage` | | `{ config, rowVersion, updatedBy, updatedAt }` |
| PUT `/admin/game-xp-config` | `xp.manage` | `{ config, rowVersion }` (strict) | Như trên; ván kết thúc có thể dùng cấu hình cũ tới 30 giây trên instance khác |
| GET `/admin/game-config/memory` | `game.manage` | | `{ style, updatedBy, updatedAt }` |
| PUT `/admin/game-config/memory` | `game.manage` | `{ style: cards\|seeds\|hive\|table }` | 200; 400. Không có `rowVersion`, lần ghi sau thắng |

## 13. API-11 Admin từ vựng và chủ đề
| Method, đường dẫn | Quyền | Yêu cầu | Trả về, lỗi |
|---|---|---|---|
| GET `/admin/vocab` | `vocab.read` | `?q&level&topic&status&program&unreviewed&page&pageSize` (mặc định 50, tối đa 100) | `{ items, total, page, pageSize, publishedByLevel }` |
| GET `/admin/vocab/:id` | `vocab.read` | | một từ; 404 |
| POST `/admin/vocab` | `vocab.read` + `vocab.edit` | từ mới, `programIds?` (strict) | 201; 400; 409 kèm `existingId` |
| POST `/admin/vocab/import` | `vocab.read` + `vocab.edit` | `{ dryRun, programId, rows[] }` (1..500 dòng) | 200 `{ rows, created }`; từ đã có thì bỏ qua |
| POST `/admin/vocab/bulk` | `vocab.read` + `vocab.publish` | `{ action: review\|publish\|hide, items: [{ id, rowVersion }] }` (1..100) | 200 `{ done, failed: [{ id, reason }] }` |
| PUT `/admin/vocab/:id` | `vocab.read`; service cần thêm `vocab.publish` nếu từ đang đăng, ngược lại `vocab.edit` | các trường (không có `word`), `rowVersion` | 200; 400; 403; 404; 409 |
| POST `/admin/vocab/:id/submit` | `vocab.read` + `vocab.edit` | `{ rowVersion }` | 200; 400 thiếu từ loại, cấp, chủ đề; 404; 409 |
| POST `/admin/vocab/:id/publish` | `vocab.read` + `vocab.publish` | `{ rowVersion }`; từ `draft` hoặc `in_review` | như trên |
| POST `/admin/vocab/:id/hide` | `vocab.read` + `vocab.publish` | `{ rowVersion }`; từ đang đăng về `draft` | 200; 404; 409 |
| GET `/admin/topics` | `vocab.read` | | `{ rowVersion, topics: [{ key, name, wordCount }] }` |
| PUT `/admin/topics` | `program.manage` | `{ rowVersion, topics }` thay toàn bộ | 200; 400; 409 `in_use` hoặc `stale` |

## 14. API-12 Admin khoá từ vựng
| Method, đường dẫn | Quyền | Yêu cầu | Trả về, lỗi |
|---|---|---|---|
| GET `/admin/course` | `vocab.read` | | mọi bộ và bài kèm trạng thái, `rowVersion` |
| GET `/admin/course/lessons/:lessonId` | `vocab.read` | | thẻ nháp và thẻ đang đăng; 404 |
| GET `/admin/course/decks/:deckId/export` | `vocab.read` | | `{ deck, lessons }` đúng khuôn nhập; 404 |
| POST `/admin/course/import` | `vocab.read` + `vocab.edit` | `{ file, dryRun, placement? }` | 200 `{ deck, lessons: [{ id, title, cardCount, action }] }`; 400. Nhập lại nội dung giống thì `unchanged`. Tên, thứ tự bộ chỉ đổi khi có thêm `vocab.publish` |
| POST `/admin/course/lessons/:lessonId/submit` | `vocab.read` + `vocab.edit` | `{ rowVersion }` | 200; 404; 409 |
| POST `/admin/course/lessons/:lessonId/publish` | `vocab.read` + `vocab.publish` | `{ rowVersion }`; không bắt buộc đã gửi duyệt | 200; 404; 409 |
| POST `/admin/course/lessons/:lessonId/hide` | `vocab.read` + `vocab.publish` | `{ rowVersion }` | 200; 404; 409 |
| POST `/admin/course/decks/:deckId/publish` | `vocab.read` + `vocab.publish` | | 200 `{ published }`; đăng mọi bản nháp không bị ẩn; 404 |

## 15. API-13 Admin khoá học (chương trình)
Mã lỗi chung: 400 `{ errors }`, 404, 409 khi `rowVersion` cũ. "Đọc" = có ít nhất một trong `lesson.read_draft`, `vocab.read`, `program.manage` (thiếu: 403). `:type` là `lesson` hoặc `cards`.

| Method, đường dẫn | Quyền | Yêu cầu | Trả về, lỗi |
|---|---|---|---|
| GET `/admin/programs` | Đọc | | `[Program]` kèm `unitCount` |
| POST `/admin/programs` | `program.manage` | `{ id, name, description?, levelScaleId?, sortOrder?, status: draft\|open\|hidden }` | 201 chi tiết; 400 trùng mã |
| GET `/admin/programs/:programId` | Đọc | | khoá và nhóm |
| PUT `/admin/programs/:programId` | `program.manage` | các trường trên (không `id`) và `rowVersion` | 200; 400 đổi thang khi còn bài theo trình độ; 409 |
| DELETE `/admin/programs/:programId` | `program.manage` | | 204; 409 khoá hệ thống hoặc còn bài |
| PUT `/admin/programs/:programId/groups` | `program.manage` | `{ rowVersion, groups: [{ id?, code, name, description? }] }` | 200; 400; 409 |
| GET `/admin/programs/:programId/units` | Đọc | | bài; loại nào thiếu quyền đọc thì không trả |
| PUT `/admin/programs/:programId/groups/:groupId/order` | Admin bất kỳ; service kiểm quyền | `{ units: [{ type, id }] }` | 204; 403; 409 danh sách đã đổi |
| GET `/admin/units/:type/:unitId/placements` | Admin bất kỳ; cần quyền đọc của loại | | `[{ programId, groupId, levelCode, position }]`; 403; 404 |
| PUT `/admin/units/:type/:unitId/placements` | Admin bất kỳ; service kiểm quyền | `{ placements[] }` (tối đa 20) thay toàn bộ | 200; 400; 403; 404. Không có `rowVersion` |
| GET `/admin/level-scales` | Đọc | | `[{ id, name, rowVersion, levels }]` |
| POST `/admin/level-scales` | `program.manage` | `{ id?, name, levels: [{ code, name }] }` | 201; 400 |
| PUT `/admin/level-scales/:scaleId` | `program.manage` | như trên và `rowVersion` | 200; 400; 404; 409 stale hoặc mức đang dùng |

Đổi vị trí hoặc thứ tự: bài đang xuất bản cần `lesson.publish`/`vocab.publish`; bài chưa xuất bản cần `lesson.edit`/`vocab.edit`.

## 16. BFF của web và cookie
Trình duyệt gọi `/api/*` cùng origin; Next gắn token rồi gọi API.

| Route web | Method | Chuyển tới, hành vi |
|---|---|---|
| `/api/auth/login` | POST | `{ idToken }` -> `/auth/google`; `{ username, password }` -> `/auth/password`; `{ mock: true }` -> `/auth/mock` (dev/test). Đặt cookie, trả `{ user }` (gọi thêm `/me`). Lỗi: 400, 401, 404, 429, 502, 503 |
| `/api/auth/logout` | POST | `/auth/logout`, xoá cookie, 204 |
| `/api/session` | GET | `/me` -> `{ user }` hoặc 401; đặt lại cookie đánh dấu |
| `/api/me/[...path]` | GET, POST, PUT | `/me/...` (gồm `/me/course`) |
| `/api/games/[...path]` | GET, POST, PUT | `/games/...` |
| `/api/admin/[...path]` | GET, POST, PUT, DELETE | `/admin/...`; thân tối đa 2 MB |
| `/api/xp-config` | GET | `/xp-config`, công khai; API không tới được: 502 |

| Cookie | Nội dung | Path | Hạn |
|---|---|---|---|
| `ielts_at` | access token -> header `Authorization: Bearer` | `/api` | bằng `expiresIn` |
| `ielts_rt` | refresh token -> thân `/auth/refresh`, `/auth/logout` | `/api` | 30 ngày |
| `ielts_s` | `1`, đánh dấu có phiên để middleware chặn trang (không phải token) | `/` | 30 ngày |

- Cả ba: `httpOnly`, `SameSite=Lax`, `Secure` khi production.
- Thiếu access token hoặc API trả 401: BFF refresh một lần (các yêu cầu song song dùng chung kết quả trong 10 giây) rồi gọi lại. Refresh bị từ chối: xoá cookie, 401. API không tới được, 5xx hoặc 429 khi refresh: 503, giữ cookie.
- CSRF: method ghi có header `Origin` khác `WEB_ORIGIN` (hoặc origin của web): 403.
- Proxy từ chối đoạn đường dẫn `.`, `..` (404); thân của `me`, `games` tối đa 64 KB (413).
- Cổng đăng nhập của web chỉ là giao diện; các endpoint ghi "Công khai" vẫn gọi được mà không đăng nhập.
- Mobile gọi API trực tiếp bằng Bearer.

## 17. Tương thích ngược với app cũ
API không đánh số phiên bản trên đường dẫn và không kiểm phiên bản app. Phiên bản app tối thiểu được hỗ trợ: `[TBD]`.

| Client cũ gửi thiếu hoặc không hiểu | Server xử lý |
|---|---|
| `attempts` không có `difficulty` | Vẫn lưu, không cộng XP |
| `difficulty` không còn trong bài đã xuất bản | Vẫn 201, XP 0, để hàng đợi offline không bị bỏ |
| Không có `clientAttemptId` | Nhận, nhưng không chống trùng |
| Không có `mode`, `passed` | `full`; server tự chấm, câu mở không chấm được thì đạt khi `score` = 100 |
| Ghép chữ `check` không có `attempt` | Từ đã giải gửi lại vẫn trả lời, không đếm thêm |
| Lật thẻ `complete` không có `pairs` | Suy từ `moves` (chỉ tính bảng đầu) |
| Tìm từ không có `level`; ván cũ không lưu level | `easy` |
| Bắn chữ không có `supportsConfiguredXp` | XP trong câu trả lời bị chặn ở mức trần cũ |
| App cài sẵn hỏi `/games/ban-chu/config` | Luôn `enabled: true` |
| Đấu: không gửi `game` khi tạo phòng | `ghepchu` |
| Đấu: không khai `games` | Chỉ hỗ trợ `ghepchu`; mã phòng game khác trả `ROOM_NOT_FOUND`, socket trả `NOT_IN_ROOM` |
| `duel/config` | `enabled` giữ nghĩa cũ, `games` là trường thêm |

Quy tắc chung: trường mới là tuỳ chọn; client không phụ thuộc trường lạ; loại nội dung mới dùng endpoint riêng, không đổi `lessonSchema` (NFR-16). Các thân yêu cầu "strict" (admin, khoá từ vựng) từ chối trường lạ. Ngoại lệ đã phá tương thích: `submit` và `publish` bài bắt buộc `rowVersion` (chỉ ảnh hưởng web admin).

## 18. Biến môi trường
Danh sách ở `.env.example`. API cần `DATABASE_URL`, `JWT_SECRET` (>= 32 ký tự), `GOOGLE_CLIENT_ID` (nhiều id, cách nhau bằng phẩy); tuỳ chọn `WEB_ORIGIN`, `ADMIN_EMAILS`, `ADMIN_USERNAME` + `ADMIN_PASSWORD_HASH`, `DUEL_ENABLED`, `DUEL_MEMORY_ENABLED`, `DUEL_WORDSEARCH_ENABLED` (ba công tắc đấu mặc định bật). Web: `NEXT_PUBLIC_API_URL` (hoặc `API_URL` phía server), `NEXT_PUBLIC_REALTIME_URL` (tuỳ chọn, địa chỉ socket), `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
