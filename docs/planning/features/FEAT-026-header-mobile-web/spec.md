# FEAT-026: thu gọn header trên điện thoại (web)

**Nguồn:** lần chạy lại `design-critique` màn Lộ trình ngày 2026-12-25 (đo trên Chrome, tài khoản mock). Đây là vấn đề lớn nhất còn lại, mức 3.
**Người dùng:** người Việt trình độ thấp, học trên điện thoại, mỗi lần vài phút.
**Phạm vi:** chỉ `apps/web`, màn hình dưới 640px. Không đổi API, không đổi `packages/shared`, nên không có `api-contract.yaml`. Desktop (từ 640px) giữ nguyên.
**Ngoài phạm vi:** app mobile (Expo) có điều hướng riêng; mục tiêu ngày trên mobile web (tách riêng, đã ghi ở FEAT-025).

## Hiện trạng đo được

| Màn hình | Chiều cao header | Phần màn hình bị chiếm | Hàng |
|---|---|---|---|
| 375px | khoảng 170px | khoảng 21% | 3 hàng: logo; chip XP, bánh răng, avatar, "Đăng xuất"; menu |
| 320px | khoảng 235px | khoảng 33% | 4 hàng: các nút bị đẩy xuống dòng |

- Header dính (`position: sticky`) nên phần này chiếm màn hình suốt lúc cuộn.
- Menu chính xuống hai dòng chữ ("Lộ / trình", "Của / tôi", "Quản / trị"); "0 XP" và "Đăng xuất" cũng xuống dòng ở 320px.
- Nguyên nhân (đọc từ `site-header.tsx`, `main-nav.tsx`, `globals.css`): cụm bên phải gồm chip XP, chip chuỗi ngày, bánh răng, avatar và nút "Đăng xuất" rộng hơn chỗ còn lại cạnh logo nên rớt xuống hàng; menu bắt buộc chiếm trọn một hàng (`flex-basis: 100%`) với bốn nút `padding: 0 16px` trong 343px.

## Tiêu chí chấp nhận (màn dưới 640px)

| AC | Mô tả | Kiểm chứng |
|---|---|---|
| AC1 | Mỗi mục menu ("Lộ trình", "Game", "Của tôi", và "Quản trị" khi có quyền) nằm trên một dòng, cao từ 44px, ở 320px và 375px. | Đo bằng Chrome ở hai cỡ, có và không có "Quản trị". |
| AC2 | Header chỉ có tối đa hai hàng: hàng 1 là logo, chip XP, chip chuỗi ngày (khi có), bánh răng, avatar; hàng 2 là menu. Chiều cao không quá 120px ở 320px và 375px. | Đo `getBoundingClientRect().height`, ghi số vào mô tả PR. |
| AC3 | "Đăng xuất" nằm ở trang Cài đặt và dùng đúng quy trình hiện có: gửi nốt dữ liệu chưa đồng bộ, hỏi lại nếu còn dữ liệu chưa gửi, báo lỗi và giữ dữ liệu khi thất bại. Header trên điện thoại không còn nút "Đăng xuất". | Test quy trình đăng xuất (đã có `logout-flow`) vẫn qua; test render trang Cài đặt có nút; thử tay. |
| AC4 | Header không dính trên màn dưới 640px: cuộn xuống thì header trôi đi. Từ 640px vẫn dính như cũ. | Đo vị trí header sau khi cuộn ở hai cỡ. |
| AC5 | Thông báo của tài khoản (`auth-error`, `auth-notice`, `auth-confirm`) vẫn thấy được trên điện thoại và không đè lên menu. | Gây từng thông báo, chụp ảnh. |
| AC6 | Từ 640px giao diện giống hệt trước, kể cả nút "Đăng xuất" trên header. | So ảnh chụp 1280px trước và sau. |
| AC7 | Mọi liên kết trong header vẫn bấm được (từ 44px) và `aria-current` đúng; thứ tự Tab hợp lý. | Thử bằng bàn phím; test render. |
| AC8 | Sau khi xong, chạy lại `design-critique` trên màn Lộ trình ở 375px và 320px: không còn vấn đề mức 3 về header. | Báo cáo lần chạy lại kèm ảnh. |

## Quyết định cần grace chốt trước khi làm

1. **Nút "Đăng xuất" trên điện thoại.** Đề xuất: chuyển vào trang Cài đặt (bánh răng đã có trên header). Vì bây giờ đăng xuất chỉ có ở header, việc này cần tách phần logic ra khỏi `auth-menu.tsx` (AC3). Phương án khác: giữ một nút icon nhỏ trên header, nhưng hàng 1 ở 320px sẽ rất chật.
2. **Header có dính trên điện thoại không.** Đề xuất: không dính (AC4), vì như vậy lấy lại toàn bộ khoảng trống khi cuộn. Đánh đổi: muốn đổi tab phải cuộn lên đầu trang. Phương án khác (lớn hơn): thanh tab ở đáy màn hình cho "Lộ trình, Game, Của tôi", kiểu app quen thuộc và nằm dưới ngón cái. Phương án này phải xử lý va chạm với các thanh dính ở đáy (`cta-bar`, `pr-foot`, `pr-sheet`) và vùng an toàn của iPhone, nên chỉ nên làm thành tính năng riêng nếu grace thích.
3. **Bánh răng.** Đề xuất: giữ trên header. Nếu đo ở 320px mà hàng 1 vẫn không đủ chỗ khi có chip chuỗi ngày, ẩn chip chuỗi ngày trên điện thoại hoặc đưa bánh răng vào trang "Của tôi". Quyết định sau khi có số đo ở T2.

## Rủi ro
- Hàng 1 ở 320px: logo 34px, chip XP khoảng 92px, chip chuỗi ngày khoảng 60px, bánh răng 44px, avatar 34px, tổng khoảng 264px, cộng khoảng cách, so với 288px chỗ trống. Rất sát, chỉ biết chắc khi đo.
- Quy trình đăng xuất có bước xác nhận dạng hộp thoại cố định (`auth-confirm`); khi chuyển sang Cài đặt phải giữ nguyên hành vi và vị trí hiển thị.
- Mã tự cuộn ở FEAT-025 (`scroll-to-current.ts`) đo chiều cao header thật nên không bị ảnh hưởng khi header không còn dính (đã dùng `Math.max(bottom, 0)`).
