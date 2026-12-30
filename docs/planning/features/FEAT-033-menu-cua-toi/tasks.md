# FEAT-033 · Việc

| Việc | Nơi | Nội dung | Test |
|---|---|---|---|
| T1 | `packages/shared` | `updatedAt` cho tiến độ khóa; hàm `continueItems` theo quy tắc "Học tiếp" | vitest shared |
| T2 | `apps/api` | Store trả thời điểm đạt; `/me/course` trả `updatedAt` | vitest api (memory, Postgres) |
| T3 | `apps/web` | Trang `/me` mới, ba trang con, thẻ "Học tiếp" | vitest web |
| T4 | `apps/web` | Header điện thoại: bỏ bánh răng, avatar, tab Quản trị | vitest web |
| T5 | | Nghiệm thu AC1-AC9 trên trình duyệt với API và DB thật ở máy | kịch bản Chrome |

## Nghiệm thu (31/12/2026)

AC1-AC9 đạt trên Chrome với API và Postgres ở máy, bộ từ vựng thử 3 bài. Kiểm thử: shared 1189, api 456 (gồm Postgres), web 579.

Lưu ý: khóa từ vựng thật mới có 1 bài, nên dòng từ vựng chỉ hiện khi khóa có từ 2 bài trở lên.
