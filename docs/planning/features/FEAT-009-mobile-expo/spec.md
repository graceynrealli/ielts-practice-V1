# FEAT-009: App mobile (Expo / React Native), chạy song song với web

Trạng thái: đề xuất. Giai đoạn: MVP (grace chốt làm song song với web, 2026-12-11). Phát hành lên App Store / Google Play **không** nằm trong MVP (Q6).

## 1. Mục tiêu
Người học dùng được toàn bộ luồng MVP trên điện thoại: xem lộ trình, đọc bài, làm bài tập, đăng nhập Google, xem tiến độ. Điện thoại là thiết bị chính của người học (xem product brief mục 2).

## 2. Người dùng và quyền
Giống web: khách và người đã đăng nhập. Cùng tài khoản dùng được trên web và mobile, tiến độ đồng bộ.

## 3. Phạm vi
Trong phạm vi:
- App Expo (iOS và Android) trong `apps/mobile`, dùng lại `packages/shared` (kiểu, zod, hàm chấm, hàm gộp, hàm tính tiến độ, client API).
- Màn: Lộ trình (3 tab, 6 trình độ), đọc bài, luyện tập (7 loại gồm `tap`), kết quả, Của tôi, đăng nhập.
- Lưu cục bộ cho khách và hàng đợi gửi lại; token ở kho an toàn.
- Nút loa phát âm câu ví dụ tiếng Anh (web cũng có).
- Tài liệu chạy thử và cấu hình bản build thử nghiệm.

Ngoài phạm vi (MVP):
- Phát hành lên App Store / Google Play, ảnh cửa hàng, mô tả, xét duyệt.
- Xóa tài khoản trong app và xuất dữ liệu (**bắt buộc trước khi lên store**; lập kế hoạch khi grace quyết định phát hành).
- Thông báo đẩy, liên kết sâu, widget.
- Chế độ tối, tối ưu cho máy tính bảng.
- Chế độ ngoại tuyến đầy đủ (chỉ có bản "nên có" ở AC8).

## 4. Tiêu chí chấp nhận
**Chạy và điều hướng**
- AC1: App chạy trên iOS (simulator hoặc máy thật) và Android (emulator hoặc máy thật), mở vào màn Lộ trình.
- AC2: Hai tab dưới cùng: "Lộ trình" và "Của tôi". Từ Lộ trình vào bài học rồi luyện tập rồi kết quả, quay lại được bằng cử chỉ/nút hệ điều hành.
- AC3: Toàn bộ chữ giao diện bằng tiếng Việt (nội dung bài giữ như dữ liệu).

**Lộ trình và đọc bài**
- AC4: Lộ trình có 3 tab IELTS / CEFR / Ngữ pháp, đủ 6 trình độ, huy hiệu tiến độ, "x/y", nút "Học tiếp" (FEAT-008 AC5, AC6; FEAT-007 AC3, AC6).
- AC5: Đọc bài hiển thị đúng 4 loại khối (`text`, `table`, `example`, `tip`); `**đậm**` hiển thị đậm; bảng rộng cuộn ngang được, không cắt chữ.

**Luyện tập**
- AC6: Luyện tập đúng quy tắc FEAT-004 (AC2 đến AC17) cho 7 loại (`choice`, `fill`, `fix`, `order`, `translate`, `open`, `tap`), dùng chung hàm chấm trong `packages/shared`.
- AC7: Bàn phím ảo không che ô nhập và nút "Kiểm tra" ("Kiểm tra" luôn thấy được khi đang gõ).

**Đăng nhập**
- AC8: Đăng nhập Google theo FEAT-005 (AC1 đến AC6, AC10 đến AC14) với token lưu bằng `expo-secure-store` (AC9 của FEAT-005). Không để token trong AsyncStorage.

**Của tôi**
- AC9: Màn Của tôi theo FEAT-007 (AC1 đến AC8) cho cả khách và người đã đăng nhập.

**Chất lượng**
- AC10: Vùng chạm tối thiểu 44 x 44 điểm; tương phản chữ đủ rõ; phản hồi đúng/sai không chỉ bằng màu; đọc được bằng VoiceOver/TalkBack (nhãn truy cập cho nút và ô nhập).
- AC11: Chữ phóng to theo cài đặt hệ thống tới 200% không làm vỡ bố cục (nội dung cuộn được).
- AC12: Dùng được trên màn hình nhỏ (iPhone SE, Android 360 dp) và có tai thỏ/thanh điều hướng (safe area).
- AC13: Địa chỉ API đọc từ `EXPO_PUBLIC_API_URL`; app bundle không chứa bí mật (chỉ client id Google công khai).
- AC14: Có `docs/setup-mobile.md` hướng dẫn chạy thử từ máy trắng (Expo Go hoặc bản dev) và cấu hình bản build thử nghiệm (`eas.json`, profile `preview`).

**Nên có**
- AC15: Nút loa cạnh câu ví dụ tiếng Anh phát âm bằng `expo-speech` (web: Web Speech API); ẩn nếu thiết bị không hỗ trợ.
- AC16: Bài đã mở (tối đa 20 bài gần nhất) được lưu để đọc và làm khi mất mạng; kết quả xếp hàng gửi sau (theo FEAT-004 AC16). Khóa lưu theo `id` và `version` của bài để không dùng bản cũ.

## 5. Trạng thái màn hình
Dùng chung bảng trạng thái của FEAT-004, 005, 007, 008. Thêm cho mobile:
| Trạng thái | Hiển thị |
|---|---|
| Mất mạng, bài chưa lưu | "Cần mạng để mở bài này." + "Thử lại" |
| Mất mạng, bài đã lưu (AC16) | Mở bình thường, dải nhỏ "Đang ngoại tuyến" |
| Cấp quyền, hủy đăng nhập Google | Quay về trạng thái khách (FEAT-005 AC3) |

## 6. Bên bị ảnh hưởng
| Nơi | Thay đổi |
|---|---|
| apps/mobile | Toàn bộ app |
| packages/shared | Client API dùng chung (`client.ts`); xuất bản dạng dùng được với Metro |
| apps/api | Không đổi; phải đã có hợp đồng 004/005/007 |
| apps/web | Thêm nút loa (T009-10) |
| CI | Chạy typecheck, lint, test cho mobile |
| Cấu hình | grace: tài khoản Expo; client OAuth Android/iOS (T005-6) |

## 7. Câu hỏi mở
- Q6 (brief): chưa phát hành store. Khi nào phát hành? Cần Apple Developer (99 USD/năm), Google Play (25 USD), trang chính sách riêng tư công khai, xóa tài khoản trong app.
- **Đăng nhập Google trong Expo Go** có hạn chế (client Android/iOS cần bản build riêng có package/bundle id). Việc T009-1 phải kiểm bằng tài liệu hiện hành và thử thật; nếu cần "development build" thì ghi vào ADR 0002 và `docs/setup-mobile.md`. Đây là câu hỏi kỹ thuật, không cần grace quyết, trừ khi nó buộc phải có tài khoản trả phí.
- Tên app và bundle id (`com.example.ielts` chỉ là ví dụ ở `docs/setup-google-oauth.md`): grace đặt tên chính thức trước khi tạo client OAuth Android/iOS.
