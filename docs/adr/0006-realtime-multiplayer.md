# ADR 0006: Đấu online thời gian thực bằng Socket.IO trong API hiện có

## Trạng thái
Accepted (grace duyệt 2026-12-24).

## Bối cảnh
- grace đã chốt làm đấu thời gian thực (đổi hướng so với FEAT-019 mục 6), game đầu tiên là Ghép chữ. Luật: [multiplayer-rules-v1.2](../research/multiplayer-rules-v1.2.md).
- API là NestJS 10 trên Express, chạy một instance Render gói miễn phí, dữ liệu ở Neon. Chưa có WebSocket.
- Server ngủ khi rảnh: grace cho biết đã có cron gọi 10 phút một lần. Workflow `keepalive.yml` trong repo chỉ chạy 07:00-22:59 giờ Việt Nam.
- Cron không ngăn được việc khởi động lại: Render có thể khởi động lại dịch vụ miễn phí bất kỳ lúc nào, và mỗi lần deploy đều ngắt kết nối.
- Web giữ token trong cookie httpOnly trên tên miền web, trình duyệt không tự gửi được token đó sang API. App dùng Bearer token.

## Các lựa chọn
| Lựa chọn | Được | Mất |
|---|---|---|
| A. Socket.IO trong NestJS | Có sẵn phòng, tự kết nối lại, xác nhận nhận tin; dùng được cho web và app | Thêm thư viện ở ba nơi; vẫn phải tự làm đồng bộ lại sau khi rớt mạng |
| B. WebSocket thuần (`ws`) | Ít phụ thuộc | Tự viết phòng, kết nối lại, heartbeat |
| C. SSE để nhận, HTTP để gửi | Dùng lại guard và kiểm tra của HTTP | React Native không có sẵn `EventSource` |
| D. Dịch vụ realtime ngoài | Không lo giữ kết nối | Thêm nhà cung cấp và chi phí; luật vẫn phải chạy ở API |

## Quyết định
Chọn A.

1. Gateway Socket.IO nằm trong `apps/api`, chạy một instance. Chưa thêm Redis.
2. Backend giữ toàn bộ trạng thái. Room, Match và từng hành động được ghi vào PostgreSQL; đồng hồ trong bộ nhớ được dựng lại từ mốc hết hạn đã lưu.
3. Client gửi hành động kèm `actionId` và được xác nhận. Kết nối lại thì server gửi toàn bộ trạng thái hiện tại, đã lọc theo người nhận.
4. Xác thực khi bắt tay bằng **vé ngắn hạn, dùng một lần**: web xin qua route Next, app xin bằng Bearer token. Không đưa access token cho JavaScript của web. Gateway kiểm tra `Origin`.
5. Sau khi server khởi động lại, Match còn khôi phục được thì chơi tiếp, không thì `CANCELLED`, không tính thua.
6. Luật đấu là hàm thuần trong `packages/shared`, dùng lại luật Ghép chữ hiện có.

## Hệ quả
- Phụ thuộc mới: `@nestjs/websockets`, `@nestjs/platform-socket.io` (API), `socket.io-client` (web, app).
- Ghép chữ một người đang gửi cả đáp án (`word`) xuống client. **Bản đấu không được dùng lại kiểu dữ liệu này**: cần kiểu riêng chỉ có nghĩa, ô trống và khay chữ.
- Throttler và guard HTTP không tự áp dụng cho sự kiện WebSocket; phải làm riêng giới hạn tần suất và kiểm tra quyền.
- Chỉ chạy được một instance. Muốn mở rộng phải thêm Redis adapter và chuyển đồng hồ ra ngoài bộ nhớ.
- Nên tránh deploy lúc đông người chơi.
- Cần build app mới để phát hành.

## Cách đảo ngược
Tắt cờ tính năng, gỡ gateway và ba phụ thuộc. Ghép chữ một người không đổi. Bảng Room và Match giữ lại hoặc xóa bằng migration riêng.
