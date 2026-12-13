# FEAT-015 bổ sung: admin cấu hình âm thanh và lời cổ vũ

Yêu cầu của grace (2026-12-13): âm thanh và các màn/thông điệp cổ vũ khi trả lời đúng (và lúc ăn mừng khác) phải do admin cấu hình được, không hard-code. Làm tương tự `/admin/xp` của FEAT-014.

## 1. Cái gì cấu hình được

Mỗi **sự kiện** trong `SOUND_EVENTS` (tap, correct, wrong, timeout, combo5, combo10, levelPass, levelFail, perfect) có một dòng cấu hình:

| Trường | Ý nghĩa |
|---|---|
| `soundEnabled` | Bật/tắt âm của sự kiện này cho mọi người dùng |
| `soundFile` | Tệp âm do admin tải lên; trống = dùng âm mặc định đi kèm app |
| `cheerEnabled` | Bật/tắt thông điệp cổ vũ của sự kiện |
| `cheerMessages` | Danh sách câu cổ vũ tiếng Việt (1 đến 10 câu, mỗi câu ≤ 60 ký tự), app chọn ngẫu nhiên, không lặp liền nhau |
| `cheerImage` | Hình Mầm chọn từ bộ có sẵn (vui, nhảy, ngầu, buồn...); chưa cho tải hình lên |

Sự kiện có thông điệp cổ vũ mặc định: correct ("Chính xác!", "Tuyệt!"), combo5, combo10, levelPass, perfect, levelFail ("Cố lên, thử lại nhé"). tap và timeout chỉ có âm.

Cài đặt cá nhân (bật/tắt, âm lượng) của người dùng vẫn là lớp trên cùng: admin tắt thì người dùng không thể bật lại; admin bật thì người dùng vẫn tắt được.

## 2. Thiết kế

- **Bảng** `experience_config`: một dòng JSON có `rowVersion`, `updatedBy`, `updatedAt`, y như `xp_config` (khóa lạc quan, 409 khi lệch phiên bản, 200 không đổi khi không thay gì).
- **Tệp âm**: lưu trong DB (cột bytea), tối đa 100 KB, chỉ mp3/ogg/wav, kiểm tra đúng định dạng và độ dài ≤ 5 giây. Lý do: Render Free và Vercel không có ổ đĩa bền; âm của app chỉ vài KB nên DB đủ. Phục vụ qua `GET /sounds/:event` có `ETag` và cache dài; đổi tệp thì đổi ETag.
- **Đọc cấu hình** (client): `GET /config/experience` cho người đã đăng nhập, trả danh sách sự kiện với `soundUrl` (hoặc null = mặc định), cờ và câu cổ vũ. Web và mobile tải một lần khi mở app và cache; mất mạng thì dùng mặc định trong `packages/shared`.
- **Ghi cấu hình**: `GET/PUT /admin/experience-config`, quyền mới `experience.manage` (gán cho admin như `xp.manage`), mỗi lần đổi ghi một dòng audit `experience.config.update` (giá trị cũ và mới, không ghi nhị phân).
- **Trang** `/admin/experience`: bảng theo sự kiện, mỗi dòng có công tắc, nút nghe thử, tải tệp lên/đặt lại mặc định, ô sửa câu cổ vũ, chọn hình, xem trước thẻ cổ vũ. Có nút "Đặt lại mặc định" cho cả trang.
- **Client** (web và mobile): `playSound(event)` lấy URL từ cấu hình nếu có, không thì tệp bundle. `CheerBanner` hiện thông điệp khi sự kiện có `cheerEnabled`; tôn trọng `motion off`.
- **Không có thay đổi cho PR #66 và #67**: chúng giữ giá trị mặc định đang hard-code trong `packages/shared`, đúng làm "giá trị mặc định" cho cấu hình. Phần đọc cấu hình từ admin vào sau khi có hợp đồng API.

## 3. Cần grace quyết

- **Q16 Tải tệp âm hay chọn từ thư viện có sẵn?** Đề xuất: tải lên (lưu DB, ≤ 100 KB). Chọn thư viện thì an toàn hơn nhưng admin không đổi được âm riêng.
- **Q17 Hình cổ vũ**: đề xuất chỉ chọn trong bộ Mầm có sẵn, chưa cho tải hình lên (tránh lưu ảnh lớn).
- **Q18 Ai sửa được**: đề xuất cùng nhóm admin đang có quyền `xp.manage`.

## 4. Việc

| Mã | Nơi | Nhánh | Việc | Phụ thuộc | Cỡ |
|---|---|---|---|---|---|
| T015-17 | tech-lead | `docs/feat-015-t17-experience-contract` | Hợp đồng API cho `/config/experience`, `/sounds/:event`, `/admin/experience-config` | grace chốt Q16 đến Q18 | M |
| T015-18 | shared + api | `feature/feat-015-t18-experience-api` | Migration `experience_config`, service như `XpConfigService`, tải/phục vụ tệp âm, quyền, audit, test | T015-17 | L |
| T015-19 | web | `feature/feat-015-t19-admin-experience` | Trang `/admin/experience` | T015-18 | L |
| T015-20 | web | `feature/feat-015-t20-web-use-config` | `playSound` và `CheerBanner` đọc cấu hình | T015-18, T015-6 | M |
| T015-21 | mobile | `feature/feat-015-t21-mobile-use-config` | Như trên cho mobile | T015-18, T015-7 | M |

## 5. Tiêu chí chấp nhận
- AC18: admin đổi tệp âm của một sự kiện, người dùng nghe âm mới sau khi tải lại app, không cần phát hành bản mới.
- AC19: admin tắt một sự kiện thì không còn phát âm/hiện cổ vũ dù người dùng bật âm.
- AC20: admin sửa câu cổ vũ thì câu mới xuất hiện; danh sách trống bị từ chối với lỗi từng trường.
- AC21: tệp quá 100 KB, sai định dạng hoặc dài hơn 5 giây bị từ chối, không lưu.
- AC22: hai admin sửa cùng lúc: người lưu sau nhận 409 kèm bản mới.
- AC23: mất mạng hoặc API lỗi thì app dùng âm và câu mặc định, không báo lỗi.
- AC24: mỗi lần lưu có một dòng audit.
