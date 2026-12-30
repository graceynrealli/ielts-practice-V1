# FEAT-030: kế hoạch thực hiện (Tìm từ đấu)

**Mục tiêu:** hai người đua tìm từ trên cùng bảng, web và app.

**Spec:** [spec.md](spec.md) · **Hợp đồng:** [api-contract.yaml](api-contract.yaml) và [Phần A của FEAT-029](../FEAT-029-lat-the-dau-online/api-contract.yaml) (không sửa khi đang thực thi).

**Điều kiện bắt đầu:** [FEAT-029 T1+T2](../FEAT-029-lat-the-dau-online/tasks.md) đã merge vào main. Chạy trong worktree riêng, song song với Lật thẻ. Kiểm chéo và tài liệu nằm ở FEAT-029 T5.

| Mã | Nơi làm | Nhánh | Việc | File dự kiến sửa | Phụ thuộc | AC liên quan |
|---|---|---|---|---|---|---|
| T1 (backend) | packages/shared, apps/api | `feature/feat-030-t1-tim-tu-api` | Luật, chia bảng, chấm đoạn khoanh | `packages/shared/src/games/wordsearch/duel/*`, `apps/api/src/games/duel/deals/wordsearch.ts`, test mới | FEAT-029 T2 | 1-9, 13 |
| T2 (frontend) | apps/web, apps/mobile | `feature/feat-030-t2-tim-tu-ui` | Màn Tìm từ đấu | `apps/web/components/games/wordsearch-duel/*`, `apps/mobile/components/games/wordsearch-duel/*`, test mới | T1 | 8, 10-13 |

Thứ tự: T1 rồi T2.

## T1: luật và API
- `canDeal`/`deal`: mức theo cấp thấp hơn (A1 -> easy, còn lại mid); `pickSearchWords` (`apps/api/src/games/word-search-deal.ts`) và `buildWordSearch` với `WORD_SEARCH_LEVELS`; chủ đề thiếu từ thì ít hơn, tối thiểu 3. Không xếp được bảng sau số lần thử thì báo lỗi.
- Luật: `claim` dùng `readSelection`, xuôi và ngược; lưu `actionId`, người lấy, đoạn đã khoanh, thời điểm đạt điểm; kết thúc khi hết 120 giây hoặc hết từ; `hasPlay` = đã có từ được lấy.
- `record`: `seen` = mọi từ trên bảng khi trận đã vào giai đoạn chơi; `learned` rỗng.
- Giới hạn 2 lần/giây đã có ở gateway (khung), ở đây chỉ viết e2e cho nó.

**Cách kiểm (TDD):** `engine.test.ts`, `view.test.ts`, `deals/wordsearch.test.ts`, `wordsearch.e2e.test.ts`:
- A1 cho bảng easy, A2 trở lên cho mid; hai người cùng bảng và hạn (AC1, AC2).
- Quét view: không vị trí từ chưa lấy; mid không có `word` chưa lấy (AC3).
- Đoạn chéo lệch, ngoài bảng, sai từ, đã lấy, quá hạn + 1 giây, `actionId` lặp (AC4); hai claim liên tiếp cùng từ (AC5); hơn điểm, bằng điểm, 0-0, hết từ sớm (AC6); quá 2 lần/giây (AC7); kết nối lại, quá hạn, khởi động lại (AC8); XP và trần (AC9).

## T2: màn web và app
- Dùng lại lưới và cách khoanh (`snapSelection`, `wordsearch-game.tsx` trên web, `word-search.tsx` và `word-search-ui.tsx` trên app); nếu phải đổi thì chỉ thêm prop, bản một người không đổi (AC13).
- Danh sách từ theo mức, màu và ký hiệu người lấy, đồng hồ cảnh báo 10 giây, phát âm cho người vừa lấy, chạm thẻ để nghe lại, câu lỗi cho `NO_WORD`, `WORD_TAKEN`, `RATE_LIMITED`, `OFFLINE` (đoạn khoanh không được tính).

**Cách kiểm (TDD):** test chọn hai đầu bằng kéo, chạm, bàn phím, trình đọc màn hình; giảm chuyển động (AC11); chặn, báo cáo, biệt danh (AC12); test Tìm từ một người vẫn xanh (AC13). Tay: web + điện thoại iOS và Android, bảng 9x9 khoanh được (AC10).

## Rủi ro
- Xung đột với Lật thẻ: xem mục "Chạy song song" ở FEAT-029. Thiếu điểm cắm trong khung thì dừng và báo.
- Vuốt kéo trên app có thể đụng cuộn màn hình ở máy nhỏ.
- Người mạng chậm thiệt khi tranh từ; máy giải bảng không chặn được (chấp nhận theo spec).
