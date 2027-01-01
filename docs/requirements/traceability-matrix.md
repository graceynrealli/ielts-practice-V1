# Ma trận truy vết yêu cầu

Phiên bản 1.0, 2026-12-21. Nối: mục tiêu nghiệp vụ (BR) -> yêu cầu (FR/NFR) -> tính năng (FEAT) -> nơi cài đặt -> kiểm thử. Đường dẫn là thư mục hoặc file chính; xem trực tiếp trong repo.

## 1. Chức năng
| BR | FR | FEAT | Cài đặt chính | Kiểm thử |
|---|---|---|---|---|
| BO-03 | FR-01..04 | 008, 007 | `apps/api/src/lessons`, `apps/web/components/roadmap-view.tsx`, `packages/shared/src/progress.ts` | `progress.test.ts`, `lessons.service.test.ts`, TC-10, 11, 14 |
| BO-01 | FR-20..24 | 006, 008 | `apps/web/app/lessons`, `components/lesson-*`, `content/lessons` | `lesson.test.ts`, TC-12, 13 |
| BO-02 | FR-30..38 | 004 | `packages/shared/src/grading.ts`, `practice.ts`, `practice-flow.ts`, `components/practice` | `grading.test.ts`, `practice.test.ts`, `practice-flow.test.ts`, TC-20..25 |
| BO-02, BO-04 | FR-39, 39a | 014, 015 | `shared/difficulty.ts`, `web/lib/practice-level.ts`, `components/practice` | `difficulty.test.ts`, `difficulty-ui.test.ts`, `practice-level.test.ts` |
| BO-04 | FR-40..46 | 014 | `shared/xp.ts`, `apps/api/src/xp`, `apps/api/src/me`, `store/*` | `xp.test.ts`, `xp.e2e.test.ts`, `xp-config.e2e.test.ts`, `verify-pass.test.ts`, TC-26..35 |
| BO-04 | FR-47, 48 | 007 | `shared/progress.ts`, `apps/web/app/me`, `apps/api/src/me` | `progress.test.ts`, TC-40, 42 |
| BO-04 | FR-49 | 015 | chưa cài đặt | chưa |
| REQ-03, BO-08 | FR-50..57 | 005, 015, 016 | `apps/api/src/auth`, `apps/web/lib/bff*.ts`, `middleware.ts`, `lib/gate.ts` | `gate.test.ts`, `bff.test.ts`, `password-login.e2e.test.ts`, `config.test.ts`, TC-01..07, 09 |
| REQ-03 | FR-55, 56 | 005, 004 | `shared/merge.ts`, `web/lib/merge-guest.ts`, `account-sync.ts` | `merge.test.ts`, `merge-guest.test.ts`, TC-30, 31, 41 |
| BO-05 | FR-58, 59 | 009 | `apps/mobile` | Jest (32 file), kiểm tay thiết bị chưa làm |
| REQ-05 | FR-60..66 | 013, 014, 016 | `apps/api/src/cms`, `shared/admin.ts`, `apps/web/app/admin` | `admin.e2e.test.ts`, TC-50, 55, 58 |
| REQ-04, BO-06 | FR-70..77 | 013, 014 | `apps/api/src/cms`, `lessons/content-*.ts`, `shared/content-rules.ts`, `lesson-draft.ts` | `admin.e2e.test.ts`, `content-rules.test.ts`, `content-tools.test.ts`, `content-update.test.ts`, TC-51..57 |
| BO-04 | FR-80..82 | 015 | `shared/sound.ts`, `web/lib/sound.ts`, `components/settings-view.tsx`, `motion-applier.tsx` | `sound.test.ts`, `settings.test.ts`, TC-60, 61, 64 |
| BO-03 | FR-05 | 011 | chưa cài đặt | chưa |
| BO-06 | FR-67, 78 | 017, 015 | chưa cài đặt | chưa |

## 2. Phi chức năng
| NFR | Nội dung | Cài đặt / bằng chứng | Kiểm thử |
|---|---|---|---|
| NFR-01 | Tải trang <= 2 s | chưa đo | chưa |
| NFR-02 | Khởi động nguội API | `.github/workflows/keepalive.yml`, `/health` | `health.controller.test.ts` |
| NFR-03..07 | Bảo mật | `auth/*`, `main.ts`, `me.controller.ts` | `password-hash.test.ts`, `password-login.e2e.test.ts`, `bff.test.ts`, TC-35 |
| NFR-08 | Riêng tư | `apps/web/app/privacy/page.tsx` | TC kiểm tay |
| NFR-09 | Tin cậy, hàng đợi | `web/lib/local-store.ts`, `shared/me-data.ts` | `local-store.test.ts`, `me-data.test.ts` |
| NFR-10 | Ràng buộc DB | migration 0005 | `prisma-store.integration.test.ts` (cần Postgres) |
| NFR-11 | Dễ tiếp cận | `globals.css`, tokens | `tokens.test.ts`, kiểm tay |
| NFR-12 | Chất lượng mã | `.github/workflows/ci.yml`, `eslint.config.mjs` | CI |
| NFR-13 | Nội dung đúng | `content/lessons`, `shared/content-rules.ts` | `lesson.test.ts`, `content-difficulty.test.ts` |
| NFR-14 | Triển khai kiểm soát | `.github/workflows/deploy-*.yml`, hook | quy trình, `docs/deploy.md` |

## 3. Quyết định
| ADR | Ảnh hưởng tới |
|---|---|
| 0001 | NFR-12, 14; kiến trúc tổng |
| 0002 | FR-58, 59 |
| 0003 | FR-70..78, FR-24 |

## 4. Kế hoạch tính năng đã có
`docs/planning/features/FEAT-004` (luyện tập), `005` (Google), `006` (chuyển bài cũ), `007` (tiến độ), `008` (lộ trình), `009` (mobile), `010` (ôn lỗi sai), `011` (nội dung IELTS), `012` (kiểm tra đầu vào), `013` (CMS), `014` (mức và XP), `015` (Duolingo), `016` (đăng nhập quản trị), `017` (phân trang admin). Bảng trạng thái cũ `docs/planning/board.md` **đã lỗi thời**; dùng mục 5 của [project-plan.md](project-plan.md).
