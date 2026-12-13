# FEAT-015: Research Duolingo

Ngày: 2026-12-13. Mục đích: làm web (và mobile) IELTS Practice giống Duolingo nhất có thể, theo góp ý của grace: (1) phải đăng nhập mới vào Home, (2) có hiệu ứng âm thanh và menu cài đặt để bật/tắt.

## Giới hạn của bản research này (đọc trước)
- Không mở được app Duolingo thật. Nguồn: Help Center của Duolingo, bài phân tích onboarding (Screenrove, Marvlous), phân tích cơ chế (Deconstructor of Fun), trang portfolio của người làm âm thanh cho Duolingo (Ambrose Yu), blog Duolingo, diễn đàn/Reddit.
- Mỗi mục ghi mức chắc chắn: **[chắc]** có nguồn chính thức hoặc nhiều nguồn khớp; **[khá chắc]** một nguồn đáng tin; **[chưa chắc]** suy ra từ diễn đàn, cần grace tự mở Duolingo đối chiếu.
- Duolingo đổi giao diện liên tục. Đây là ảnh chụp tại thời điểm viết, dùng để định hướng chứ không phải đặc tả để sao chép từng điểm ảnh.
- Không sao chép tài sản của Duolingo (âm thanh, linh vật Duo, hình ảnh): có bản quyền. Chỉ lấy ý tưởng luồng và cách phản hồi.

## 1. Onboarding và đăng nhập
- **Màn welcome** (app): linh vật, tên app, câu "học miễn phí", hai nút: "Bắt đầu" (Get Started) và "Tôi đã có tài khoản" (I already have an account). [chắc] (Marvlous, Adalo)
- **Hỏi trước, tạo tài khoản sau.** Người dùng mới đi qua: chọn khóa học, nghe về app từ đâu, lý do học, trình độ hiện tại, mục tiêu hằng ngày (5/10/15/20 phút), bắt đầu từ đâu. Sau đó **học thử một bài**, rồi mới hiện "Tạo hồ sơ để lưu tiến độ" (nút "Tạo hồ sơ" và "Để sau"). Ô đăng ký đầu tiên xuất hiện ở màn thứ 10 của luồng web. [chắc] (Screenrove)
- **Người đã có tài khoản** bấm "Tôi đã có tài khoản" và đăng nhập thẳng (email, Google, Apple, Facebook). [chắc]
- Hệ quả cho ta: Duolingo **cho khách học thử một bài** rồi mới chặn. Grace muốn chặn chặt hơn (chưa đăng nhập chỉ thấy màn chờ). Đây là điểm cần grace chốt (xem spec, Q1).

## 2. Home dạng đường đi (Learning Path)
- Một con đường dọc gồm các "nút" tròn nối nhau theo từng Unit; bài hiện tại có nhãn "BẮT ĐẦU" nhấp nháy, bài khóa màu xám, bài xong màu vàng/có vương miện theo cấp độ thành thạo. Tiêu đề từng Unit có màu riêng và nút "Hướng dẫn". [chắc]
- Thanh trên cùng: cờ khóa học, streak (ngọn lửa + số), gems, tim. Thanh dưới (mobile) / thanh bên (web): Học, Luyện tập, Bảng xếp hạng, Nhiệm vụ, Cửa hàng, Hồ sơ. [chắc]
- Luyện tập nhiều loại bài (nghe, nói, ghép từ, chọn đáp án) trong một phiên ~10 câu có thanh tiến độ ở trên, nút Kiểm tra / Tiếp tục ở dưới, panel xanh (đúng) hoặc đỏ (sai) trượt lên từ dưới kèm lời khen hoặc đáp án đúng. [chắc]

## 3. Âm thanh: khi nào phát
Nguồn chính: portfolio của người thiết kế âm thanh Duolingo (Ambrose Yu) và Help Center. [khá chắc về danh sách, chưa chắc về mốc kích hoạt chính xác]

| Khoảnh khắc | Âm thanh | Ghi chú |
|---|---|---|
| Mở app | Âm "app opener" ngắn | Âm được nghe nhiều nhất |
| Trả lời đúng | Âm "ding" ngắn, vui | Âm biểu tượng nhất; nhiều biến thể |
| Trả lời sai | Âm trầm ngắn, không gắt | Không phạt, không kéo dài |
| 5 câu đúng liên tiếp | Âm "combo x5" (họ tia chớp) | Tăng dần |
| 10 câu đúng liên tiếp | Âm "combo x10" | Cùng họ, mạnh hơn |
| Bài hoàn hảo (không sai câu nào) | Âm "perfect lesson" | Đỉnh của họ combo |
| Kết thúc bài | Âm tổng kết XP / "session end stats" | Phát khi màn kết quả hiện |
| Tăng streak | Âm streak classic; mốc lớn dùng âm riêng (milestone) | Màn tăng streak toàn màn hình |
| Bảng xếp hạng, mở khóa, rã đông streak... | Âm riêng cho từng cơ chế | Ngoài phạm vi của ta |

