# FEAT-025: sửa giao diện màn Lộ trình (web)

**Nguồn:** kết quả `design-critique` màn Lộ trình web, 2026-12-25 (đọc code và CSS, chưa xem bản chạy thật).
**Người dùng:** người Việt trình độ thấp, học mỗi lần vài phút, chủ yếu cần biết ngay bài tiếp theo.
**Phạm vi:** chỉ `apps/web`. Không đổi API, không đổi `packages/shared`, nên không có `api-contract.yaml`.
**Ngoài phạm vi:** mobile (Expo); bố cục desktop ngoài các mục dưới đây.

## Tiêu chí chấp nhận

| AC | Mô tả | Kiểm chứng |
|---|---|---|
| AC1 | Bấm vào tên bài (chữ dưới nốt) mở bài học, giống bấm vào nốt. Trình đọc màn hình vẫn đọc mỗi bài một lần. | Test render: mỗi bài đúng một liên kết. Thử tay bằng chuột và bàn phím (Tab). |
| AC2 | Trên màn hẹp (dưới 860px), thứ tự là: tiêu đề, tab, "Học tiếp", rồi thẻ Phát âm, rồi lộ trình. | Test render thứ tự; xem ở 375px. |
| AC3 | Tên bài từ 16px, điểm "Cao nhất" và nhãn cấp độ trên nốt từ 14px. Nhãn cấp độ ở trang Cá nhân không đổi. | Đo bằng devtools; so ảnh chụp trang Cá nhân trước và sau. |
| AC4 | Icon trên nốt "xong" đạt tương phản từ 3:1 với nền nốt. | Tính tỉ lệ từ giá trị màu, ghi vào mô tả PR. |
| AC5 | Mỗi tab có một dòng giải thích ngắn bằng tiếng Việt. Tab đầu tiên trong hàng là tab mặc định. | Test render; xem tay. |
| AC6 | Khi tiến độ chưa tải xong, chỗ của khối "Học tiếp" được giữ sẵn; khi tải xong các khối bên dưới không bị đẩy xuống. | Đo dịch chuyển bố cục (CLS) bằng devtools trước và sau. |
| AC7 | Lộ trình rỗng có nút sang lộ trình khác (khi tab hiện tại không phải tab mặc định). | Test render; xem tay với track rỗng. |
| AC8 | Người đã học dở vào trang thì tự cuộn tới nốt hiện tại một lần; không cuộn khi chưa có nốt hiện tại; tôn trọng `prefers-reduced-motion`. | Test với `scrollIntoView` giả; xem tay. |
| AC9 | Thẻ Phát âm dùng icon SVG trong `icons.tsx`, không dùng emoji. | Test render. |
| AC10 | Sau khi xong AC1-AC9, chạy lại `design-critique` màn Lộ trình: không còn vấn đề mức 3 trở lên. | Báo cáo lần chạy lại. |

## Quyết định cần grace chốt trước khi làm

1. **Tab mặc định (AC5).** Đề xuất: đổi thứ tự hàng tab thành Ngữ pháp, CEFR, IELTS để tab mặc định đứng đầu. Không đổi `DEFAULT_TRACK` vì trang Cá nhân (`app/me/page.tsx`) cũng dùng nó.
2. **Thẻ Phát âm (AC2).** Đề xuất: chỉ đổi thứ tự (đặt sau "Học tiếp"), giữ nguyên thẻ. Phương án khác: thu nhỏ thành một dòng liên kết.
3. **Cấp đã xong (AC8).** Đề xuất: tự cuộn tới nốt hiện tại, không thu gọn gì. Phương án khác: thu gọn các cấp đã hoàn thành (ẩn bớt nội dung nên rủi ro cao hơn).

## Phát hiện thêm, chưa đưa vào phạm vi

Thanh bên "Mục tiêu hôm nay" và "Chuỗi ngày học" bị ẩn dưới 860px (`globals.css:39`), nên người dùng điện thoại và tablet dọc trên web không thấy mục tiêu ngày. Cần quyết định thiết kế (hiện trên đầu trang hay chỉ ở tab Cá nhân) nên tách thành tính năng riêng nếu grace muốn làm.
