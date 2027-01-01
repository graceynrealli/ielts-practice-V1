# Ma trận truy vết yêu cầu

Phiên bản 1.1, 02/01/2027. Đối chiếu với `main` tại PR #224. Nối mục tiêu (`BO`, [brd.md](brd.md)) -> yêu cầu (`REQ`, `FR`, [srs.md](srs.md)) -> `FEAT` -> mã nguồn -> kiểm thử. Mã TC ở [test-plan.md](test-plan.md). Đường dẫn tính từ gốc repo. "Có test" nghĩa là có file test liên quan, không có nghĩa là phủ mọi trường hợp; tài liệu này không đo độ phủ và không chạy bộ test.

## 1. Chức năng

| Nhóm FR | BO / REQ | FEAT | Mã nguồn chính | File test | Trạng thái |
|---|---|---|---|---|---|
| FR-01..04 lộ trình, tiến độ trình độ, "Học tiếp" | BO-03 / REQ-06 | 007, 008, 033 | `apps/api/src/lessons/lessons.service.ts`, `apps/web/components/roadmap-view.tsx`, `packages/shared/src/continue.ts`, `packages/shared/src/progress.ts` | `apps/api/src/lessons/lessons.service.test.ts`, `apps/web/components/roadmap-view.test.tsx`, `apps/web/components/continue-button.test.tsx`, `packages/shared/src/continue.test.ts`, `packages/shared/src/progress.test.ts`, `apps/mobile/tests/tabs.test.tsx`; TC-10, 11, 14 | Có |
| FR-05 tab IELTS có bài | BO-03 | 011 | chưa có | chưa có | Chưa |
| FR-06, 07 Trang chủ, menu, header mobile web | BO-05 / REQ-06 | 025, 026, 036 | `apps/web/components/home/home-view.tsx`, `apps/web/components/main-nav.tsx`, `apps/web/components/site-header.tsx`, `apps/mobile/components/home/home-screen.tsx` | `apps/web/components/home/home.test.tsx`, `apps/web/components/main-nav.test.tsx`, `apps/web/components/site-header.test.tsx`, `apps/mobile/tests/home.test.tsx` | Có |
| FR-08 khoá, nhóm, vị trí bài | BO-06 / REQ-12 | 038 | `apps/api/src/programs`, `apps/web/app/admin/courses` | `apps/api/src/programs/programs.e2e.test.ts`, `apps/web/components/admin/programs.test.tsx`; TC-130..133 | Code đã merge, chưa nghiệm thu |
| FR-20..24 trang bài, lý thuyết | BO-01 / REQ-01 | 006, 008 | `apps/web/app/lessons`, `apps/web/components/lesson-sections.tsx`, `apps/mobile/components/lesson-sections.tsx`, `content/lessons` | `packages/shared/src/lesson.test.ts`, `apps/api/src/app.e2e.test.ts`, `apps/mobile/tests/lesson.test.tsx`; TC-12, 13 | Có; FR-23 một phần (`Q-S03`) |
| FR-30..38 bài tập, chấm | BO-02 / REQ-01 | 004 | `packages/shared/src/grading.ts`, `packages/shared/src/practice.ts`, `packages/shared/src/practice-flow.ts`, `apps/web/components/practice` | `packages/shared/src/grading.test.ts`, `packages/shared/src/practice.test.ts`, `packages/shared/src/practice-flow.test.ts`, `apps/web/components/practice/use-countdown.test.ts`, `apps/mobile/tests/practice-shell.test.tsx`; TC-20..25 | Có |
| FR-38a ôn lỗi sai | BO-01, 04 / REQ-13 | 010 | chưa có | chưa có | Chưa |
| FR-39, 39a chọn mức, kết thúc mức | BO-02, 04 | 014, 015 | `packages/shared/src/difficulty.ts`, `apps/web/lib/practice-level.ts`, `apps/web/components/practice` | `packages/shared/src/difficulty.test.ts`, `apps/web/lib/practice-level.test.ts`, `apps/web/components/difficulty-ui.test.ts`, `apps/mobile/tests/level-picker.test.tsx` | Có |
| FR-40..46 XP | BO-04 / REQ-02 | 014 | `packages/shared/src/xp.ts`, `apps/api/src/xp`, `apps/api/src/me`, `apps/web/app/admin/xp` | `packages/shared/src/xp.test.ts`, `apps/api/src/me/xp.e2e.test.ts`, `apps/api/src/me/verify-pass.test.ts`, `apps/api/src/xp/xp-config.e2e.test.ts`, `apps/web/components/admin/xp-config.test.tsx`; TC-26..35 | Có |
| FR-47, 48 chuỗi ngày, "Của tôi" | BO-04 | 007, 033 | `packages/shared/src/progress.ts`, `apps/web/app/me`, `apps/web/components/me`, `apps/mobile/components/me` | `packages/shared/src/progress.test.ts`, `apps/web/components/me/menu.test.tsx`, `apps/web/lib/me-summary.test.ts`, `apps/mobile/tests/me-screen.test.tsx`; TC-40, 42 | Có |
| FR-49 XP lặp lại, mục tiêu ngày, đóng băng chuỗi, XP tuần | BO-04 | 015 | chưa có | chưa có | Chưa |
| FR-50..54, 57, 63 cổng, phiên, đăng nhập | BO-08 / REQ-03, 05 | 005, 015, 016 | `apps/api/src/auth`, `apps/web/middleware.ts`, `apps/web/lib/gate.ts`, `apps/web/lib/bff.ts` | `apps/web/lib/gate.test.ts`, `apps/web/lib/bff.test.ts`, `apps/api/src/app.e2e.test.ts`, `apps/api/src/auth/password-login.e2e.test.ts`, `apps/api/src/config.test.ts`; TC-01..09 | Có; FR-52 chưa (`Q-01`) |
| FR-55, 56 gộp khách, idempotent | BO-08 / REQ-03 | 004, 005 | `packages/shared/src/merge.ts`, `apps/web/lib/merge-guest.ts`, `apps/web/lib/sync-queue.ts`, `apps/mobile/lib/sync-queue.ts` | `packages/shared/src/merge.test.ts`, `apps/web/lib/merge-guest.test.ts`, `apps/web/lib/sync-queue.test.ts`, `apps/mobile/tests/guest-sync.test.ts`; TC-30, 31, 41 | Có |
| FR-58, 59 mobile | BO-05 | 009, 015 | `apps/mobile/lib/auth.ts`, `apps/mobile/lib/account-sync.ts` | `apps/mobile/tests/account.test.tsx`, `apps/mobile/tests/auth-logout.test.ts` | FR-58 một phần (chưa thử thiết bị); FR-59 chưa |
| FR-60..62, 64..67 RBAC, người dùng, nhật ký, phân trang | BO-06 / REQ-05 | 013, 017, 038 | `apps/api/src/cms`, `packages/shared/src/admin.ts`, `apps/web/components/admin` | `apps/api/src/cms/admin.e2e.test.ts`, `apps/web/components/admin/people.test.tsx`, `apps/web/components/admin/roles.test.tsx`, `apps/web/components/admin/audit-log.test.tsx`, `apps/web/components/admin/list-controls.test.tsx`; TC-50, 55, 58 | Có; nhật ký chưa ghi chi tiết thay đổi |
| FR-70..72, 74..77 CMS bài, seed | BO-06 / REQ-04 | 013, 014 | `apps/api/src/cms`, `apps/api/src/lessons`, `packages/shared/src/content-rules.ts` | `apps/api/src/cms/admin.e2e.test.ts`, `packages/shared/src/content-rules.test.ts`, `apps/api/src/lessons/content-tools.test.ts`, `apps/api/src/lessons/content-update.test.ts`, `apps/web/components/admin/lesson-editor.test.tsx`; TC-51, 53, 54, 56, 57 | Có |
| FR-73 duyệt an toàn | BO-06 / REQ-04, 05 | 023 | `apps/api/src/cms/cms.service.ts` | `apps/api/src/cms/admin.e2e.test.ts`; TC-52, 140, 141 | Một phần: `rowVersion` và bắt buộc gửi duyệt đã có; **chặn tự duyệt chưa có** (T3) |
| FR-78 âm thanh, lời cổ vũ ở admin | BO-06 | 015 | chưa có | chưa có | Chưa |
| FR-79 nhập/xuất bài JSON | BO-06 / REQ-11 | 028, 038 | `packages/shared/src/lesson-transfer.ts`, `apps/api/src/cms`, `apps/web/components/admin/import-screen.tsx` | `packages/shared/src/lesson-transfer.test.ts`, `apps/api/src/cms/admin.e2e.test.ts`, `apps/web/lib/lesson-import.test.ts`, `apps/web/components/admin/import-screen.test.tsx`; TC-120..123 | Có |
| FR-80..82 âm thanh, cài đặt | BO-04, 05 | 015 | `packages/shared/src/sound.ts`, `apps/web/lib/sound.ts`, `apps/web/components/settings-view.tsx`, `apps/web/components/motion-applier.tsx` | `packages/shared/src/sound.test.ts`, `apps/web/lib/settings.test.ts`, `apps/mobile/tests/use-reduce-motion.test.tsx`; TC-60, 61, 64 | Có (web) |
| FR-83 xoá tài khoản | BO-08 | chưa có FEAT | chưa có | chưa có | Chưa |
| FR-90..92 bộ thẻ CEFR, tiến độ | BO-03 / REQ-07 | 031, 035 | `apps/api/src/course`, `apps/web/components/course`, `apps/mobile/app/course`, `packages/shared/src/course` | `apps/api/src/course/course.e2e.test.ts`, `apps/api/src/course/course-content.test.ts`, `packages/shared/src/course/course.test.ts`, `packages/shared/src/course/session.test.ts`, `apps/web/components/course/course-home.test.tsx`, `apps/web/components/course/quiz-screen.test.tsx`, `apps/mobile/tests/course-progress.test.ts`; TC-90..94 | Có |
| FR-93, 94 soạn/nhập bộ thẻ, sinh từ nguồn mở | BO-06 / REQ-11 | 031, 034, 037, 038 | `apps/web/components/admin/course-editor.tsx`, `apps/web/components/admin/course-import.tsx`, `scripts/course-cards`, `content/courses` | `apps/web/components/admin/course-editor.test.tsx`, `apps/web/components/admin/course-import.test.tsx`, `apps/web/lib/course-import.test.ts`, `scripts/course-cards/lib.test.mjs`; TC-95..97 | Có; nội dung sinh mới chỉ có A1 |
| FR-95 giao diện thẻ mới trên mobile | BO-05 | chưa có FEAT | chưa có | chưa có | Chưa |
| FR-100..106 game một người | BO-04 / REQ-08 | 019, 021, 022, 032 | `apps/api/src/games`, `packages/shared/src/games`, `apps/web/components/games`, `apps/mobile/components/games` | `apps/api/src/games/games.e2e.test.ts`, `apps/api/src/games/game-xp.e2e.test.ts`, `apps/api/src/games/ghepchu/ghepchu.e2e.test.ts`, `apps/api/src/games/ban-chu/ban-chu.e2e.test.ts`, `packages/shared/src/games/memory/engine.test.ts`, `packages/shared/src/games/wordsearch/grid.test.ts`, `packages/shared/src/games/ban-chu/engine.test.ts`, `apps/mobile/tests/ghepchu.test.tsx`, `apps/mobile/tests/word-search.test.tsx`, `apps/mobile/tests/memory-game.test.tsx`, `apps/mobile/tests/ban-chu.test.tsx`; TC-70..79 | Có |
| FR-107 game có cả web và mobile | BO-05 / REQ-08 | 019, 021, 022 | `apps/web/app/games`, `apps/mobile/app/games` | Test riêng từng nền tảng; không có test ép buộc tính ngang bằng | Có code; chưa thử thiết bị thật |
| FR-110..115 đấu online | BO-04 / REQ-09 | 024, 029, 030 | `apps/api/src/games/duel`, `packages/shared/src/games/duel`, `apps/web/components/games/duel`, `apps/mobile/components/games` | `apps/api/src/games/duel/duel.e2e.test.ts`, `apps/api/src/games/duel/match.e2e.test.ts`, `apps/api/src/games/duel/framework.e2e.test.ts`, `apps/api/src/games/duel/memory.e2e.test.ts`, `apps/api/src/games/duel/wordsearch.e2e.test.ts`, `apps/api/src/games/duel/duel-rewards.integration.test.ts`, `apps/api/src/games/duel/prisma-duel-store.integration.test.ts`, `apps/mobile/tests/duel-screen.test.tsx`; TC-80..88 | Có; kiểm chéo FEAT-029/030 chưa thấy ghi kết quả |
| FR-120..122 phát âm, IPA | BO-01 / REQ-10 | 018 | `apps/web/app/phat-am`, `apps/web/components/ipa`, `apps/mobile/app/phat-am.tsx`, `packages/shared/src/ipa` | `packages/shared/src/ipa/audio.test.ts`, `packages/shared/src/ipa/articulation.test.ts`, `packages/shared/src/ipa/mouth.test.ts`, `apps/mobile/tests/ipa.test.tsx`; TC-100..103 | Trang IPA có; bài phát âm chưa có nội dung |
| FR-130 quản trị từ vựng | BO-06 | 027, 038 | `apps/api/src/vocab`, `apps/web/app/admin/vocab`, `apps/web/app/admin/config/topics` | `apps/api/src/vocab/vocab.e2e.test.ts`, `apps/api/src/vocab/vocab-write.e2e.test.ts`, `packages/shared/src/vocab-admin.test.ts`, `apps/web/components/admin/vocab-list.test.tsx`, `apps/web/components/admin/vocab-import.test.tsx`; TC-110..115 | Có |
| FR-131 khoá, thang cấp độ | BO-06 / REQ-12 | 038 | `apps/api/src/programs`, `packages/shared/src/program.ts`, `apps/web/app/admin/config/levels` | `apps/api/src/programs/programs.e2e.test.ts`, `apps/api/src/programs/programs-migration.integration.test.ts`, `apps/api/src/programs/prisma-program-store.integration.test.ts`, `apps/api/src/lessons/lesson-placements.test.ts`; TC-130..133 | Code đã merge, chưa nghiệm thu |
| FR-132 cấu hình XP game, Lật thẻ | BO-06 / REQ-02 | 019, 032 | `apps/api/src/xp/game-xp-config.service.ts`, `apps/api/src/games/game-config.service.ts`, `apps/web/components/admin/game-xp-config.tsx` | `apps/api/src/games/game-xp.e2e.test.ts`, `apps/web/components/admin/game-xp-config.test.tsx`, `apps/web/components/admin/game-config.test.tsx`; TC-78 | Có |

