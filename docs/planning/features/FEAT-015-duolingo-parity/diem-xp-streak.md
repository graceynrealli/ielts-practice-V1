# FEAT-015 (phần 2): Điểm, streak và giữ chân giống Duolingo

Bổ sung theo yêu cầu của grace (2026-12-13): "logic tính điểm, tích điểm, UI/UX giống Duolingo". Research: [research-duolingo.md](research-duolingo.md) mục 6. Chưa sửa code.

## 1. Hiện trạng của app (đã đọc code)
- **XP** (FEAT-014, đã merge): Dễ 10, Vừa 20, Khó 30, sửa ở `/admin/xp`. Chỉ cộng **một lần cho mỗi cặp (bài, mức), ở lần đầu đạt** (`packages/shared/src/xp.ts`, `awardGuestLevel`; AC42). Làm lại không cộng. "Làm lại câu sai" không cộng.
- **Đạt** = đúng 100% câu có chấm; hết giờ tính là sai (`practice.ts:94`). Không có tim; có đếm ngược theo câu.
- **Streak**: số ngày liên tiếp (giờ Việt Nam, UTC+7) có **ít nhất một lần làm bài**, kể cả chưa đạt; hôm nay chưa làm thì tính từ hôm qua (`progress.ts:61-94`). Không có freeze, không có mốc, chưa có màn tăng streak.
- Chip streak và XP ở đầu trang; trang "Của tôi" có tổng XP, streak. **Chưa có**: mục tiêu ngày, combo, tổng kết (độ chính xác, thời gian), league, gems, nhiệm vụ.

## 2. Phát hiện quan trọng nhất
**XP chỉ cộng một lần cho mỗi mức nên tổng XP có trần.** 14 bài x (10+20+30) = 840 XP, hết nội dung là hết XP. Duolingo thì XP chảy đều mỗi ngày vì làm lại vẫn có XP. Hệ quả: mục tiêu ngày, league hay "XP tuần này" đều **không chạy được** nếu giữ luật hiện tại, vì người học ôn lại bài hôm nay sẽ ra 0 XP. Đây là việc đầu tiên phải quyết (Q9).

## 3. So sánh và đề xuất

| Cơ chế | Duolingo | App hiện tại | Đề xuất | Lý do |
|---|---|---|---|---|
| XP lặp lại được | Có | Một lần mỗi (bài, mức) | **Bắt chước, bản nhẹ** (Q9) | Mở khóa mục tiêu ngày và XP tuần |
| Thưởng combo | Có, vài XP | Không | **Chỉ phần nghe/nhìn** (âm và hiệu ứng ở 5 và 10 đúng liền), không cộng XP | Đạt = đúng 100% nên combo đủ cuối bài luôn trọn; cộng XP sẽ trùng với "đạt" |
| Tổng kết cuối bài | XP, độ chính xác, thời gian | Điểm và XP | **Bắt chước** (3 ô: XP, Chính xác %, Thời gian) | Dễ, giống nhất, không đổi luật |
| Mục tiêu hằng ngày | 10/20/30/50 XP | Không | **Bắt chước** (Q10) | Tạo thói quen, vòng tiến độ ở đầu trang |
| Streak | Cần một bài/ngày | Một lần làm/ngày | **Giữ**, thêm màn tăng streak và mốc (Q11) | Đã gần đủ |
| Streak freeze | Mua bằng gems; tặng ở mốc | Không | **Bắt chước bản không gems** (Q12): tự có 1 freeze, kiếm thêm ở mốc 7 ngày, tối đa 2 | Không cần cửa hàng |
| Gems và cửa hàng | Có | Không | **Chưa làm** (Q13) | Chưa có thứ để chi |
| Tim | Có | Không | **Không làm** (đã nêu: nản người mới, đã có luật 100%) | Giữ quyết định ở Q5 |
| League (xếp hạng tuần) | 30 người, 10 hạng | Không | **Chưa làm** (Q14); thay bằng "XP tuần này so với tuần trước" ở Của tôi | Cần nhiều người dùng, hồ sơ công khai, vấn đề riêng tư |
| Nhiệm vụ ngày | 3 nhiệm vụ | Không | **Để sau** (Q15) | Dựa trên mục tiêu ngày; làm khi 1 đến 3 ổn |
| Âm thanh, ăn mừng | Có | Chưa âm; có pháo giấy | Theo plan chính | Spec mục 3 |

## 4. Thiết kế đề xuất (nếu grace đồng ý)

**XP lặp lại (Q9).** Lần đầu đạt một mức: XP theo cấu hình (10/20/30) như nay. Đạt lại mức đã đạt: **một phần** (đề xuất 25%, làm tròn xuống, tối thiểu 1; ví dụ 3/5/8) và có trần: tối đa 5 lần tính XP lặp cho mỗi (bài, mức) mỗi ngày để không cày vô hạn một bài. "Làm lại câu sai" vẫn 0 XP. Giá trị 25% và trần nằm trong cấu hình `/admin/xp` (thêm hai ô). Đổi luật này **sửa AC42/D8 của FEAT-014** nên cần hợp đồng API mới và một migration; client cũ vẫn chạy (chỉ nhận ít XP hơn mong đợi).

