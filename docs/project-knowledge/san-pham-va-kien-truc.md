# Sản phẩm và kiến trúc

## Phạm vi và stack
- Repo `graceynrealli/ielts-practice-V1`: pnpm monorepo, `apps/api` (NestJS + Prisma + PostgreSQL), `apps/web` (Next.js), `apps/mobile` (Expo), `packages/shared` (zod và logic dùng chung).
- ADR 0001 (Accepted 2026-12-11): Next.js + Expo + NestJS + PostgreSQL, Google OIDC rồi JWT riêng, Turborepo. ADR 0002 (đăng nhập/tiến độ) và 0003 (nội dung bài trong DB) Accepted. ADR 0004: từ vựng cho game, Accepted 2026-12-22.
- Kế hoạch sản phẩm ở `docs/planning/` (product-brief, ke-hoach-thuc-thi, board, `features/FEAT-004..`). 2026-12-11 grace chốt: MVP làm web và mobile song song, chưa phát hành lên store. Các câu hỏi sản phẩm Q1-Q10 trong product-brief mục 9 đều có mặc định của PM, grace chưa trả lời.
- Tính năng: 004 luyện tập, 005 đăng nhập Google, 006 chuyển 13 bài cũ, 007 tiến độ "Của tôi", 008 lộ trình 3 tab, 009 mobile; 010 ôn lỗi sai, 011 nội dung IELTS, 012 kiểm tra đầu vào (giai đoạn sau).

## Trạng thái MVP (ghi 2026-12-12)
- Có: 14 bài cũ chuyển sang JSON, luyện tập 7 loại bài, màn kết quả, lưu kết quả có hàng đợi thử lại, phiên web bằng cookie (BFF), nút Google, gộp dữ liệu khách, `/me`, tiến độ lộ trình, streak, mobile (lộ trình, bài, luyện tập, Google, gộp, đồng bộ, Của tôi).
- Đã kiểm trên trình duyệt thật bằng Playwright (web). **Mobile chưa từng chạy trên thiết bị hay máy ảo** (chỉ jest và expo export). Phiên đám mây không phục vụ được Expo Go (api.expo.dev bị chặn); grace chạy `npx expo start` ở máy mình.
- Việc grace cần làm: tạo OAuth client Google (web, Android, iOS; `docs/setup-google-oauth.md`), điền email liên hệ ở `/privacy`, đặt tên app, bundle id, tài khoản Expo, thử mobile trên máy thật.
- Lỗ hổng đã biết: item "sửa lỗi" có 2 từ sai chỉ nhận một `wrongIndex` (grace đồng ý cho nhiều, chưa làm); `/me` chỉ tính track ngữ pháp; chưa có e2e trình duyệt nằm trong repo vì CI chưa có Playwright.
- Mẹo chạy local: Postgres 16 phải chạy bằng user `postgres` (dữ liệu `/tmp/pgdata`, cổng 54329, socket `/tmp`, db `ielts`). Đăng nhập giả chỉ chạy dưới `next dev`, bị tắt ở bản production.