`BO-07` (chi phí) không gắn FR; theo dõi ở [risk-register.md](risk-register.md) (R15, R24).

## 2. FR chưa có test tự động

| FR | Lý do |
|---|---|
| FR-05, 38a, 49, 52, 59, 78, 83, 95 | Chưa cài đặt |
| FR-22 | Quy ước nội dung; chỉ người duyệt kiểm |
| FR-23 | Chưa chốt phạm vi; test cổng đăng nhập chỉ phủ việc chuyển hướng |
| FR-73 (chỉ phần "không tự duyệt bài mình") | Chưa cài đặt |
| FR-107 (tính ngang bằng web/mobile) | Không có test kiểm chéo nền tảng |

FR chỉ được test một phần (theo tên file, **[Giả định]** chưa đọc hết từng ca): FR-33, 34 (hiển thị phản hồi trên web không có test thành phần riêng); FR-121, 122 (phiên âm trên thẻ và phát tiếng theo Cài đặt trên web không có test cho `apps/web/components/ipa`).

Giới hạn chung: các test Postgres (`*.integration.test.ts` và một khối trong `apps/api/src/me/xp.e2e.test.ts`) bị bỏ qua khi không có `DATABASE_URL`, nên **không chạy trong CI**.

## 3. Phi chức năng (mã NFR theo SRS, xem `Q-S08`)