Nguyên tắc rút ra: (a) âm ngắn, dưới ~1 giây; (b) một "họ" âm cùng chất liệu, phần thưởng càng hiếm càng lớn; (c) âm nghe nhiều phải không gây mệt, nên âm đúng/sai mỗi câu rất nhẹ; (d) âm đúng/sai phát **ngay khi bấm Kiểm tra**, trước khi panel trượt lên.

## 4. Menu cài đặt âm thanh và hiệu ứng
- Vào bằng Hồ sơ rồi biểu tượng bánh răng (mobile), hoặc Cài đặt trên web. [chắc] (blog Duolingo)
- Các công tắc liên quan: **Hiệu ứng âm thanh** (Sound effects), **Hiệu ứng chuyển động / hoạt ảnh** (Animations; tắt thì bài nghe có thể không chạy), **Bài nghe** và **Bài nói** (tắt từng loại, dành cho môi trường ồn hoặc khiếm thính), **Tin nhắn động viên** (Motivational messages), **Nhắc học** (thông báo). Cũ hơn: Speaker, Voice Auto Play, Sound Effects. [khá chắc về tên nhãn; chưa chắc về thứ tự và nhãn tiếng Anh đúng hiện nay]
- Mặc định bật âm thanh. Tắt âm thanh không ảnh hưởng đến các nhắc nhở hay giọng đọc từ vựng. Cài đặt lưu theo tài khoản và đồng bộ giữa các thiết bị [chưa chắc].
- Duolingo **không** có thanh âm lượng riêng cho hiệu ứng trong app; người dùng chỉ bật/tắt. (Có tiện ích bên thứ ba chỉnh âm lượng, nên đây là khoảng trống của họ.) [khá chắc]

## 5. Streak, XP, tim, ăn mừng
- **Streak**: số ngày liên tiếp có làm ít nhất một bài, tính đến nửa đêm. Ngọn lửa cam trên thanh trên cùng. Bài đầu tiên của ngày kết thúc bằng **màn tăng streak toàn màn hình** (ngọn lửa lớn, số nhảy lên, tuần với dấu tích các ngày). [chắc] (Help Center, Deconstructor of Fun)
- **Streak freeze**: mua trước bằng gems để giữ streak khi bỏ một ngày; có "Earn Back" khôi phục trong vài ngày sau khi mất. **Perfect Streak**: tuần có hợp quang vàng. Mốc streak (7, 14, 30...) có màn riêng. [chắc]
- **XP**: nhận sau mỗi bài; hiện ở màn tổng kết cùng độ chính xác và thời gian. XP quyết định hạng trong league tuần. [chắc]
- **Tim (hearts)**: 5 tim; sai một câu mất một tim; hết tim thì phải luyện tập để kiếm lại, chờ hồi (~5 giờ/tim), hoặc trả gems/Super. Đã bị người dùng chê là gây nản. [chắc về cơ chế; ý kiến chê từ diễn đàn]
- **Ăn mừng**: pháo giấy và linh vật nhảy khi xong bài, lời khen ngẫu nhiên trên panel đúng ("Tuyệt vời!", "Chuẩn!"), thanh tiến độ bài đổi màu/nhấp nháy khi đúng liên tiếp. [chắc]
- **Hiện đã có ở ta**: streak, XP (FEAT-014), pháo giấy, linh vật, đếm ngược theo câu, panel đúng/sai. **Chưa có**: tim, gems/cửa hàng, league, nhiệm vụ, màn tăng streak, mục tiêu hằng ngày.

