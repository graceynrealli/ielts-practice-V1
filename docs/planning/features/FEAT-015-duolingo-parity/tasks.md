# FEAT-015: việc cần làm

Bản nháp chờ grace duyệt (xem [spec.md](spec.md), mục "Quyết định đề xuất"). Nhánh theo skill `branch-naming`: `feature/feat-015-t<số>-<nội-dung>` (phiên đám mây thêm tiền tố `claude/`). Mỗi việc một nhánh một PR; reviewer chạy trước PR. Cỡ: S dưới nửa ngày, M khoảng một ngày, L hơn.

Chưa cần hợp đồng API cho giai đoạn 1 và 2 (cài đặt lưu cục bộ, cổng chỉ ở client/middleware). Nếu grace muốn đồng bộ cài đặt theo tài khoản hoặc chặn ở API, tech-lead viết `api-contract.yaml` trước.

## Giai đoạn 1: cổng đăng nhập (ưu tiên 1, góp ý số 1 của grace)

| Mã | Nơi | Nhánh | Việc | Phụ thuộc | Cỡ |
|---|---|---|---|---|---|
| T015-1 | apps/web | `feature/feat-015-t1-web-welcome-gate` | Tách nút Google khỏi `auth-menu.tsx` thành component dùng chung; trang `/welcome`; `/` chuyển theo phiên; đổi `COOKIE_PATH` sang `/` trong `lib/bff.ts` (cập nhật test `bff.test.ts`); `middleware.ts` kiểm cookie `ielts_rt` cho route cần phiên, cho qua `/welcome`, `/privacy`, `/api`, tài nguyên tĩnh; sau đăng nhập chuyển `/roadmap`, sau đăng xuất về `/welcome`; header gọn khi chưa đăng nhập; 401 từ API đưa về `/welcome` giữ hàng đợi; test + ảnh chụp Playwright thủ công (AC1 đến AC4). Ghi vào `docs/architecture.md` | grace chốt Q1, Q3 | M |
| T015-2 | apps/web | `chore/feat-015-t2-web-guest-cleanup` | **Chỉ làm sau khi grace chọn A ở Q1.** Gỡ đường vào khách (`local-store`, `merge-guest`, `account-sync` phần khách) hoặc đánh dấu bỏ; giữ hàng đợi gửi lại khi mất mạng | T015-1, Q1 = A | M |
| T015-3 | apps/mobile | `feature/feat-015-t3-mobile-welcome-gate` | Màn welcome, `app/index.tsx` chuyển theo `session`, cổng sau cờ cấu hình (mặc định tắt cho đến khi grace tạo Google client Android/iOS và thử trên máy thật); test jest | T015-1 (chữ, mascot), Q2 | M |

## Giai đoạn 2: âm thanh và cài đặt (ưu tiên 2, góp ý số 2)

| Mã | Nơi | Nhánh | Việc | Phụ thuộc | Cỡ |
|---|---|---|---|---|---|
| T015-4 | content + grace | `chore/feat-015-t4-sound-assets` | Chọn bộ âm CC0 cho 12 sự kiện (spec 3.3), cắt/chuẩn hóa âm lượng, mỗi file dưới ~50 KB, đặt vào `apps/web/public/sounds/` và `apps/mobile/assets/sounds/`, viết `CREDITS.md` ghi nguồn và giấy phép từng file; trang nghe thử cho grace duyệt (có thể là một trang tĩnh trong preview) | grace chốt Q4 | M |
| T015-5 | packages/shared | `feature/feat-015-t5-shared-sound-settings` | `sound-events.ts` (tên sự kiện, tên file, quy tắc combo 5 và 10, bài hoàn hảo; hàm thuần có test), `settings.ts` (schema zod `soundEnabled`, `volume`, `motion`; giá trị mặc định; đọc lỗi thì mặc định) | Q6, Q7 | S |
| T015-6 | apps/web | `feature/feat-015-t6-web-sound-settings` | `lib/sound.ts` (tải trước, mở khóa ở lần chạm đầu, tôn trọng cài đặt), `lib/settings.ts` + provider; trang `/settings` và liên kết bánh răng ở header; gắn sự kiện vào `practice-shell.tsx`, `result-view.tsx`, `confetti`; bật/tắt có hiệu lực ngay; test hành vi (mock Audio) và đo AC9 | T015-5, T015-4 (có thể dùng file tạm trong lúc chờ) | L |
| T015-7 | apps/mobile | `feature/feat-015-t7-mobile-sound-settings` | Cài `expo-audio` đúng phiên bản SDK 58 (kiểm `expo install`), `lib/sound.ts`, màn Cài đặt từ tab "Của tôi", gắn sự kiện vào `practice-shell`, `feedback-sheet`, `result-view`; `playsInSilentMode: false`; test jest. **Chưa chạy được trên máy thật** (như toàn bộ mobile) nên ghi rõ phần chưa kiểm | T015-5, T015-4 | L |

## Giai đoạn 3: ăn mừng giống Duolingo (ưu tiên 3)

| Mã | Nơi | Nhánh | Việc | Phụ thuộc | Cỡ |
|---|---|---|---|---|---|
| T015-8 | shared + web | `feature/feat-015-t8-web-streak-screen` | Biết bài vừa lưu có làm tăng streak không; màn tăng streak toàn màn hình (ngọn lửa, số nhảy, 7 ngày); âm `streak`; lời khen ngẫu nhiên trên panel đúng; XP đếm lên ở kết quả | T015-6 | M |
| T015-9 | apps/mobile | `feature/feat-015-t9-mobile-streak-screen` | Tương tự cho mobile | T015-7, T015-8 | M |

## Giai đoạn 4: tùy chọn, hỏi lại grace sau khi xong 1 đến 3
- Học thử một bài cho khách (Q1 = B), onboarding hỏi mục tiêu hằng ngày, đồng bộ cài đặt theo tài khoản (cần hợp đồng API), tim kiểu nhẹ trong một lượt luyện (Q5), web Home dạng đường đi dọc, streak freeze, tự phát âm từ (cần TTS, đã có kế hoạch T009-10), nhắc học.

## Thứ tự đề xuất và song song
1. T015-1 (web) và T015-4 (chọn âm) và T015-5 (shared) chạy song song.
2. Rồi T015-6 (web) và T015-3 (mobile) song song.
3. Rồi T015-7 (mobile). Giai đoạn 3 sau cùng.
Đường găng: grace chốt Q1 và Q4. Nếu grace chỉ trả lời "ok làm đi" thì dùng mọi đề xuất trong spec (Q1 = A, Q2 mobile sau, Q4 = A, Q5 không, Q6 bật, Q7 có âm lượng).
