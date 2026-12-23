# Report 2: Lật thẻ (`memory`)

Nhãn: xem [01-inventory.md](01-inventory.md). Viết tắt đường dẫn: `svc` = `apps/api/src/games/games.service.ts`, `rr` = `apps/web/components/games/round-runner.tsx`, `mg` = `components/games/memory-game.tsx`, `words` = `packages/shared/src/games/core/words.ts`.
Audit lại ngày 2026-12-23, nền `e6c0d37` (`git diff HEAD origin/main` rỗng, `origin/main` = `e193fd2`). Mã đã phát hành không đổi so với lần trước, nên nhãn và evidence ở A-N vẫn đúng; không chạy lại phép đo XP.

Bản đang làm dở `feature/feat-019-latthe-stages` (chưa commit, **chưa phát hành**) thay gần hết luật dưới đây. Spec `lat-the-spec.md`: grace duyệt mock ("làm luôn"), chọn phương án C và giữ cả 4 kiểu bàn; phần XP còn chờ chốt. Ghi ở cột "Bản dở" và ở mục "Kiểm bản đang làm dở" cuối file.

Test: main shared 724, web 264, api 148 (42 bỏ qua), mobile 234; bản dở shared 745, web 263, api 153 (42 bỏ qua), mobile 239. Đều đạt.

## A. Tổng quan
| Mục | Hiện trạng | Nhãn | Evidence |
|---|---|---|---|
| Mục đích | Ôn cặp từ Anh, nghĩa Việt | XM | `apps/web/app/games/page.tsx:6` |
| Gameplay | 12 thẻ úp, lật 2 thẻ; khớp thì giữ, sai thì úp sau 0,9s | XM | `memory/deck.ts`, `lib/games/memory-state.ts`, `mg:7` |
| Người chơi | Đã đăng nhập, người học trình độ thấp | XM | `games.controller.ts` (`JwtAuthGuard`), CLAUDE.md |
| Bắt đầu / kết thúc | Mở `/games/memory` là chia ván ngay; hết cặp thì nộp | XM | `rr:26`, `mg:20-25` |
| Chế độ | Một chế độ, một người | XM | |
| Game gốc làm căn cứ | Memory cổ điển | CĐT trên main | `nghien-cuu-lat-the.md` (chưa commit) |

## B. Cấu trúc
| Mục | Hiện trạng | Nhãn | Bản dở |
|---|---|---|---|
| Level, chapter, stage | Không có | CTK | Tối đa 5 bàn |
| Thử thách mỗi ván | 6 cặp | XM `svc:12` | 4, 6, 8, 8, 8 cặp |
| Mở khoá, hoàn thành | Không mở khoá; hoàn thành khi đủ 6 cặp | XM | Hết giờ hoặc sạch bàn cuối |
| Chơi lại | "Ván mới (từ khác)"; không chơi lại bộ cũ | XM `rr`, FEAT-019 mục 11 | |
| Bỏ qua, endless | Không | CTK, CĐT | |

## C. Nội dung
| Mục | Hiện trạng | Nhãn | Evidence |
|---|---|---|---|
| Kho | 210 từ trong repo (A1 124, A2 86), 15 chủ đề, không trùng từ, không trùng phần nghĩa | XM | đếm `content/vocab/*.json` |
| Số từ `published` trên production | Chưa kiểm | CXM | |
| Độ dài dùng | 3-12 chữ | XM | `svc:13` |
| Phân bố | ~70% cấp người học, còn lại cấp dưới; tránh 30 từ gần nhất | XM | `words:47-56`, `svc:49` |
| Lỗi chọn cấp khi hết từ mới | Có thể lấy từ cấp cao | XM (GAP-14) | `words:53` |
| Chọn chủ đề | Không | CTK | |
| Đáp án hợp lệ | Đúng `wordId` và khác mặt | XM | `memory/deck.ts` |
| Thêm, sửa, gỡ nội dung | Chỉ qua JSON cho từ mới; không sửa được từ đã vào DB | XM (GAP-09) | `cli/vocab.ts:39` |
| Nghĩa đã rà | Chưa, nhưng đã tự xuất bản | MT (GAP-05) | `docker-start.sh:20`, ADR 0004 |
| Nghĩa dài trên thẻ | Dài nhất 21 ký tự; FEAT-019 giả định tối đa ~14 | CXM, MT | `components/games/games.css` `.gm-face` |

## D. Thời gian
| Mục | Hiện trạng | Nhãn |
|---|---|---|
| Giờ ván, đếm ngược, hết giờ, cộng/trừ, tạm dừng, gia hạn, theo level | Không có | CTK; bản dở: 120s, xem trước 3-4s, cảnh báo 10s, tự tạm dừng |
| Thời gian đo | Client gửi `durationMs`; dưới 6s thì không XP; trên 60 phút bị từ chối 400 | XM `rr:42`, `svc:82`, `classic-api.ts:19` |