## Nguồn
- Help Center: What is a streak? https://www.duolingo.com/help/what-is-a-streak
- Screenrove, Duolingo onboarding https://screenrove.com/blog/duolingo-onboarding-flow
- Marvlous, Duolingo App Design https://www.marvlous.com/ios/duolingo
- Deconstructor of Fun, Duolingo streaks https://duolingo.deconstructoroffun.com/mechanics/streaks
- Ambrose Yu, Duolingo core product sounds https://ambroseyu.com/work/duolingo-core-product-sounds
- Blog Duolingo, Duolingo 101 https://blog.duolingo.com/duolingo-101-how-to-learn-a-language-on-duolingo/
- Duolingo Wiki (Hearts) https://duolingo.fandom.com/wiki/Hearts; Reddit r/duolingo (cài đặt âm thanh, tim)

## 6. Cơ chế điểm và giữ chân (bổ sung 2026-12-13)
Mức chắc chắn như trên. Con số cụ thể (XP mỗi bài, ngưỡng league) Duolingo đổi thường xuyên và nhiều nguồn là diễn đàn, nên dùng làm **thứ tự độ lớn**, không sao chép.

- **XP mỗi bài**: hoàn thành một bài cho khoảng 10 XP cơ bản; thêm thưởng "combo" (trả lời đúng liên tiếp) và thưởng bài khó, nên thường 10 đến 20 XP, tối đa khoảng 30 với XP boost. [khá chắc: Duolingo Wiki, duoplanet] **XP lặp lại được**: làm lại bài hay luyện tập vẫn có XP. Đó là lý do XP chảy đều mỗi ngày. [chắc]
- **Mục tiêu hằng ngày (Daily goal)**: người dùng chọn lúc onboarding một mức XP/ngày: Nhẹ nhàng (Casual) khoảng 10 XP, Đều đặn (Regular) 20, Nghiêm túc (Serious) 30, Dốc sức (Intense) 50. Có vòng tiến độ ở thanh trên, đạt mục tiêu thì có ăn mừng. Streak và mục tiêu là hai thứ riêng: streak chỉ cần một bài mỗi ngày. [khá chắc về tên và số; chưa chắc ngưỡng chính xác hiện nay]
- **Streak**: xem mục 5. Thêm: mốc 7, 14, 30, 50, 100... có màn riêng và được tặng thêm streak freeze; "Earn Back" khôi phục streak vừa mất trong vài ngày. [chắc]
- **Combo trong bài**: đúng liên tiếp 5 hoặc 10 câu thì có âm và hiệu ứng riêng, cộng một ít XP cuối bài. [khá chắc]
- **Tổng kết cuối bài**: ba ô: XP nhận được, độ chính xác (%), thời gian; ở lần đầu trong ngày kèm streak và tiến độ mục tiêu ngày. [chắc]
- **League (bảng xếp hạng tuần)**: nhóm khoảng 30 người ngẫu nhiên cùng hạng, xếp theo XP trong tuần; cuối tuần (thứ Hai) nhóm đầu lên hạng, nhóm cuối xuống hạng; 10 hạng từ Bronze đến Diamond; cần hồ sơ công khai và đã làm ít nhất vài chục bài; top 3 nhận gems. Nhóm nhỏ và hạng ngang nhau để "thắng được", có thể xuống hạng nên phải học đều. [chắc về cơ chế chung; tên hạng và số người lên/xuống khác nhau giữa nguồn]
- **Quests (nhiệm vụ ngày)**: 3 nhiệm vụ mỗi ngày (kiếm X XP, làm Y bài, ...), thưởng rương và gems; có nhiệm vụ cùng bạn bè. [khá chắc]
- **Gems (đá quý)**: kiếm từ bài, nhiệm vụ, league; **tiêu** ở Cửa hàng cho streak freeze, hồi tim, trang phục... Gems chỉ có ý nghĩa khi có chỗ tiêu. [chắc]
- **Tim**: xem mục 5. Giá trị thiết kế của tim là "mất mát" khiến mỗi câu quan trọng; app ta đã có mất mát này theo cách khác (đạt khi đúng 100%).
- **Nhận xét nghiên cứu**: các cơ chế xã hội (league, bạn bè) và kinh tế (gems, cửa hàng) cần đủ người dùng và đủ thứ để chi tiêu; streak, mục tiêu ngày, tổng kết và ăn mừng thì không phụ thuộc quy mô. [phân tích của tôi]

### Nguồn bổ sung
- Help Center: What are leaderboards and leagues? https://www.duolingo.com/help/leaderboards-and-league
- Duolingo Wiki: League, Quests, Combo bonus; Deconstructor of Fun: Leagues https://duolingo.deconstructoroffun.com/mechanics/leagues
- duoplanet: Duolingo XP Boost https://duoplanet.com/duolingo-xp-boost-everything-you-need-to-know/
