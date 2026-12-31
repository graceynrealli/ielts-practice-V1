# FEAT-036 · Trang chủ và menu mới (web + app)

Trạng thái: design đã được duyệt bằng bản vẽ (31/12/2026), chờ duyệt tài liệu này.
Bản vẽ: https://claude.ai/artifact/Un6c72PSqDcwupjptPuw5f
Phạm vi: `apps/web`, `apps/mobile`. Không đổi API, nên không có `api-contract.yaml`.

## Vì sao
- Menu hiện tại xấu (ý của grace).
- Chưa có Trang chủ: mở ra là lộ trình, người mới phải tự tìm bài. Trang chủ cho bấm một nút là học.

## Cách làm đã cân nhắc
| Cách | Được | Mất |
|---|---|---|
| **A. Trang chủ mới, dùng lại dữ liệu và quy tắc "Học tiếp" (chọn)** | Đúng yêu cầu, không đổi API | Thêm một mục menu |
| B. Gắn thẻ chào lên đầu trang Lộ trình | Ít việc nhất | Không có trang Home riêng |
| C. API gộp dữ liệu cho Trang chủ | Ít lượt gọi hơn | Thêm API khi chưa có bằng chứng bị chậm |

## Menu
4 mục: Trang chủ, Lộ trình, Game, Của tôi. Có icon và chữ, mục đang chọn có nền xanh nhạt.

| Nơi | Cách hiện |
|---|---|
| App | Thanh nổi bo tròn ở đáy, thay thanh tab hiện tại |
| Web dưới 640px | Thanh nổi như app, chỉ ở Trang chủ, Lộ trình, Game, Của tôi (và các trang con `/me/*`). Ẩn ở bài học, luyện tập, ván game để không đè nút ở đáy. Header không còn hàng menu |
| Web từ 640px | Menu viên thuốc ở header, thêm icon và mục Trang chủ. "Quản trị" giữ như cũ |

## Trang chủ
Từ trên xuống: lời chào kèm tên, chuỗi ngày; khung linh vật Mầm kèm XP; thẻ "Học tiếp"; "Luyện thêm" gồm Phát âm và Game.

- Thẻ "Học tiếp" theo đúng quy tắc FEAT-033 (`continueItems`): mục gần nhất có nút, tối đa một mục phụ, gồm cả ngữ pháp và từ vựng.
- Chuỗi ngày bằng 0 thì ẩn chip (như hiện nay). Không hiện số XP thưởng trên thẻ.
- Web từ 640px: khung linh vật và thẻ "Học tiếp" chia hai cột.
- Khách (chỉ app): vẫn vào được, lời chào "Chào bạn mới", có dòng mời đăng nhập. Web giữ nguyên: chưa đăng nhập thì vào `/welcome`.

## Đường dẫn
| Nơi | Trước | Sau |
|---|---|---|
| Web `/` | chuyển sang `/roadmap` | là Trang chủ |
| Web sau đăng nhập, bấm logo | `/roadmap` | `/` |
| App tab đầu | Lộ trình | Trang chủ; Lộ trình chuyển sang tab thứ hai |
| "Về lộ trình" và các nút quay về sau bài học (app, web) | về lộ trình | vẫn về lộ trình |

## Lỗi và đang tải
Từng khối tải riêng. Không tải được lộ trình: thẻ "Học tiếp" báo lỗi và có nút thử lại, phần còn lại vẫn dùng được. Không tải được từ vựng: chỉ thiếu mục từ vựng.

## Ngoài phạm vi
Bạn học, thông báo (chuông), ôn thẻ đến hạn; đổi nội dung trang Lộ trình, Game, Của tôi (thẻ "Học tiếp" ở Của tôi giữ nguyên).

## Để người làm quyết
Icon cụ thể, khoảng cách, cách tách component dùng chung.

## Tiêu chí chấp nhận
- AC1: Web và app có Trang chủ đúng thứ tự khối như trên; mở app hoặc vào `/` khi đã đăng nhập là thấy.
- AC2: Đang dở cả ngữ pháp và từ vựng thì thẻ hiện cả hai, mục gần nhất có nút; nút mở đúng bài.
- AC3: Chưa học gì thì nút "Bắt đầu học"; học hết thì báo đã học hết.
- AC4: Menu 4 mục ở cả ba cách hiện, đúng mục đang chọn, mỗi mục cao từ 44px, chữ không xuống dòng ở 320px.
- AC5: Thanh đáy trên web và app không che nội dung cuối trang hay nút ở đáy.
- AC6: Khách trên app dùng được Trang chủ; web chưa đăng nhập vẫn vào `/welcome`.
- AC7: Học xong một bài trên app, nút quay về vẫn đưa tới Lộ trình.
- AC8: Không tràn ngang ở 440, 390, 360, 320px.
