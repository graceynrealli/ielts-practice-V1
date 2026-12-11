# Bảng điều phối thực thi (tech-lead cập nhật)

Sinh từ các `tasks.md` ngày 2026-12-11. **Nguồn sự thật là `tasks.md` của từng feature**; bảng này chỉ để theo dõi. Khi `tasks.md` đổi, cập nhật bảng.

Cột Wave = số tầng phụ thuộc (việc ở wave N cần ít nhất một việc ở wave N-1). Việc cùng wave chạy song song được. Trạng thái: ⬜ chưa làm, 🟦 đang làm, 🟨 chờ review, ✅ đã merge, ⛔ bị chặn.
Việc ghi `#7` cần PR #7 (màn Lộ trình web, mock auth) đã merge vì sửa file của PR đó. Hàng `reviewer` đi kèm PR của việc khác, không có nhánh riêng.


## MVP

| Mã | Wave | Feature | Agent | Nơi làm | Nhánh | Phụ thuộc | #7 | Trạng thái |
|---|---|---|---|---|---|---|---|---|
| T004-1 | 1 | FEAT-004 | backend | packages/shared (backend) | feature/feat-004-t1-grading-logic | — |  | ⬜ |
| T005-2 | 1 | FEAT-005 | backend | packages/shared (backend) | feature/feat-005-t2-merge-progress | — |  | ⬜ |
| T005-6 | 1 | FEAT-005 | grace | cấu hình (grace) | kèm PR khác | — |  | ⬜ |
| T006-2 | 3 | FEAT-006 | content | content (content) | feature/feat-006-t2-batch-1-bai-04-06-09 | T006-1 |  | ⬜ |
| T006-8 | 1 | FEAT-006 | reviewer | reviewer | kèm PR khác | — |  | ⬜ |
| T008-1 | 1 | FEAT-008 | backend | packages/shared (backend) | feature/feat-008-t1-lesson-tracks | — |  | ⬜ |
| T009-1 | 1 | FEAT-009 | frontend | mobile (frontend) | feature/feat-009-t1-expo-scaffold | — |  | ⬜ |
| T009-10 | 1 | FEAT-009 | frontend | web (frontend) | feature/feat-009-t10-web-speak-button | — | #7 | ⬜ |
| T009-13 | 1 | FEAT-009 | grace | cấu hình (grace) | kèm PR khác | — |  | ⬜ |
| T004-2 | 2 | FEAT-004 | backend | apps/api + shared (backend) | feature/feat-004-t2-progress-rules | T008-1 |  | ⬜ |
| T004-3 | 2 | FEAT-004 | frontend | apps/web (frontend) | feature/feat-004-t3-web-practice-shell | T004-1 | #7 | ⬜ |
| T006-1 | 2 | FEAT-006 | backend | packages/shared (backend) | feature/feat-006-t1-tap-exercise | T008-1, T004-1 |  | ⬜ |
| T008-2 | 2 | FEAT-008 | backend | apps/api (backend) | feature/feat-008-t2-roadmap-by-track | T008-1 |  | ⬜ |
| T008-3 | 2 | FEAT-008 | backend | packages/shared (backend) | feature/feat-008-t3-content-integrity-test | T008-1 |  | ⬜ |
| T004-4 | 3 | FEAT-004 | frontend | apps/web (frontend) | feature/feat-004-t4-web-practice-rest | T004-3 |  | ⬜ |
| T004-5 | 3 | FEAT-004 | frontend | apps/web (frontend) | feature/feat-004-t5-web-save-results | T004-2, T004-3 |  | ⬜ |
| T006-3 | 3 | FEAT-006 | frontend | apps/web (frontend) | feature/feat-006-t3-web-tap-component | T006-1, T004-3 |  | ⬜ |
| T006-4 | 3 | FEAT-006 | content | content | feature/feat-006-t4-batch-2-bai-10-11-15 | T006-1 |  | ⬜ |
| T006-5 | 3 | FEAT-006 | content | content | feature/feat-006-t5-batch-3-bai-12-13 | T006-1 |  | ⬜ |
| T006-6 | 3 | FEAT-006 | content | content | feature/feat-006-t6-batch-4-bai-14-16-17 | T006-1 |  | ⬜ |
| T006-7 | 3 | FEAT-006 | content | content | feature/feat-006-t7-batch-5-bai-18-19 | T006-1 |  | ⬜ |
| T008-4 | 3 | FEAT-008 | frontend | apps/web (frontend) | feature/feat-008-t4-web-six-levels | T008-2 | #7 | ⬜ |
| T009-2 | 3 | FEAT-009 | backend | packages/shared (backend) | feature/feat-009-t2-shared-api-types-client | T004-2, T008-1 |  | ⬜ |
| T004-6 | 4 | FEAT-004 | frontend | apps/web (frontend) | feature/feat-004-t6-web-lesson-entry | T004-4, T004-5 |  | ⬜ |
| T005-1 | 4 | FEAT-005 | backend | apps/api + shared (backend) | feature/feat-005-t1-api-me-logout | T004-2, T009-2 |  | ⬜ |
| T006-9 | 4 | FEAT-006 | backend | apps/api test (backend) | feature/feat-006-t9-roadmap-14-lessons | T006-2, T006-4, T006-5, T006-6, T006-7 |  | ⬜ |
| T007-1 | 4 | FEAT-007 | backend | packages/shared (backend) | feature/feat-007-t1-progress-logic | T009-2 |  | ⬜ |
| T009-3 | 4 | FEAT-009 | frontend | mobile (frontend) | feature/feat-009-t3-mobile-roadmap-lesson | T009-1, T009-2, T008-2 |  | ⬜ |
| T004-7 | 5 | FEAT-004 | frontend | apps/web (frontend) | feature/feat-004-t7-web-e2e-smoke | T004-6 |  | ⬜ |
| T005-3 | 5 | FEAT-005 | frontend | apps/web (frontend) | feature/feat-005-t3-web-session-bff | T005-1, T004-5 |  | ⬜ |
| T007-2 | 5 | FEAT-007 | backend | apps/api (backend) | feature/feat-007-t2-api-attempts-stats | T007-1, T004-2 |  | ⬜ |
| T007-4 | 5 | FEAT-007 | frontend | apps/web (frontend) | feature/feat-007-t4-web-roadmap-progress | T007-1, T008-4 |  | ⬜ |
| T009-4 | 5 | FEAT-009 | frontend | mobile (frontend) | feature/feat-009-t4-mobile-google-login | T009-1, T009-2, T005-1, T005-2, T005-6 |  | ⬜ |
| T009-5 | 5 | FEAT-009 | frontend | mobile (frontend) | feature/feat-009-t5-mobile-practice-shell | T004-1, T009-3 |  | ⬜ |
| T005-4 | 6 | FEAT-005 | frontend | apps/web (frontend) | feature/feat-005-t4-web-google-button | T005-3 |  | ⬜ |
| T007-3 | 6 | FEAT-007 | frontend | apps/web (frontend) | feature/feat-007-t3-web-me-page | T007-1, T007-2, T005-3, T004-5 |  | ⬜ |
| T009-11 | 6 | FEAT-009 | frontend | mobile + tài liệu (frontend) | feature/feat-009-t11-mobile-docs-eas | T009-4 |  | ⬜ |
| T009-6 | 6 | FEAT-009 | frontend | mobile (frontend) | feature/feat-009-t6-mobile-practice-rest | T009-5, T004-2, T009-4 |  | ⬜ |
| T009-7 | 6 | FEAT-009 | frontend | mobile (frontend) | feature/feat-009-t7-mobile-tap-component | T006-1, T009-5 |  | ⬜ |
| T005-5 | 7 | FEAT-005 | frontend | apps/web (frontend) | feature/feat-005-t5-web-merge-guest | T005-2, T005-4, T004-5 |  | ⬜ |
| T006-10 | 7 | FEAT-006 | reviewer | kiểm tay (reviewer) | kèm PR khác | T006-3, T009-7 |  | ⬜ |
| T007-5 | 7 | FEAT-007 | frontend | apps/web (frontend) | feature/feat-007-t5-web-streak | T007-3 |  | ⬜ |
| T009-8 | 7 | FEAT-009 | frontend | mobile (frontend) | feature/feat-009-t8-mobile-me-screen | T007-1, T007-2, T009-4, T009-6 |  | ⬜ |
| T009-9 | 7 | FEAT-009 | frontend | mobile (frontend) | feature/feat-009-t9-mobile-speech-offline | T009-6 |  | ⬜ |
| T005-7 | 8 | FEAT-005 | frontend | web e2e (frontend) | feature/feat-005-t7-web-auth-e2e | T005-5 |  | ⬜ |
| T009-12 | 8 | FEAT-009 | reviewer | kiểm tay (reviewer) | kèm PR khác | T009-8 |  | ⬜ |