| NFR | Nội dung | Cài đặt / bằng chứng | Kiểm thử |
|---|---|---|---|
| NFR-01 | Tải trang <= 2 s | chưa đo | chưa |
| NFR-02 | Khởi động nguội API | `apps/api/fly.toml` (một máy luôn bật), `.github/workflows/keepalive.yml`, `/health` | `apps/api/src/health.controller.test.ts` |
| NFR-03..07 | Bảo mật | `apps/api/src/auth`, `apps/api/src/app.module.ts`, `apps/api/src/body-parser.ts` | `apps/api/src/auth/password-hash.test.ts`, `apps/api/src/auth/password-login.e2e.test.ts`, `apps/web/lib/bff.test.ts`; TC-35 |
| NFR-08 | Riêng tư | `apps/web/app/privacy/page.tsx` (còn chỗ trống email) | kiểm tay |
| NFR-09 | Hàng đợi gửi lại | `apps/web/lib/local-store.ts`, `packages/shared/src/me-data.ts` | `apps/web/lib/local-store.test.ts`, `packages/shared/src/me-data.test.ts` |
| NFR-10 | Ràng buộc DB | `apps/api/prisma/migrations` | `apps/api/src/store/prisma-store.integration.test.ts` (cần Postgres) |
| NFR-11 | Dễ tiếp cận | `apps/web/app/globals.css` | `apps/web/app/tokens.test.ts`, kiểm tay; chưa audit |
| NFR-12 | Chất lượng mã | `.github/workflows/ci.yml`, `eslint.config.mjs` | CI |
| NFR-13 | Nội dung đúng | `content/lessons`, `content/courses` | `packages/shared/src/lesson.test.ts`, `packages/shared/src/content-difficulty.test.ts`, `apps/api/src/course/course-content.test.ts` |
| NFR-14 | Triển khai kiểm soát | `.github/workflows/deploy-web.yml`, `.github/workflows/deploy-api.yml` | quy trình, `docs/deploy.md` |
| NFR-15..17 | Mở rộng, tương thích lùi, dung lượng | `packages/shared/src/games/duel`, giới hạn `answers` | `packages/shared/src/games/duel/legacy.test.ts`, `apps/web/lib/lesson-compat.test.ts`; tải chưa kiểm |

## 4. Quyết định
| ADR | Ảnh hưởng tới |
|---|---|
| 0001 | NFR-12, 14; kiến trúc tổng |
| 0002 | FR-58, 59 |
| 0003 | FR-70..79, FR-24 |
| 0004 | FR-105, FR-130 |
| 0006 | FR-110..115 |
| 0007 | FR-08, 90..92, 131 |

## 5. Kế hoạch tính năng
Thư mục `docs/planning/features/` có FEAT-004 đến 019 và 021 đến 038 (không có thư mục FEAT-001..003, 020). Trạng thái thật ở mục 2 của [project-plan.md](project-plan.md). `docs/planning/board.md` đã lỗi thời.
