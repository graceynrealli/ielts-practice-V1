# FEAT-025: kế hoạch thực hiện

**Goal:** sửa 9 vấn đề giao diện màn Lộ trình web theo [spec.md](spec.md), rồi chạy lại `design-critique`.

## Ràng buộc chung
- Chỉ sửa trong `apps/web`. TypeScript strict, không `any`.
- Mỗi việc một nhánh một PR vào main; `reviewer` và `pre-pr-check` trước PR. Agent: `frontend`.
- Test chạy bằng `pnpm --filter web test` và `pnpm --filter web typecheck`. Test render dùng `renderToString` như `components/game-ui.test.ts`.
- Nhiều việc cùng sửa `globals.css` và `roadmap-view.tsx`, nên **làm lần lượt**, mỗi việc rebase lên main sau khi việc trước đã merge.

## Thứ tự

| Đợt | Việc | Lý do |
|---|---|---|
| 1 | T3, T4, T1 (CSS nốt) | Cùng nhóm `globals.css`, sửa nhỏ, hiệu quả cao nhất |
| 2 | T2, T5, T7 (`roadmap-view.tsx`, nội dung) | Cùng một file, sửa lần lượt |
| 3 | T6, T8 (hành vi sau khi tải) | Cần xem bản chạy thật |
| 4 | T9, rồi T10 (chạy lại critique) | T9 độc lập; T10 chỉ chạy sau khi các việc khác merge |

| Mã | Nhánh | Phụ thuộc | AC |
|---|---|---|---|
| T1 | `fix/feat-025-t1-lesson-name-tap` | - | AC1 |
| T2 | `fix/feat-025-t2-continue-before-ipa` | - | AC2 |
| T3 | `fix/feat-025-t3-node-text-size` | - | AC3 |
| T4 | `fix/feat-025-t4-done-icon-contrast` | T3 (cùng khối CSS) | AC4 |
| T5 | `feature/feat-025-t5-track-hints-order` | T2 | AC5 |
| T6 | `fix/feat-025-t6-progress-loading-shift` | T2, T5 | AC6 |
| T7 | `feature/feat-025-t7-empty-state-cta` | T5 | AC7 |
| T8 | `feature/feat-025-t8-scroll-to-current` | T6 | AC8 |
| T9 | `fix/feat-025-t9-ipa-icon` | T2 | AC9 |
| T10 | không có nhánh (chạy lại và báo cáo) | T1-T9 đã merge | AC10 |

## T1: bấm vào tên bài
**Files:** `components/lesson-row.tsx`, `app/globals.css` (`.lnode`, `.node-wrap`), `components/game-ui.test.ts`.
**Cách làm:** giữ một `<Link>` duy nhất trên mỗi bài và kéo vùng bấm phủ cả `<li>` bằng `::after` của liên kết (`position: absolute; inset: 0`; `.node-wrap` đã có `position: relative`). Không thêm liên kết thứ hai vì trình đọc màn hình sẽ đọc hai lần.
**Rủi ro:** `.lnode:active` dùng `transform`, làm liên kết thành khung tham chiếu cho `::after` khi đang nhấn. Nếu vùng bấm co lại lúc nhấn, chuyển hiệu ứng nhấn sang `.node-wrap:active .lnode`.
**Xong khi:** test mỗi bài đúng một `<a>`; bấm tên bài, bấm nhãn cấp, bấm vùng trống cạnh nốt đều mở bài; hiệu ứng nhấn của nốt vẫn như cũ; focus bàn phím có vòng viền rõ.

## T2: "Học tiếp" trước thẻ Phát âm
**Files:** `components/roadmap-view.tsx` (dòng 62-66), test render mới `components/roadmap-view.test.tsx`.
**Cách làm:** đổi thứ tự JSX, đặt khối `only-mobile` chứa `ContinueButton` ngay sau `nav.tabrow`, thẻ `ipa-entry` đứng sau. Desktop không đổi vì `ContinueButton` nằm ở thanh bên.
**Xong khi:** test kiểm tra vị trí "Học tiếp" trước liên kết `/phat-am`; xem ở 375px và 1280px.
**Chờ grace chốt:** quyết định số 2 trong spec.

## T3: cỡ chữ trên nốt
**Files:** `app/globals.css`.
**Cách làm:** `.lname` từ `.9rem` lên `1rem`; `.best-score` từ `.8rem` lên `.875rem`; nhãn cấp độ **chỉ trên lộ trình**: thêm `.node-wrap .lv-badge { font-size: .875rem; }`. Không sửa `.lv-badge` gốc vì `components/me/stat-cards.tsx` cũng dùng.
**Xong khi:** ở 320px tên bài dài nhất không tràn ngang (lệch ±46px, `max-width: 190px` vẫn vừa); trang Cá nhân giống hệt trước.

