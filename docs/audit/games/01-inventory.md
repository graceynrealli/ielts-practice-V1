# Report 1: Game Inventory

Ngày audit: 2026-12-23. Nền: `e6c0d37` (nội dung trùng `origin/main` `e193fd2`).

## Nhãn trạng thái dùng trong cả bộ báo cáo
| Nhãn | Nghĩa |
|---|---|
| **XM** | Đã có, đã xác minh bằng đọc code (và test tự động nếu có nêu) |
| **CXM** | Đã có nhưng chưa xác minh đầy đủ (chưa chạy thật, chưa đo) |
| **CTK** | Chưa được triển khai |
| **CĐT** | Chưa có đặc tả |
| **MT** | Mâu thuẫn giữa tài liệu và implementation |
| **PO** | Cần PO quyết định |

"XM" không bao gồm chạy trên trình duyệt, API production, DB thật hay điện thoại.

## Danh sách game
Cách dò: `git ls-files` theo từ khoá, route web và mobile, controller API, Prisma schema, `packages/shared/src/games`, `docs/planning`, mọi nhánh và worktree.

| # | Game | Khoá | shared | API | Web | Mobile | Đặc tả trên main | Mức hoàn thiện |
|---|---|---|---|---|---|---|---|---|
| G1 | Lật thẻ | `memory` | có | có | có | **không** | FEAT-019 | Chơi được trên web |
| G2 | Ghép chữ | `ghepchu` | có | có | có | **không** | FEAT-019 | Chơi được trên web |
| G3 | Tìm từ | `wordsearch` | có | có | có | **không** | FEAT-019 | Chơi được trên web |
| G4 | Bắn chữ | `banchu` | có (luật, schema) | **không** | **không** | **không** | FEAT-021 (spec, contract, tasks) | Mới có luật; người học chưa chơi được |

Tổng: **4 game**. Không tính là game: bài luyện tập trong bài học (kể cả chế độ tính giờ và giao diện "kiểu game" ở `apps/mobile/components/game/`), 14 bài HTML ở `content/legacy-html`. Đã đề xuất nhưng bị loại hoặc chưa đặc tả: "Thử thách 60 giây", "Đấu với Bot Mầm" (bị loại, FEAT-019 spec dòng Lịch sử), "Từ rơi" (ngoài phạm vi, FEAT-021 spec mục 3), ghép nhanh kiểu Match Madness (mới là phương án, `nghien-cuu-lat-the.md`).

## Module liên quan
| Tầng | Đường dẫn | Dùng cho |
|---|---|---|
| Luật chung | `packages/shared/src/games/core/` (rng, chia từ, trần XP) | G1-G4 |
| Luật riêng | `packages/shared/src/games/{memory,ghepchu,wordsearch,ban-chu}/` | từng game |
| Hợp đồng 3 game cũ | `games/classic-api.ts`, `games/classic-xp.ts` | G1-G3 |
| API | `apps/api/src/games/` (`POST /games/rounds`, `/:id/check`, `/:id/complete`) | G1-G3 |
| DB | `vocab_items` (migration 0007), `game_rounds`, `game_word_seen` (0008) | G1-G3, G4 dự kiến dùng lại |
| Web | `apps/web/app/games/`, `components/games/`, `lib/games/`, proxy `app/api/games/[...path]` | G1-G3 |
| Nội dung | `content/vocab/{a1,a2}.json`, `apps/api/src/cli/vocab.ts`, `apps/api/docker-start.sh` | G1-G4 |

## Việc đang làm dở (đã đọc, KHÔNG tính là đã phát hành, KHÔNG đụng vào)
| Nhánh / worktree | Nội dung | Trạng thái |
|---|---|---|
| `feature/feat-019-latthe-stages` (`../ielts-practice-latthe`) | Lật thẻ nhiều chặng, 4 kiểu bàn, tab Game mobile, `/admin/games`, migration `0009_game_config`, spec `lat-the-*` | chưa commit; test đạt (xem báo cáo Lật thẻ) |
| `feature/feat-019-timtu` (`../ielts-practice-timtu`) | Tìm từ 3 mức: spec, hợp đồng, shared, mobile, `expo-speech`; chưa có code API | chưa commit |
| `docs/feat-022-ghepchu-moi` | Spec Ghép chữ mới (web, app) | 1 commit, chưa merge; đã chốt trong chat 2026-12-23 |
| `feature/feat-022-shared-rules` (`../ielts-practice-ghepchu-rules`) | Luật G01: gợi ý, sao, quà (test nhánh: 739 đạt) | chưa commit |
| `feature/feat-022-vocab-a1` (`../ielts-practice-ghepchu`) | 184 từ A1 mới chờ duyệt nghĩa | chưa commit |
| `feature/feat-019-memory-feel` (`.claude/worktrees/…`) | Âm thanh, rung cho Lật thẻ | chưa commit, chồng với latthe |
| `feature/feat-019-ghepchu-longer-round` | Ghép chữ 10 từ, có "Bỏ qua" | đã commit, chưa merge; FEAT-022 đề xuất bỏ |
| `chore/feat-021-mobile-spike`, `chore/feat-021-testflight-config` | Bản thử Bắn chữ mobile, cấu hình TestFlight | chưa commit; không audit nội dung |

## Kiểm chứng đã chạy
Audit đầy đủ và audit lại Ghép chữ ngày 2026-12-23, nền `e6c0d37`. `pnpm --filter <gói> test`: shared 724 đạt; web 264 đạt; api 148 đạt, **42 bỏ qua** (cần PostgreSQL); mobile 234 đạt (32 bộ). Số đo GAP-12, GAP-14, GAP-16, GAP-24, GAP-26 bằng script tạm ngoài repo hoặc đã xoá.