**Mục tiêu hằng ngày (Q10).** Bốn mức: Nhẹ nhàng 10 XP, Đều đặn 20 XP, Nghiêm túc 30 XP, Dốc sức 50 XP. Hỏi một lần sau lần đăng nhập đầu (màn chọn, có Mầm), đổi được ở Cài đặt. Vòng tròn tiến độ cạnh chip XP; đạt thì hiện ăn mừng nhỏ và có âm. XP trong ngày tính từ các lần làm trong ngày (giờ Việt Nam) cộng `xpAwarded`, nên **không cần bảng mới**; chỉ cần lưu mục tiêu của người dùng (một cột).

**Streak (Q11).** Đề xuất đổi điều kiện từ "có làm bài" thành "có một lần làm **hoàn chỉnh**" (không tính lần bỏ giữa chừng). Giữ giờ Việt Nam. Thêm màn tăng streak (mockup đã có) hiện ở lần hoàn thành đầu tiên mỗi ngày, và màn mốc 7, 14, 30, 50, 100 ngày.

**Streak freeze không gems (Q12).** Mỗi người có tối đa 2 freeze; bắt đầu 1; tặng thêm 1 mỗi khi chạm mốc 7 ngày. Bỏ một ngày thì freeze tự dùng (im lặng, như Duolingo) và streak giữ; hết freeze thì streak về 0. Hiện streak được **tính ra** từ danh sách lần làm, nên freeze cần lưu trạng thái: thêm bảng ngày được freeze; phần tính streak thành hàm có freeze. Việc vừa phải, có hợp đồng API.

**Tổng kết cuối bài.** Ba ô: **+XP**, **Chính xác %**, **Thời gian**; cạnh đó tiến độ mục tiêu ngày; lần đầu trong ngày thì tiếp theo là màn tăng streak. Dùng dữ liệu đã có ở client (điểm, XP biên nhận); thời gian đo ở client, không cần API.

**Không làm hoặc để sau.** Gems và cửa hàng (Q13): khi có freeze nâng cao hoặc trang phục Mầm mới có chỗ tiêu. League (Q14): cần đủ người học, hồ sơ công khai và điều khoản riêng tư; **không** dùng người dùng giả (bot) để lấp chỗ vì đánh lừa người học. Nhiệm vụ ngày (Q15): làm sau mục tiêu ngày.

## 5. Điểm cần grace quyết
- **Q9. XP có lặp lại được không?** Đề xuất: có, lần lặp được 25% và tối đa 5 lần mỗi (bài, mức) mỗi ngày. Nếu không, mục tiêu ngày và XP tuần sẽ không chạy tốt; có thể chỉ đặt mục tiêu theo "số bài hoàn thành/ngày" thay cho XP (phương án B, đơn giản hơn nhưng khác Duolingo).
- **Q10. Mục tiêu hằng ngày**: bốn mức 10/20/30/50 XP có hợp với người Việt trình độ thấp không? Đề xuất mặc định "Đều đặn" 20 XP (khoảng một bài Vừa mỗi ngày).
- **Q11. Điều kiện streak**: một lần làm hoàn chỉnh (đề xuất) hay giữ "có làm bài"?
- **Q12. Streak freeze không gems**: làm hay để sau? Đề xuất: làm ở giai đoạn 4.
- **Q13. Gems/cửa hàng**: để sau (đề xuất).
- **Q14. League**: để sau, thay bằng thống kê XP tuần cá nhân (đề xuất). Hay grace muốn làm league sớm?
- **Q15. Nhiệm vụ ngày**: để sau (đề xuất).

## 6. Tiêu chí chấp nhận (khi làm)
- AC11. Làm lại một mức đã đạt cho XP lặp theo cấu hình, không vượt trần ngày; "Làm lại câu sai" luôn 0 XP; hai thiết bị gửi cùng lúc không cộng trùng.
- AC12. Đổi cấu hình XP lặp không đổi XP đã nhận trước đó.
- AC13. Người dùng mới chọn mục tiêu ngày sau lần đăng nhập đầu; chưa chọn thì dùng mặc định 20 XP; đổi được ở Cài đặt và có hiệu lực từ ngày đó.
- AC14. Vòng tiến độ ngày cập nhật ngay sau khi lưu kết quả, đúng theo giờ Việt Nam kể cả khi làm bài lúc 23:59 và lưu lúc 00:01.
- AC15. Màn tổng kết hiện đúng XP, độ chính xác và thời gian; XP khớp với biên nhận từ server.
- AC16. Streak: cùng một ngày làm nhiều lần chỉ tăng 1; bỏ một ngày không có freeze thì về 0; có freeze thì giữ và freeze giảm 1; mốc 7 ngày tặng 1 freeze, không vượt 2.
- AC17. Tất cả số liệu dùng chung một hàm thuần trong `packages/shared`, web và mobile ra cùng kết quả (test chung).