## E. Gợi ý
Không có gợi ý, không giới hạn, không phạt, không mua thêm. **CTK, CĐT** (không tài liệu nào nói Lật thẻ cần hay không cần gợi ý). Bản dở thay bằng xem trước thẻ.

## F. Thắng, thua
| Mục | Hiện trạng | Nhãn |
|---|---|---|
| Thắng | Ghép đủ 6 cặp | XM |
| Thua, mạng, giới hạn sai, hết giờ, hồi sinh | Không có | XM (không thua được) |
| Kết thúc bất thường | Thoát/tải lại: mất ván, ván nằm mãi `started` | XM `rr:53` |
| Server xác nhận thắng | Chỉ kiểm `moves >= 6` | XM (GAP-11) `svc:109` |

## G. Điểm, thưởng
| Mục | Hiện trạng | Nhãn |
|---|---|---|
| XP | `max(1, round(6 × hiệu suất))`, hiệu suất = `(18 − moves)/12 + 0.5` kẹp 0..1; moves 6 và 12 cùng 6 XP, 18 được 3, 30 được 1 | XM (đo) `memory/xp.ts:3-4` |
| Trần | 20 XP/ngày dùng chung mọi game | XM `core/daily-cap.ts`; vượt được (GAP-12) |
| Vào tổng XP, mục tiêu ngày, streak | Không | MT với FEAT-019 mục 5.1 (GAP-13) |
| Điểm số, theo thời gian, phạt, sao, huy hiệu, streak, xếp hạng | Không | CTK; bản dở có điểm, chuỗi, sao, XP = 1/3 cặp (**đề xuất chờ chốt**) |
| Chỉnh XP ở admin | Không | CTK, MT với mục 11 FEAT-019 |

## H. Độ khó
Một mức duy nhất; chỉ khác ở cấp CEFR của từ. Không điều chỉnh, không cân bằng. **CTK, CĐT**. Bản dở: số cặp tăng theo bàn.

## I. Tiến trình
| Mục | Hiện trạng | Nhãn |
|---|---|---|
| Lưu kết quả ván | `game_rounds` (words_done, moves, duration, xp, reason) | XM; PrismaGamesStore chưa có test với DB thật |
| Xem lại, kỷ lục, level cao nhất | Không | CTK |
| Đồng bộ thiết bị | XP ngày và từ đã gặp ở server | XM |
| Reset | Không; xoá tài khoản thì cascade | XM migration 0008 |
| Khôi phục ván khi thoát hoặc mất mạng | Không | CTK (GAP-01, GAP-15) |
| Cập nhật phiên bản | Đổi shape phản hồi sẽ làm tab web cũ lỗi | CĐT (GAP-23) |

## J. Máy trạng thái (hiện tại)
`loading → playing(idle ⇄ 1 thẻ mở → khoá 0,9s) → result`; `loading|nộp lỗi → error → loading (ván MỚI)`. Server: `started → completed`. Không có PAUSED, LOST, TIMEOUT, ABANDONED. Evidence: `rr` kiểu `Phase`, `memory-state.ts`.

## K. UX/UI
| Mục | Hiện trạng | Nhãn |
|---|---|---|
| Trước khi chơi | Không có màn luật | CTK |
| Trong ván | Số lượt lật, lưới 3 cột; không thanh tiến độ | XM |
| Kết quả | Hoàn thành, số từ, XP, thanh XP ngày, pháo giấy; không liệt kê từ vừa ôn | XM |
| Loading, rỗng (409), lỗi | Có | XM `lib/games/client.ts` |
| Xác nhận thoát/chơi lại | Không | CTK |
| Chuyển động, giảm chuyển động | Lật 3D, nảy, rung; tôn trọng cả OS và cài đặt trong app | XM `games.css`, `app/globals.css:514` |
| Âm thanh | Không | MT với FEAT-019 mục 3 (GAP-18) |
| Bàn phím, trình đọc | Thẻ là `button`, nhãn "Thẻ úp"; đúng/sai không được đọc riêng | CXM |
| Nhiều cỡ màn hình, mobile web | Chưa chạy trên điện thoại thật | CXM |

