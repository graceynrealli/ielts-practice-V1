# Yêu cầu: game "Bắn chữ" (bắn bóng từ vựng)

## Nguyên văn lời grace (theo thứ tự)
- "thật ra nó bị basic quá. Tôi có 1 vài góp ý như sau: quá basic; số lượng từ quá ít, phần này tôi muốn tính theo thời gian; Xem tham khảo game bắn bóng. Nghiên cứu và cập nhât artifact"
- "sửa lại UI cho nó đẹp hơn nhé"
- "viết spec và tasks.md cho game bắn chữ. Tôi thây ok rồi đó"
- Hỏi "nền tảng nào?": "Web và mobile".

## Đã chốt
- Làm game **Bắn chữ** theo bản mock: https://claude.ai/artifact/4tvh2EFsXr2HnJHohAMrEP (màn "A. Bắn chữ"). grace đã xem và nói "ok".
- Làm cho **web và mobile**.
- Chỉ làm Bắn chữ. Màn "Từ rơi" trong mock **không** nằm trong yêu cầu này.
- Đây là game thứ tư, cạnh Lật thẻ, Ghép chữ, Tìm từ của FEAT-019 (đã có trên web, API `games/rounds`, kho `vocab_items`).

## Luật chơi theo mock (mã tham chiếu: `mock/ban-chu.js`, ảnh: `mock/*.png`)
Ảnh chụp từ bản dựng thử ở khung 390x844. `mock/ban-chu.js` là mã nháp, không phải mã sản phẩm.
- Đạn mang **nghĩa tiếng Việt**; bóng trên bảng mang **từ tiếng Anh**. Kéo để ngắm, thả để bắn; đạn bật tường; có đường chấm ngắm; góc từ 12 đến 168 độ.
- Bảng lưới so le: hàng 6 và 5 bóng; ván mở đầu 5 hàng; 4 màu; mỗi từ chỉ xuất hiện một lần trên bảng.
- Nghĩa trên đạn luôn là từ mà người chơi **bắn tới được** (không bị khuất hết).
- Trúng đúng: nổ bóng đó và các bóng cùng màu dính liền; bóng không còn nối lên trần thì rơi.
- Trượt: đạn thành bóng đá (không có chữ), báo "nghĩa = từ", khoanh bóng đúng khoảng 1,4 giây. Trượt 3 lần: trần dồn xuống một hàng.
- Bảng còn ít hơn 4 hàng thì nạp thêm hàng. Bóng quá 9 hàng (chạm vạch): bỏ các hàng dưới, trừ 10 giây. Chỉ còn bóng đá ở chỗ bắn tới được thì đá vỡ.
- Điểm: (10 x số bóng nổ + 20 x số bóng rơi) x hệ số; hệ số = min(5, 1 + floor(chuỗi/2)). Dọn sạch bảng +500. Rơi từ 3 bóng: +3 giây. Đúng 4 lần liền: viên kế là bóng nổ (xoá mọi bóng trong bán kính khoảng 2 ô).
- Nút "Đổi" để đổi sang nghĩa kế tiếp, không mất giờ.
- Thời lượng chọn 60, 90 (mặc định) hoặc 120 giây. Đồng hồ đỏ khi còn 10 giây.
- Màn kết thúc: điểm, số phát đúng/tổng, chuỗi dài nhất, tối đa 6 từ cần ôn, "Chơi lại".
- Giao diện theo token của web (xanh lá, vàng, trời, đỏ; Nunito; nút nổi khối) và mascot Mầm đổi mặt: vui, rất vui khi đúng, buồn khi trượt, sốt ruột khi sắp hết giờ.
- Tôn trọng giảm chuyển động.

## Kế thừa từ FEAT-019 (đã được grace duyệt, xem spec FEAT-019 mục 11)
Cần đăng nhập; chỉ từ `published`; chọn từ theo cấp người học; server nhớ từ gần đây; XP do server tính, **trần 20 XP mỗi ngày dùng chung cho mọi game**; ván bỏ dở không có XP; gửi lại kết quả không cộng trùng; chỉ từ 3 đến 12 chữ cái a-z.

## Nghiên cứu kỹ thuật đã có
`../FEAT-019-tro-choi/canvas-research.md` và `engine-research.md`: không dùng game engine; canvas chỉ cho hiệu ứng (hạt, nổ); chữ và vùng chạm giữ là DOM (web) và View (mobile); mobile dùng Skia 2.14.0 + Reanimated 4.7.1 (+ worklets 0.13.x), web dùng canvas 2D thuần. Đã thử hạt Skia trên một iPhone (khoảng 121 FPS); **chưa thử Android** (grace chỉ có máy iOS).

## Đề xuất của người soạn, grace CHƯA chốt
- XP của Bắn chữ: 1 XP mỗi từ bắn đúng, nằm trong trần 20 XP/ngày.
- Game cần nhiều từ trong một ván (60 đến 120 giây) nên server chia một lô từ lớn khi bắt đầu; kho hiện khoảng 210 từ A1 và A2, trong khi mỗi người chỉ được nhớ 30 từ gần nhất.
- Phần chưa có trong mock: âm thanh, thoát giữa ván, tạm dừng khi ứng dụng ra nền, bàn phím trên web, trình đọc màn hình.

## grace chốt sau khi xem câu hỏi của spec
Phần này **thay thế** mục "Đề xuất của người soạn, grace CHƯA chốt" ở trên.
- XP: **trần riêng mỗi ván** (phương án được chọn: tối đa 8 XP một ván, vẫn nằm trong trần 20 XP/ngày chung).
- Trợ năng: **vừa phải** (ký hiệu theo màu bóng, bàn phím trên web, giảm chuyển động; trình đọc màn hình để việc sau).
- Phát hành: **iOS và web trước**; Android chỉ sau khi thử trên máy thật.
- Nguyên văn: "tất cả phần game này, sẽ dựng ra moddule riêng ( có thể sẽ là 2 module cho app và web) để sau này tôi sửa ở 1 chỗ thôi. Cìn tôi đồng ý các đê xuất".

## grace làm rõ phạm vi module
- Nguyên văn: "tất cả phần game này, có nghĩ game bắn bóng và các game khác như ghép hình, ...."
- Hiểu là: module riêng cho **toàn bộ phần game** (Bắn chữ, Lật thẻ, Ghép chữ, Tìm từ và game thêm sau), không chỉ Bắn chữ. Web và mobile có thể là hai module.
- Không hiểu là yêu cầu làm thêm game mới, hay đưa ba game cũ lên mobile, trong đợt này.

## grace trả lời câu hỏi của tasks
- Phát hành iOS: **TestFlight trước**. (Chưa trả lời đã có tài khoản Apple Developer hay chưa.)
- Sửa nghĩa từ vựng trong DB đang chạy: **đồng ý** lệnh tự cập nhật (từ tự soạn, chưa ai duyệt).
- Từ của ván bỏ dở không được tính "đã gặp": **đồng ý**.

## grace bổ sung về iOS
- Nguyên văn: "chưa có tài khoản Apple Developer,. Tôi có rồi, nhưng tạm thời tôi sẽ thử qua expo go trước nhé. Tuy nhiên hãy tạo 1 doc để hương dẫn tôi đẩy lên test flight"
- Đợt này thử bằng **Expo Go**; việc phát hành TestFlight (T23) để sau. Hướng dẫn: `docs/testflight.md`.