## Giai đoạn 2

| Mã | Wave | Feature | Agent | Nơi làm | Nhánh | Phụ thuộc | #7 | Trạng thái |
|---|---|---|---|---|---|---|---|---|
| T011-2 | 1 | FEAT-011 | content | content (content) | docs/feat-011-t2-ielts-outline | — |  | ⬜ |
| T011-7 | 1 | FEAT-011 | reviewer | reviewer | kèm PR khác | — |  | ⬜ |
| T010-1 | 2 | FEAT-010 | backend | packages/shared (backend) | feature/feat-010-t1-leitner-logic | T004-1 |  | ⬜ |
| T010-2 | 3 | FEAT-010 | backend | apps/api (backend) | feature/feat-010-t2-api-review | T010-1, T004-2 |  | ⬜ |
| T011-1 | 3 | FEAT-011 | backend | packages/shared + api (backend) | feature/feat-011-t1-lesson-skill | T008-2 |  | ⬜ |
| T011-3 | 4 | FEAT-011 | content | content | feature/feat-011-t3-batch-1-speaking-1-3 | T011-1, T011-2 |  | ⬜ |
| T011-8 | 4 | FEAT-011 | frontend | apps/web (frontend) | feature/feat-011-t8-web-ielts-groups | T011-1, T008-4 |  | ⬜ |
| T011-4 | 5 | FEAT-011 | content | content | feature/feat-011-t4-batch-2-speaking-4-6 | T011-3 |  | ⬜ |
| T011-9 | 5 | FEAT-011 | frontend | mobile (frontend) | feature/feat-011-t9-mobile-ielts-groups | T011-1, T009-3 |  | ⬜ |
| T011-5 | 6 | FEAT-011 | content | content | feature/feat-011-t5-batch-3-speaking-7-8 | T011-4 |  | ⬜ |
| T010-3 | 7 | FEAT-010 | frontend | apps/web (frontend) | feature/feat-010-t3-web-review | T010-2, T004-4, T007-3 |  | ⬜ |
| T011-6 | 7 | FEAT-011 | content | content | feature/feat-011-t6-batch-4-writing-9-10 | T011-5 |  | ⬜ |
| T010-4 | 8 | FEAT-010 | frontend | mobile (frontend) | feature/feat-010-t4-mobile-review | T010-2, T009-6, T009-8 |  | ⬜ |

## Giai đoạn 3

| Mã | Wave | Feature | Agent | Nơi làm | Nhánh | Phụ thuộc | #7 | Trạng thái |
|---|---|---|---|---|---|---|---|---|
| T012-1 | 2 | FEAT-012 | backend | packages/shared (backend) | feature/feat-012-t1-placement-logic | T004-1 |  | ⬜ |
| T012-2 | 3 | FEAT-012 | content | content (content) | feature/feat-012-t2-placement-bank | T012-1 |  | ⬜ |
| T012-3 | 5 | FEAT-012 | backend | apps/api (backend) | feature/feat-012-t3-api-placement | T005-1 |  | ⬜ |
| T012-4 | 7 | FEAT-012 | frontend | apps/web (frontend) | feature/feat-012-t4-web-placement | T012-1, T012-2, T012-3, T007-3 |  | ⬜ |
| T012-5 | 8 | FEAT-012 | frontend | mobile (frontend) | feature/feat-012-t5-mobile-placement | T012-4, T009-8 |  | ⬜ |