## L. Lỗi và trường hợp biên
| Trường hợp | Hiện trạng | Nhãn |
|---|---|---|
| Mất mạng/server lỗi khi nộp | Mất kết quả | XM (GAP-01) |
| Thoát đột ngột | Không XP; 6 từ vẫn tính "đã gặp" | XM `svc:53` (GAP-15) |
| Bấm liên tục | Reducer bỏ qua khi khoá, thẻ trùng | XM, có test `games-state.test.ts` |
| Nộp trùng | Idempotent theo `roundId`, khoá hàng user | XM `prisma-games-store.ts:56-60`; e2e chỉ chạy store bộ nhớ |
| Lệch giờ client/server, gian lận | Tin client | XM (GAP-11, GAP-12) |
| Thiếu từ | 409 "Chưa đủ từ" | XM, e2e |
| Dữ liệu từ sai/trùng | Schema + unique + CHECK | XM |
| Từ bị gỡ giữa ván | `wordsDone` tính theo số từ còn lại | CXM |

## M. Monetization
Không có. Không tài liệu nào yêu cầu. **Không áp dụng**.

## N. Vận hành
| Mục | Hiện trạng | Nhãn |
|---|---|---|
| Bật/tắt game | Không | MT với AC-V8 (GAP-10) |
| Cấu hình luật | Hằng số trong code | XM; bản dở thêm chọn kiểu bàn ở `/admin/games` |
| Cập nhật nội dung không deploy | Không | CTK (GAP-09) |
| Thống kê, analytics, feedback | Chỉ có dữ liệu thô `game_rounds` | CTK, CĐT (GAP-20) |

## Kiểm bản đang làm dở (chưa phát hành)
Đọc code ở `../ielts-practice-latthe`; không phải bằng chứng đã tới người học.

| AC (`lat-the-spec`) | Kết quả | Nhãn | Evidence |
|---|---|---|---|
| AC1, AC2, AC3 giờ, bàn, xem trước | Khớp | XM | `memory/rules.ts`, `engine.ts` `tick`, `engine.test.ts` |
| AC4, AC5 điểm, ghép sai | Khớp | XM | `engine.ts` `flip` |
| AC6 kết thúc, sao, danh sách từ | Khớp | XM | `memoryStars`, `memory-screens.tsx`, mobile `MemoryResult` |
| AC7 tạm dừng, giảm chuyển động | Khớp trên code | CXM | `visibilitychange`, `AppState`, `memory.css`, `useReduceMotion` |
| AC8 âm thanh, rung | Web có; app chỉ rung (iOS chỉ khi sai), không có chỗ tắt trên app | CXM | `use-memory-game.ts` |
| AC9 app cần đăng nhập | Khớp | XM | `apps/mobile/app/(tabs)/games.tsx` |
| AC10, AC12 bốn kiểu, vừa màn hình | Web xem trên Chrome headless với API giả; app chưa xem cả 4 kiểu trên điện thoại | CXM | `memoryCellSize`, `style.test.ts` |
| AC11 admin chọn kiểu, nhật ký | Khớp trên e2e store bộ nhớ; chưa chạy với Postgres | CXM | `admin.controller.ts`, `game-config.service.ts`, `games.e2e.test.ts` |

| Điểm cần lưu ý | Đo hoặc evidence | Mã |
|---|---|---|
| Chia ván ghi cả 34 từ là "đã gặp", kể cả bàn chưa tới | `games.service.ts` `start` → `markSeen(dealt)`. **Đã sửa trong bản dở** (2026-12-23, chưa commit): ghi khi nộp, chỉ bàn đã hiện; e2e `only words on boards the learner reached` | GAP-15 |
| Kho hiện tại đủ cho 34 từ, không đẩy A1 lên A2 | Mô phỏng 6 ván liền, 210 từ: 34/34 từ, 0 từ trên cấp, 0 lặp giữa hai ván liền nhau. Từ lặp lại sau khoảng 3 ván | GAP-14 (không phát sinh thêm) |
| Server tin `pairs`, `durationMs` client khai: gửi `pairs` 34 không cần chơi được 6 XP | `countDone`, `complete` | GAP-11, PD-06 |
| XP đã cài theo đề xuất trong khi spec ghi chờ chốt | `memory/xp.ts`, `rules.ts` `pairsPerXp` | PD-08 |
| Gửi kết quả lỗi vĩnh viễn (400, 404) thì "Thử lại" gửi lại mãi | `round-runner.tsx` `finish`, mobile `memory.tsx` `finish`. **Đã sửa trong bản dở** (chưa commit): `isPermanentSendError`, `shown.test.ts`; phần giao diện chưa có test | GAP-25 |
| Hợp đồng API thiếu `style` và `/admin/game-config/memory` | `lat-the-api-contract.yaml`, `lat-the-tasks.md`. **Đã bổ sung trong bản dở** (chưa commit): đường dẫn admin, `style`, LT05 | GAP-28 |
| Nghĩa dài nhất 21 ký tự trên bàn 4 cột | Mô phỏng; chưa xem trên màn nhỏ | CXM |