## CMS soạn bài (FEAT-013, ADR 0003)
- grace muốn trang CMS sửa câu hỏi và đáp án, chọn loại bài cho từng cấp. Loại bài nằm trong code (7 loại, mỗi loại có chấm và UI); CMS chỉ chọn loại có sẵn và sửa nội dung, kiểm bằng zod.
- Người soạn là người có quyền (RBAC, menu "quyền"). Nội dung trong DB có bản nháp và bản xuất bản, khóa lạc quan, nhật ký thao tác. Quyền xuất bản là quyền riêng, cấu hình theo vai trò.
- Đã làm và merge (PR #46, #48-#50, #53). API chạy trên Render: phải đặt `ADMIN_EMAILS`; lần khởi động đầu nạp 14 bài. Lỗ hổng: xuất bản chưa có kiểm `rowVersion`; `user.manage` và `role.manage` gần như admin; audit thiếu chi tiết thay đổi.

## Cấp độ luyện tập và XP (FEAT-014)
- Luồng: chạm bài, xem lý thuyết, "Luyện tập", chọn cấp Dễ, Vừa, Khó, làm cấp đó. Cấp chỉ là nhãn độ khó; loại bài mỗi cấp do CMS cấu hình. Bài tính là hoàn thành khi qua cấp đã chọn (đúng hết, có tính giờ từng câu).
- XP thật ở server, cấu hình theo cấp ở `/admin/xp` (quyền `xp.manage`), mặc định 10/20/30, cộng một lần cho mỗi cặp (bài, cấp) khi qua lần đầu. Bài cũ hoàn thành hiện đủ 3 cấp "Đạt" với 0 XP (dữ liệu thử).
- Bài cũ được gán độ khó bằng quy tắc chia ba (`assignDifficultyByRule`); CLI `content migrate-difficulty` cho bài trong DB. Spec ở `docs/planning/features/FEAT-014-practice-difficulty/`.
- Giới hạn: `PUT /me/progress` với `levels` (gộp khách) cộng XP không chấm lại (giới hạn và chấp nhận).

## Kế hoạch giống Duolingo (FEAT-015)
- Mục tiêu (2026-12-13): app gần Duolingo nhất có thể: cổng đăng nhập, âm thanh và cài đặt, điểm XP/streak/mục tiêu ngày, giao diện.
- grace duyệt hết đề xuất: cổng đăng nhập cứng, không có tim, âm thanh mặc định bật có âm lượng, XP lặp lại 25%, mục tiêu ngày 10/20/30/50, đóng băng streak không cần gem, hoãn gem/league/nhiệm vụ. Quản trị âm thanh và câu cổ vũ (tải âm ≤ 100 KB lưu DB, ảnh chọn từ bộ Mầm có sẵn, quyền như `xp.manage`): `admin-trai-nghiem.md` trong thư mục FEAT-015.
- Từ vựng grace sửa: "cấp" là Dễ/Vừa/Khó; các bước nhỏ trong một lượt là "Phần 1/2". Hết một cấp là hết bài, có hai lựa chọn: "làm cấp khác" (khó hơn, dễ hơn, làm lại) hoặc "sang bài tiếp theo" (mở bài kế ở cấp Dễ).
- Đã merge (2026-12-13): kế hoạch, cổng đăng nhập web (cookie hiện diện `ielts_s`, middleware), âm thanh và Cài đặt (9 file mp3 sinh sẵn bằng `scripts/generate-sounds.py`, logic ở `packages/shared/src/sound.ts`), màn hết cấp. Chưa ai nghe thử âm thanh.
- Chưa làm: mobile (cổng, âm thanh, Cài đặt, hết cấp), XP lặp lại, mục tiêu ngày, đóng băng streak, XP tuần, ô "Thời gian" trong tóm tắt bài, trang admin trải nghiệm, dọn mã khách (T015-2).
- Kỹ thuật: cookie phiên web `path=/api`; cookie hiện diện `ielts_s` `path=/` cho middleware.

## Đăng nhập admin bằng mật khẩu (FEAT-016, PR #73)
- Không mở đăng ký. Tài khoản admin lấy từ biến môi trường `ADMIN_USERNAME` và `ADMIN_PASSWORD_HASH` (băm scrypt) trên Render, API đồng bộ mỗi lần khởi động. Bảng `password_credentials` (migration 0006). Khóa 15 phút sau 5 lần sai. Trang `/admin/login`; người chưa đăng nhập vào `/admin/*` bị chuyển tới đó.
- Tạo hash: `pnpm --filter @ielts/api admin:hash`. Đặt biến và deploy lại là việc của grace. Lúc đó chưa kiểm trên trình duyệt thật hay Postgres thật.
- Bảo mật: nếu mật khẩu từng bị gõ vào chat thì đổi ngay.
