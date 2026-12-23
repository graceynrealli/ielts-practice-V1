# Report 6: Roadmap remediation

**REMEDIATION NOT STARTED.** AC dưới đây là đề xuất. Không tạo tasks mới cho phần đã có `tasks.md` (FEAT-019 bản mới, FEAT-021, FEAT-022); chỉ trỏ tới.
Xong một hạng mục khi: AC đạt, `pnpm lint typecheck test` xanh, review, kiểm tay nêu trong AC, spec cập nhật.

## Đợt 0: dọn đường (ưu tiên P0)
| Mã | Việc | Gap | Lớp | Phụ thuộc | AC đề xuất |
|---|---|---|---|---|---|
| RM-01 | Commit việc đang dở, chốt thứ tự merge | 07 | tất cả | PD-01 | Mỗi worktree `git status` sạch; thứ tự ghi vào tasks |
| RM-02 | Chốt PD-03, PD-06, PD-11 | 05, 11, 12, 23 | docs | — | Ghi vào spec, ADR nếu đổi ADR 0004 |

## Đợt 1: lỗi người học gặp ngay (P0-P1)
| Mã | Việc | Gap | Lớp | Phụ thuộc | AC đề xuất |
|---|---|---|---|---|---|
| RM-03 | Nộp lỗi thì gửi lại đúng ván | 01 | FE, QA | RM-01, PD-02 | Ngắt mạng khi nộp, bật lại, "Thử lại": cùng `roundId`, XP cộng một lần |
| RM-04 | Ghép chữ phân biệt lỗi mạng và sai | 02 | FE, QA | RM-01 | Ngắt mạng khi đủ ô: chữ còn nguyên, có "Thử lại" |
| RM-05 | Rà nghĩa 210 từ + T10 + đường đưa sửa vào DB (T09) | 05, 09, 24 | content, BE | PD-03 | grace duyệt danh sách; sửa JSON đổi được DB; không hai từ chung nghĩa |
| RM-06 | Lọc cấp ở nhánh dự phòng `pickWords` | 14 | shared, QA | trước khi thêm B1 (FEAT-022 C03) | Test: người A1 không bao giờ nhận từ quá A2 |
| RM-07 | Chống gian lận theo PD-06 | 11, 12 | BE, DB?, QA | PD-06, FEAT-021 T07 | e2e: đổi `tzOffset` không vượt trần; nộp ngay sau chia không có XP |

## Đợt 2: hoàn thiện game (P1)
| Mã | Việc | Gap | Lớp | Phụ thuộc | AC đề xuất |
|---|---|---|---|---|---|
| RM-08 | Merge Lật thẻ nhiều chặng (`lat-the-tasks` LT01-04) | 06, 18, 28 | shared, BE, FE, DB, QA | RM-01, PD-07, PD-11, PD-08 (XP) | AC1-AC12 của `lat-the-spec`; hợp đồng và tasks đủ phần admin |
| RM-09 | Merge Tìm từ bản mới (TT01-04) | 03, 04, 06, 16, 17 | shared, BE, FE, content | sau RM-08 | AC1-AC9 `tim-tu-spec`; test không từ lồng/trùng |
| RM-10 | Ghép chữ bản mới (FEAT-022, xem `tasks.md`) | 03, 06, 24, 26, 27 | tất cả | RM-08, RM-09, PD-14, RM-06 | AC1-AC13 FEAT-022 |
| RM-11 | Module game và Bắn chữ (FEAT-021 R01-T24) | 08, 15, 19 | tất cả | PD-01, PD-10 | AC1-AC57, `acceptance.md` |

## Đợt 3: vận hành và nhất quán (P2)
| Mã | Việc | Gap | Lớp | Phụ thuộc | AC đề xuất |
|---|---|---|---|---|---|
| RM-12 | Cờ bật/tắt từng game | 10 | BE, FE | PD-09 | Tắt: hết lối vào, API không chia ván |
| RM-13 | XP game vào tổng XP/mục tiêu/streak | 13 | BE, FE, DB | PD-05, RM-07 | `/me/stats` phản ánh XP game, không cộng trùng |
| RM-14 | Xác nhận thoát, ghi "đã gặp" theo PD-07 | 15 | FE, BE | PD-07 | Thoát giữa ván có hỏi |
| RM-15 | Test PrismaGamesStore với Postgres, e2e web game | 19 | QA, BE | — | Hai lần nộp song song không vượt trần |
| RM-16 | Cập nhật spec FEAT-019 và `docs/requirements` | 21 | docs | sau đợt 2 | Spec khớp code |
| RM-17 | Tab Từ vựng ở `/admin` | 09 | BE, FE, DB | PD-09 | AC-V1 |
| RM-18 | Đo throttle production; analytics; lỗi nhỏ | 20, 22, 25 | BE, FE | PD-13 | Có số đo; thông báo lỗi đúng nguyên nhân |

## Thứ tự
RM-01, RM-02 → RM-03/04/05/06 (song song) → RM-08 → RM-09 → RM-10; RM-11 theo PD-01; đợt 3 sau. Database: chỉ RM-07 (nếu lưu offset), RM-08 (`0009`), RM-10, RM-13, RM-17; đánh số migration lúc merge.
