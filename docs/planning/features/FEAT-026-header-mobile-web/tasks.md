# FEAT-026: kế hoạch thực hiện

**Goal:** header điện thoại tối đa hai hàng, dưới 120px, không dính, theo [spec.md](spec.md); rồi chạy lại `design-critique`.

## Ràng buộc chung
- Chỉ sửa trong `apps/web`. TypeScript strict, không `any`. Agent: `frontend`.
- Mỗi việc một nhánh một PR; `reviewer` và `pre-pr-check` trước PR. Test: `pnpm --filter @ielts/web test`, `typecheck`, `pnpm lint`, `pnpm --filter @ielts/web build`.
- Mọi sửa CSS đặt trong `@media (max-width: 639px)`; không đổi giao diện từ 640px.
- Các việc cùng sửa `globals.css` và `site-header.tsx`, nên **làm lần lượt**, PR xếp chồng như FEAT-025, và không force-push.
- Đo bằng Chrome ở 320px và 375px, có và không có "Quản trị" (đăng nhập mock `demo@example.com` có quyền quản trị; tài khoản không có quyền cần thử riêng).

## Thứ tự

| Mã | Việc | Nhánh | Phụ thuộc | AC |
|---|---|---|---|---|
| T1 | Chuyển "Đăng xuất" sang trang Cài đặt | `feature/feat-026-t1-logout-in-settings` | - | AC3 |
| T2 | Menu chính nằm trên một dòng | `fix/feat-026-t2-nav-one-line` | - | AC1, AC7 |
| T3 | Hàng 1 gọn: bỏ nút "Đăng xuất" khỏi header điện thoại | `fix/feat-026-t3-single-top-row` | T1, T2 | AC2, AC6 |
| T4 | Header không dính, thông báo không bị đè | `fix/feat-026-t4-header-not-sticky` | T3 | AC4, AC5 |
| T5 | Nghiệm thu: đo và chạy lại critique | không có nhánh | T1-T4 đã merge | AC8 |

T1 phải xong trước T3, vì sau T3 header điện thoại không còn nút đăng xuất.

## T1: đăng xuất ở trang Cài đặt
**Files:** `components/auth-menu.tsx`, hook mới `lib/use-logout.ts` (hoặc `components/logout-button.tsx`), `app/settings/page.tsx`, test mới.
**Bước 1:** đọc `app/settings/page.tsx` và `lib/logout-flow.ts` để biết hình dạng trang và những gì đã có test.
**Cách làm:** tách phần đăng xuất khỏi `AuthMenu` (trạng thái `busy`, `error`, `unsent`, các hàm `onLogout` và `doLogout`) thành một hook hoặc một component dùng chung, rồi dùng ở cả header (từ 640px) và trang Cài đặt. Giữ nguyên chữ, thứ tự các bước và hộp xác nhận khi còn dữ liệu chưa gửi. Chỉ hiện khi đã đăng nhập.
**Xong khi:** nút "Đăng xuất" có trên Cài đặt và header desktop; test `logout-flow` vẫn qua; có test render cho nút trên Cài đặt (có và không có người đăng nhập); thử tay đường đi dữ liệu chưa gửi (hộp "Ở lại / Vẫn đăng xuất").
**Rủi ro:** làm mất dữ liệu học khi đăng xuất; vì vậy không đổi `logout-flow` và đọc kỹ mọi chỗ dùng `AuthMenu`.

## T2: menu một dòng
**Files:** `app/globals.css` (khối `@media (max-width: 639px)`), `components/main-nav.tsx` nếu cần.
**Cách làm:** `.pillnav` trên điện thoại: `white-space: nowrap`, `padding: 0 6px`, cỡ chữ khoảng `.9rem`, `min-width: 0`; ở màn rất hẹp (dưới khoảng 360px) giảm thêm. Giữ chiều cao từ 44px.
**Xong khi:** đo ở 320px và 375px thấy mỗi mục một dòng, có "Quản trị" và không có; không tràn ngang trang.
**Rủi ro:** "Quản trị" dài nhất, ở 320px chỉ vừa sát; nếu đo thấy không đủ thì giảm chữ ở dưới 360px thay vì cho xuống dòng.

## T3: hàng 1 gọn
**Files:** `app/globals.css`, `components/auth-menu.tsx` (thêm class để CSS ẩn nút đăng xuất ở điện thoại).
**Cách làm:** trên điện thoại ẩn nút "Đăng xuất" khỏi header, rút khoảng cách và chiều rộng chip để logo, XP, chuỗi ngày, bánh răng và avatar nằm cùng một hàng; menu ở hàng thứ hai. Ẩn nút bằng CSS thôi sẽ làm nút biến mất khỏi cây trợ năng, đó là điều mong muốn ở đây vì T1 đã có nút trên Cài đặt.
**Xong khi:** chiều cao header không quá 120px ở 320px và 375px (ghi số vào PR); ảnh 1280px trước và sau giống nhau.
**Quyết định kèm theo:** nếu đo thấy hàng 1 ở 320px vẫn chật khi có chip chuỗi ngày, dùng một trong các phương án của quyết định 3 trong spec rồi báo grace.

## T4: header không dính, thông báo không bị đè
**Files:** `app/globals.css`.
**Cách làm:** trên điện thoại `.site-header { position: static; }`. Thông báo tài khoản (`.auth-error`, `.auth-notice`, `.auth-confirm`) hiện cố định ở `top: 76px`, một con số dành cho header một hàng; trên điện thoại đổi thành `top: 12px` để không đè lên menu.
**Xong khi:** cuộn xuống thì header trôi đi ở 375px; ở 1280px vẫn dính; từng thông báo hiện đúng chỗ, không che nút bấm quan trọng.
**Rủi ro:** `--header-h` và các khối dính khác (`.rail`, `.adm-nav`) chỉ dùng từ 860px nên không ảnh hưởng; vẫn kiểm tra trang Quản trị ở 375px.

## T5: nghiệm thu
Khi T1-T4 đã merge: chạy bản web local (cổng chưa dùng), chụp màn Lộ trình, Cài đặt và Của tôi ở 320px, 375px và 1280px, đo chiều cao header, thử đăng xuất qua Cài đặt (cả khi còn dữ liệu chưa gửi), rồi chạy lại `design-critique`. Báo từng AC đã đạt hay chưa; chưa đạt AC8 thì mở việc sửa tiếp.