## T4: tương phản icon "xong"
**Files:** `app/globals.css` (dòng 134).
**Cách làm:** đổi `color` của `.lnode.done` từ `var(--green-ink)` sang `var(--btn-ink)` (khoảng 5,7:1 trên `--mint`), giữ nền và bóng. Tính lại tỉ lệ bằng script và ghi số vào mô tả PR.
**Xong khi:** tỉ lệ từ 3:1; nốt "xong" nhìn vẫn là xanh lá, khác rõ với nốt vàng và nốt xám.

## T5: giải thích tab và thứ tự tab
**Files:** `lib/tracks.ts`, `components/roadmap-view.tsx`, test `lib/tracks.test.ts`.
**Cách làm:** thêm `TRACK_HINTS: Record<Track, string>` (ví dụ ielts: "Luyện thi IELTS", cefr: "Thang trình độ A1 đến C2", grammar: "Ngữ pháp từ cơ bản"; lời cuối cùng do agent `content` duyệt). Hiện dòng giải thích dưới hàng tab. Đổi `TRACK_ORDER` thành `["grammar", "cefr", "ielts"]`; **không** đổi `DEFAULT_TRACK`.
**Xong khi:** mỗi tab có đúng một dòng giải thích; tab đầu là tab mặc định; trang Cá nhân vẫn lấy `grammar`.
**Chờ grace chốt:** quyết định số 1 trong spec.

## T6: tránh nhảy bố cục khi tải tiến độ
**Files:** `components/continue-button.tsx`, `components/roadmap-view.tsx`, `app/globals.css`.
**Bước 1:** đo hiện trạng (CLS) và xem `ready` ở `progress-provider.tsx` đổi thành `true` lúc nào với khách và với người đã đăng nhập.
**Cách làm:** khi `!ready`, `ContinueButton` hiện khung giữ chỗ cùng chiều cao với thẻ thật thay vì `null`; thêm `transition` màu cho `.lnode` để nốt đổi trạng thái không giật.
**Xong khi:** CLS của khối "Học tiếp" bằng 0 trong ba lần tải; không có chữ nhấp nháy với trình đọc màn hình (khung giữ chỗ `aria-hidden`).

## T7: trạng thái rỗng có lối đi
**Files:** `components/roadmap-view.tsx` (dòng 69), test render.
**Cách làm:** khi lộ trình rỗng và tab hiện tại không phải `DEFAULT_TRACK`, thêm nút `Xem lộ trình {TRACK_LABELS[DEFAULT_TRACK]}` dẫn tới `/roadmap?track=grammar`. Khi chính tab mặc định rỗng thì giữ lời nhắn như cũ.
**Xong khi:** test hai trường hợp (tab ielts rỗng có nút; tab grammar rỗng không có).

## T8: tự cuộn tới bài hiện tại
**Files:** `components/roadmap-view.tsx` (hoặc hook mới `lib/use-scroll-to-current.ts`), `components/lesson-row.tsx` (thêm ref hoặc `id`), `app/globals.css` (`scroll-margin-top` bằng `var(--header-h)` cộng khoảng đệm).
**Cách làm:** khi `ready` và có `nextId`, cuộn tới nốt đó đúng một lần mỗi lần vào trang, dùng `behavior: "auto"` nếu người dùng bật giảm chuyển động. Không cuộn nếu người dùng đã tự cuộn trước đó hoặc URL có `#`.
**Rủi ro:** nhảy trang bất ngờ; kiểm tra khi quay lại bằng nút Back của trình duyệt.
**Xong khi:** test với `scrollIntoView` giả (gọi đúng một lần, không gọi khi không có nốt hiện tại); xem tay trên 375px và 1280px.
**Chờ grace chốt:** quyết định số 3 trong spec.

## T9: icon Phát âm
**Files:** `components/icons.tsx` (thêm `SpeakerIcon`), `components/roadmap-view.tsx` (dòng 63).
**Cách làm:** thêm icon SVG cùng kiểu với các icon hiện có, thay emoji 🔊.
**Xong khi:** không còn emoji trong thẻ; `aria-hidden` trên icon vì chữ "Phát âm" đã đủ nghĩa.

## T10: nghiệm thu
Khi T1-T9 đã merge: chạy lại `design-critique` màn Lộ trình web trên bản chạy thật (`scripts/dev-local.sh`), có chụp màn hình ở 375px và 1280px. So với bảng 9 vấn đề cũ và báo từng mục đã hết hay chưa, kèm các mục "cần kiểm tra" (nhãn "BẮT ĐẦU" so với "Học tiếp"; thời gian chờ khi đổi tab). Chưa đạt AC10 thì mở việc sửa tiếp.
