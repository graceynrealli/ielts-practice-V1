# FEAT-021: Game "Bắn chữ" (bắn bóng từ vựng)

Trạng thái: **grace đã chốt các câu hỏi mở** (mục 9). **Cập nhật 2026-12-23** theo bản thử trên iPhone: trần trôi liên tục, 3 tim, thắng thua, ván 120 giây (Q18 đến Q26). **Cập nhật 2026-12-24:** bỏ giới hạn thời gian, chơi đến khi hết tim, trần nhanh dần (Q27 đến Q30). Luật chơi trong `packages/shared` đã theo bản này; API, web và mobile đã làm; chờ kiểm tay theo acceptance.md.
Bản mock và ảnh `mock/` là bản **trước** cập nhật, còn 3 chấm trượt và nút chọn thời gian. Chỗ khác nhau thì theo spec này.

Nguồn: [00-yeu-cau.md](00-yeu-cau.md), bản mock https://claude.ai/artifact/4tvh2EFsXr2HnJHohAMrEP (màn "A. Bắn chữ"), `mock/ban-chu.js`, `mock/*.png`. Kế thừa [FEAT-019](../FEAT-019-tro-choi/spec.md) mục 11.

Cách đọc: nhãn **(Qn)** trỏ tới quyết định ở mục 9, grace đã chốt. AC không nhãn lấy từ yêu cầu gốc, từ mock grace đã xem, hoặc kế thừa FEAT-019.

## 1. Mục tiêu
Thêm game thứ tư "Bắn chữ" trên **web và mobile**: người học thấy nghĩa tiếng Việt, ngắm và bắn vào bóng mang từ tiếng Anh đúng, trần bóng trôi dần xuống, không giới hạn thời gian, chơi đến khi hết tim, nên mỗi ván gặp nhiều từ. Đáp ứng góp ý của grace: bớt "basic", nhiều từ hơn.

## 2. Người dùng và quyền
| Người dùng | Quyền |
|---|---|
| Khách (chưa đăng nhập) | Không chơi được, không nhận được từ của ván. Web: chuyển về `/welcome` (cổng hiện có). Mobile: thấy lời mời đăng nhập |
| Đã đăng nhập | Chơi, nhận XP game trong trần ngày, chỉ tác động được tới ván của chính mình |

Người học chủ yếu trình độ thấp, nên chữ phải to, rõ và lỗi sai phải cho thấy đáp án.

## 3. Phạm vi
**Trong phạm vi**
- Game Bắn chữ trên web và mobile, cùng luật chơi và cùng cách tính điểm.
- Lối vào: thẻ thứ tư ở `/games` (web); lối vào tương ứng trên mobile (Q9).
- Chia từ cho ván, nộp kết quả ván, XP game.
- Rà nghĩa tiếng Việt của từ vựng cho phù hợp game.

**Ngoài phạm vi**
- Màn "Từ rơi" trong mock.
- Đưa Lật thẻ, Ghép chữ, Tìm từ lên mobile.
- Bảng xếp hạng, lưu điểm cao trên server (kỷ lục chỉ lưu trên máy, Q30), nhiều người chơi, thách đấu qua liên kết.
- Chọn chủ đề hoặc cấp độ bằng tay; ôn theo lịch sử từng từ.
- Giới hạn thời gian cho ván (Q27).
- Cộng XP game vào tổng XP, mục tiêu ngày, streak (FEAT-019 ghi là chưa làm) (Q10).
- Tab quản lý từ vựng ở `/admin`; chỉnh XP game ở `/admin/xp`.

## 4. Phương án đã cân nhắc
| Phương án | Mô tả | Được | Mất | Kết quả |
|---|---|---|---|---|
| (a) Từ rơi | Từ rơi xuống, chọn đúng trước khi chạm đáy | Đơn giản nhất, dễ làm trợ năng | Gần với trắc nghiệm có đồng hồ, dễ bị coi là "basic" | Không chọn |
| (b) Chạm bong bóng trôi | Bong bóng trôi, chạm vào từ đúng | Dễ điều khiển; là đề xuất của nghiên cứu kỹ thuật FEAT-019 | Ít chiến thuật: không ngắm, không chùm, không rơi | Không chọn |
| (c) Bắn bóng | Ngắm và bắn, bật tường, nổ chùm cùng màu, bóng lơ lửng rơi | Có chiến thuật, thưởng theo chuỗi, giống game bắn bóng quen thuộc | Làm tốn hơn (cử chỉ, va chạm, hình học); trợ năng khó hơn; phần ngắm không trực tiếp dạy từ | **grace chọn sau khi xem mock** |

## 5. Tiêu chí chấp nhận

Đơn vị hình học dưới đây là đơn vị của **sân chơi chuẩn rộng 390**, co đều theo màn hình (AC34). Web và mobile dùng cùng các con số này.

### 5.1 Bắt đầu ván
- **AC1.** Màn bắt đầu hiện 4 dòng luật và nút "Bắt đầu", không có chỗ chọn thời lượng (Q22). Không có đồng hồ (Q27). Luật: (1) "Bắn vào từ tiếng Anh đúng nghĩa." (2) "Đúng thì nổ cả chùm cùng màu." (3) "Đúng 4 lần liền được bóng nổ." (4) "Bóng chạm vạch mất 1 tim. Hết tim là hết ván."
- **AC2.** Vào ván, bảng trượt từ trên xuống. Trần chỉ chạy sau khi bảng đã hiện đủ. Trong ván không cần mạng cho đến khi nộp kết quả.
- **AC3.** Từ của ván do server chọn: chỉ từ `published`, chỉ chữ a đến z, theo cấp người học (khoảng 70% cấp hiện tại, 30% cấp dưới; thiếu thì mở rộng một cấp), tránh từ gặp gần đây (FEAT-019).
- **AC4.** Từ dùng trong Bắn chữ dài **3 đến 8** chữ cái (Q4) (nằm trong khoảng 3 đến 12 của FEAT-019).
- **AC5.** Mỗi ván được chia một lô **80 từ khác nhau**, hoặc toàn bộ từ đủ điều kiện nếu ít hơn, tối thiểu 50 (Q2). Dưới 50 thì không bắt đầu được và hiện thông báo "chưa đủ từ". Hết lô thì từ đã dùng được xuất hiện lại.
- **AC6.** Một lô không chứa hai mục cùng `word`, cũng không chứa hai từ có nghĩa tiếng Việt trùng nhau (so cả từng phần ngăn bởi dấu phẩy) (Q5).

### 5.2 Bảng bóng
- **AC7.** Lưới so le, các hàng xen kẽ 6 và 5 bóng. Bóng đường kính 62, khoảng cách cột 64, hàng 56. Ván mở đầu có 5 hàng.
- **AC8.** Mỗi bóng chữ mang một từ tiếng Anh và một trong 4 màu (xanh trời, vàng, xanh lá, đỏ). Tại một thời điểm, mỗi từ chỉ có trên bảng một lần.
- **AC9.** Khi nạp hàng mới, màu tạo chùm như mock: 28% lấy màu bóng bên trái; nếu không, thêm 20% lấy màu bóng ngay dưới; còn lại ngẫu nhiên trong 4 màu.
- **AC10.** Mỗi màu có thêm một ký hiệu hoặc hoa văn riêng, để người mù màu vẫn phân biệt được chùm (Q7). Bóng đá màu xám, không có chữ.

### 5.3 Đạn, ngắm, bắn
- **AC11.** Đạn mang nghĩa tiếng Việt. Toàn bộ nghĩa phải đọc được ở đạn và ở nút "Đổi", được xuống tối đa 3 dòng, không cắt "..." (nghĩa dài nhất hiện có: "nhân viên phục vụ nam") (Q4).
- **AC12.** Cả nghĩa trên đạn **và** nghĩa kế tiếp đều thuộc từ mà người chơi bắn tới được (có góc bắn chạm đúng bóng đó). Nếu chỉ còn một từ bắn tới được thì nút "Đổi" bị tắt (Q6).
- **AC13.** Kéo để ngắm, thả để bắn. Góc giới hạn từ 12 đến 168 độ. Có đường chấm ngắm đúng theo quỹ đạo thật, kể cả đoạn bật tường.
- **AC14.** Đạn bật tường trái và phải; dừng khi tâm cách tâm một bóng dưới 52, hoặc chạm trần. Đang có đạn bay thì không bắn tiếp và không đổi.
- **AC15.** Đang kéo mà đưa ngón tay hoặc con trỏ xuống dưới bệ bắn rồi thả thì huỷ, không bắn (Q11).
- **AC16.** Nút "Đổi" tráo đạn hiện tại với đạn kế tiếp, không giới hạn số lần.
- **AC17.** Sau mỗi phát, đạn kế tiếp lên nòng nếu vẫn bắn tới được, nếu không thì chọn nghĩa khác. Không chọn lại ngay từ vừa bắn nếu còn từ khác.

### 5.4 Trúng, trượt, trần
- **AC18.** Trúng đúng (bóng chạm mang đúng từ): nổ bóng đó và mọi bóng cùng màu dính liền (tâm cách tâm dưới 70). Bóng không còn nối lên trần, kể cả bóng đá, thì rơi. Thông báo "từ = nghĩa".
- **AC19.** Trượt (chạm bóng khác, bóng đá hoặc trần): đạn thành bóng đá ở ô trống gần điểm dừng nhất (kề bóng bị chạm, hoặc hàng đầu nếu chạm trần), thông báo "nghĩa là từ", khoanh bóng đúng 1,4 giây. Bóng đá là hình phạt duy nhất của phát trượt.
- **AC20.** *(Bỏ, Q20: không còn đếm số lần trượt, không còn 3 chấm.)*
- **AC21.** Sau mỗi phát, theo thứ tự: nổ và rơi; bóng đá mới nếu trượt; nạp 4 hàng nếu bảng trống; nạp thêm cho tới khi bảng có ít nhất 4 hàng; kiểm tra chạm vạch; vỡ đá; chọn đạn. Hàng do trần trôi (AC53) cũng qua các bước từ "nạp thêm" trở đi.
- **AC22.** Bảng quá 9 hàng (chạm vạch): giữ 8 hàng trên, bỏ phần dưới, bóng mất chỗ bám cũng bỏ, và **mất 1 tim**. Nếu lúc đó là phát trượt thì dòng "nghĩa là từ" vẫn giữ.
- **AC23.** Nếu không còn từ nào bắn tới được thì mọi bóng đá vỡ (không cộng điểm), bóng mất chỗ bám bị bỏ, nạp lại cho đủ 4 hàng. Không báo bằng chữ, người chơi tự thấy (Q24).

### 5.5 Điểm, chuỗi, bóng nổ, nhịp độ
- **AC24.** Điểm một phát đúng = (10 x số bóng nổ + 20 x số bóng rơi) x hệ số; hệ số = min(5, 1 + floor(chuỗi/2)), chuỗi tính cả phát này. Trượt thì chuỗi về 0, không trừ điểm. Hiện "x<chuỗi>" khi chuỗi từ 2.
- **AC25.** Dọn sạch bảng: +500 (không nhân hệ số), thông báo "Sạch bảng! +500", rồi nạp 4 hàng mới.
- **AC26.** *(Bỏ, Q21: không còn cộng giờ khi làm rơi nhiều bóng, vì muốn thắng là phải trụ hết giờ.)*
- **AC27.** Đúng 4 lần liền (và mỗi bội số của 4 trong chuỗi): viên kế là bóng nổ, có dấu hiệu nhận biết, thông báo "Có bóng nổ!". Khi trúng đúng, bóng nổ xoá mọi bóng (kể cả đá) có tâm cách bóng trúng dưới 140, tính 10 điểm mỗi bóng như bóng nổ. Trượt thì vẫn giữ bóng nổ (Q6).
- **AC28.** Ván không giới hạn thời gian và không có đồng hồ (Q27).

### 5.6 Kết thúc, XP, chống gian lận
- **AC29.** Màn kết thúc hiện "Hết tim!" hoặc, khi người chơi tự kết thúc, "Kết thúc ván"; điểm, kỷ lục của máy ("Kỷ lục mới: …!" khi vượt), số phát đúng/tổng, chuỗi dài nhất, tối đa 6 từ trượt gần nhất (không trùng, dạng "từ · nghĩa"; không trượt thì ẩn mục này) và "Chơi lại". "Chơi lại" là ván mới, chia lại từ theo AC3.
- **AC30.** XP: 1 XP cho mỗi **từ khác nhau** bắn đúng, **tối đa 8 XP một ván**, trong trần **20 XP/ngày dùng chung mọi game** (ngày địa phương của người chơi). Thua vẫn được XP của các từ đã bắn đúng (Q25). Màn kết thúc hiện XP nhận được và thanh XP game hôm nay (Q1). Hết trần vẫn chơi tiếp được.
- **AC31.** XP do server tính. Chỉ tính từ nằm trong lô đã chia cho ván đó, mỗi từ một lần, và không nhiều hơn 1 từ cho mỗi giây thực tế server đo được từ lúc chia ván. Điểm (score) do client tính, chỉ để hiển thị (Q3).
- **AC32.** Kết quả được nộp khi ván kết thúc (hết tim hoặc người chơi tự kết thúc, Q30). Nộp lại cùng một ván không cộng XP lần hai. Ván bỏ dở (tải lại trang, đóng tab, đóng app) không có XP. Người khác không nộp được kết quả cho ván của mình.
- **AC33.** Từ được coi là "đã gặp" (để tránh ở ván sau) là từ đã lên nòng hoặc ở ô kế tiếp, không phải cả lô; vẫn nhớ 30 từ gần nhất (Q2).

### 5.6b Trần trôi, tim, kết thúc

- **AC53.** Trần trôi xuống **liên tục**: ban đầu một hàng mỗi **9 giây**, mỗi phút chơi (không tính tạm dừng) nhanh thêm 1 giây, thấp nhất **5 giây** (Q29). Tốc độ mới áp dụng từ hàng kế tiếp; hàng từ mới ló dần từ mép trên, bóng đang có không bị giật khi thêm hàng. Đạn đang bay thì hàng mới chờ đạn đáp. Đường ngắm và va chạm tính theo vị trí bóng đang đứng, giữ tay yên thì đường ngắm vẫn cập nhật.
- **AC54.** Mỗi ván có **3 tim**, hiện ở góc trên; tim đã mất chuyển xám. Mất tim cuối thì ván kết thúc ngay. Không có thắng (Q28).
- **AC55.** Sắp mất tim (bảng đã đủ 9 hàng): vạch đỏ nhấp nháy, mascot sốt ruột.
- **AC56.** Vừa mất tim mà còn tim: viền đỏ loé, bảng rung, máy rung (mobile), tim vừa mất phóng to rồi chuyển xám, và thẻ có mascot hiện khoảng 1,7 giây: "Ối, mất 1 tim!" kèm "Cố lên nhé!", còn 1 tim thì "Tim cuối rồi!". Ván không dừng, không cần bấm gì.
- **AC57.** Trong ván chỉ có: nút thoát, nút tạm dừng, điểm, chuỗi, 3 tim, sân chơi, đạn, "Đổi", mascot và một dòng thông báo. Gợi ý đầu ván: "Kéo để ngắm, thả để bắn".

### 5.7 Hiển thị, âm thanh, thoát và tạm dừng (chung)
- **AC34.** Sân chơi giữ tỷ lệ và co đều, không kéo méo, nên mọi thiết bị có cùng góc bắn và va chạm. Từ 360x640 trở lên: thấy trọn thanh trên cùng, bảng, bệ bắn mà không cuộn; chữ trên bóng hiển thị không nhỏ hơn 11 px (dp) và nằm trọn trong bóng. Nhỏ hơn mức này vẫn chơi được nhưng không cam kết cỡ chữ (Q4).
- **AC35.** Trong ván, điều hướng chung của app không chiếm chỗ sân chơi; có nút thoát và nút tạm dừng (Q8).
- **AC36.** Nút thoát giữa ván phải xác nhận ("Kết thúc ván này? Bạn vẫn được tính XP."); trong lúc hỏi thì ván tạm dừng. Đồng ý thì sang màn kết thúc; đạn đang bay không tính (Q30).
- **AC37.** Khi tạm dừng (bằng nút hoặc tự động), trần đứng, **bảng và đạn bị che** để không lợi dụng nghĩ thêm; chỉ chơi tiếp khi người chơi bấm "Tiếp tục" (Q8).
- **AC38.** Mascot Mầm đổi mặt: vui (bình thường), rất vui (đúng, kỷ lục mới), buồn (trượt, hết tim), sốt ruột (sắp mất tim). Giao diện theo token web (xanh lá, vàng, trời, đỏ; Nunito; nút nổi khối).
- **AC39.** Âm thanh (Q12): web dùng âm thanh sẵn có cho đúng, trượt, kết thúc, theo cài đặt tắt tiếng và âm lượng; mobile bản đầu không có âm thanh.
- **AC40.** Giảm chuyển động (cài đặt hệ điều hành; web thêm cài đặt trong app): đạn đến đích ngay, không có hoạt ảnh nổ, rơi, hạt, điểm bay, mascot không nảy, vạch không nháy, bảng không rung, tim không phóng to. **Trần vẫn trôi** vì là luật chơi; đường ngắm, khoanh bóng đúng, thông báo chữ, thẻ mất tim, và điểm vẫn giữ.

### 5.8 Riêng web
- **AC41.** Ngắm và bắn được bằng chuột và cảm ứng; rê chuột (chưa nhấn) thì đường ngắm đi theo. Kéo trên sân chơi không làm cuộn hay chọn văn bản trên trang.
- **AC42.** Bàn phím (Q7): mũi tên trái/phải xoay 2 độ (giữ Shift: 10 độ), Space hoặc Enter bắn, phím X đổi đạn, Esc tạm dừng. Tiêu điểm luôn nhìn thấy.
- **AC43.** Ẩn tab, thu nhỏ cửa sổ hoặc chuyển ứng dụng thì tự tạm dừng (AC37).
- **AC44.** Màn hình rộng: sân chơi nằm giữa, rộng tối đa 430 px, cao vừa cửa sổ; đổi cỡ cửa sổ hay xoay máy giữa ván không làm mất hoặc đổi trạng thái bảng.

### 5.9 Riêng mobile
- **AC45.** Ngắm và bắn bằng kéo thả một ngón; ngón thứ hai bị bỏ qua. Kéo gần mép màn hình không kích hoạt nhầm cử chỉ quay lại làm thoát ván; nút quay lại (Android) mở hộp xác nhận thoát.
- **AC46.** App ra nền, khoá màn hình, có cuộc gọi hoặc kéo trung tâm thông báo che app thì tự tạm dừng (AC37). Bị hệ điều hành đóng thì tính là bỏ dở.
- **AC47.** Màn hình dọc; vùng an toàn (tai thỏ, thanh home) không che thanh trên cùng hay bệ bắn. Cỡ chữ hệ thống lớn không làm chữ tràn khỏi bóng; thông báo và màn kết thúc được phép cuộn.
- **AC48.** Trên iPhone đã thử, hiệu ứng nổ không làm giật thấy rõ. Android: xem Q13.

### 5.10 Tách module (yêu cầu của grace)
- **AC49.** Toàn bộ phần game (Bắn chữ, Lật thẻ, Ghép chữ, Tìm từ) nằm trong **module game**: một module dùng chung (luật, XP, chia từ, mọi con số, schema), một module giao diện web, một module giao diện mobile, và một module API. Trong đó mỗi game một thư mục riêng, phần chung không lặp lại giữa các game. Đổi một luật hoặc con số chỉ sửa **một chỗ**; thêm game mới không phải sửa mã của game khác. Bên ngoài module chỉ còn phần nối (đăng ký, route, thẻ lối vào, cờ).
- **AC52.** Việc gom ba game cũ vào module **không đổi hành vi**: luật, XP, API và giao diện của chúng giữ nguyên, test cũ vẫn xanh. Ba game cũ chưa đưa lên mobile trong đợt này.
- **AC50.** Trình đọc màn hình cho phần chơi **để việc sau**; web và mobile vẫn đặt nhãn cho các nút điều khiển (bắt đầu, đổi, tạm dừng, thoát) (Q7).

- **AC51.** *(Bỏ, Q31: không còn cờ bật/tắt, Bắn chữ luôn bật.)*

## 6. Trạng thái màn hình
| Trạng thái | Web | Mobile |
|---|---|---|
| Đang tải (sau "Bắt đầu") | "Đang chia từ…", không bấm lặp được; quá vài giây thì vẫn giữ thông báo (server miễn phí có thể đang thức dậy) | Như web |
| Rỗng (dưới 50 từ đủ điều kiện) | "Chưa đủ từ cho game này", nút về danh sách game | Như web |
| Lỗi khi bắt đầu (mạng, server) | Thông báo và "Thử lại" | Như web |
| Lỗi khi nộp kết quả | Vẫn hiện điểm và từ cần ôn; báo "chưa lưu được XP", "Thử lại" gửi **lại đúng ván đó** | Như web |
| Chưa đăng nhập | Chuyển về `/welcome` | Lời mời đăng nhập, không hiện bảng |
| Hết phiên giữa ván | Chơi hết ván, khi nộp thì yêu cầu đăng nhập lại; được phép mất XP của ván | Như web |
| Đang chơi | Bảng, điểm, 3 tim, đạn, "Đổi", mascot (AC57) | Như web |
| Tạm dừng | Che bảng, "Tiếp tục", "Thoát" | Như web |
| Kết thúc | AC29, AC30 | Như web |

## 7. Bên bị ảnh hưởng
| Bên | Ảnh hưởng |
|---|---|
| api | Thêm loại game mới cho API ván chơi: chia lô từ, nhận và kiểm kết quả, XP trong trần chung, ghi từ đã gặp. Cần cập nhật hợp đồng |
| web | Game mới, thẻ ở `/games`, bàn phím, trình đọc màn hình |
| mobile | Game **đầu tiên** trên mobile: lối vào, màn chơi, đăng nhập. Cần phát hành bản app mới; bản app cũ phải vẫn chạy bình thường |
| content | Rà nghĩa cho game (trùng hoặc gần trùng, ví dụ "đường" (sugar) và "con đường, phố" (street), "nhảy" và "nhảy múa", "mỉm cười" và "cười thành tiếng"; nghĩa quá dài). Lưu ý: lệnh nạp từ hiện **bỏ qua từ đã có** (`apps/api/src/cli/vocab.ts`), nên sửa file JSON chưa chắc đổi được dữ liệu đang chạy |
| shared | Luật chơi dùng chung để web và mobile ra cùng kết quả (thiết kế do tech-lead) |

## 8. Lỗ hổng luật chơi thấy ở mock
| # | Lỗ hổng | Xử lý trong spec |
|---|---|---|
| 1 | Đáp án nằm ở client (bảng cần cả từ và nghĩa), nên có thể gian lận | Chấp nhận, server chặn XP bất thường (AC31, Q3) |
| 2 | Đạn kế tiếp có thể rơi vào từ **không bắn tới được** khi còn ít từ, trái luật "luôn bắn tới được" | AC12 |
| 3 | Nghĩa trùng hoặc gần trùng: người chơi bắn đúng nghĩa vẫn bị tính trượt | AC6, rà nội dung (Q5) |
| 4 | Từ dài trong bóng 62 chỉ còn cỡ 12, thu nhỏ màn hình thì không đọc được; nghĩa dài tràn đạn | AC4, AC11, AC34 (Q4) |
| 5 | Chùm chỉ phân biệt bằng màu | AC10 |
| 6 | "Chạm vạch" ghi đè dòng đáp án của phát trượt | AC22 |
| 7 | "+3 giây" làm thanh thời gian vượt 100% | Hết vấn đề: bỏ cộng giờ (AC26) |
| 8 | Đồng hồ vẫn chạy khi app ra nền | AC43, AC46 |
| 9 | Lô từ: ván mở đầu đã cần 28 từ, bảng đầy khoảng 50; kho khoảng 210 từ A1 và A2 (người học A1 chỉ có khoảng 124) nên từ lặp giữa các ván | AC5, AC33 (Q2) |
| 10 | Một ván có thể ăn gần hết trần 20 XP/ngày | Q1 |
| 11 | Từ rơi hoặc nổ theo chùm biến mất mà người chơi chưa hề trả lời nghĩa | Chấp nhận; chỉ tính XP cho từ bắn đúng |

## 9. Quyết định (grace chốt)
Cột cuối là nội dung đã chốt.

| Mã | Câu hỏi | Đã chốt |
|---|---|---|
| Q1 | XP của Bắn chữ? | 1 XP mỗi từ khác nhau bắn đúng, tối đa 8 XP một ván, trong trần 20 XP/ngày |
| Q2 | Lô từ và trí nhớ từ gần đây? | Lô 80 (tối thiểu 50), được lặp khi hết; chỉ ghi "đã gặp" cho từ đã lên nòng; giữ mức nhớ 30. Về lâu dài nên soạn thêm từ (ít nhất 300 từ A1) ở việc riêng |
| Q3 | Chấp nhận đáp án ở client? | Có: đây là game học, không có xếp hạng; trần XP đủ hạn chế cày |
| Q4 | Từ dài, nghĩa dài, màn hình nhỏ? | Từ 3 đến 8 chữ cái (hiện chỉ loại "sometimes"); nghĩa xuống tối đa 3 dòng; cam kết từ 360x640 |
| Q5 | Nghĩa trùng hoặc gần trùng? | Server không chia hai từ trùng nghĩa trong một lô; content rà và ghi nghĩa phân biệt hơn (ví dụ "đường ăn"); grace duyệt nghĩa |
| Q6 | Các chỗ mock chưa rõ | Trượt vẫn giữ bóng nổ (như mock); chạm vạch vẫn hiện đáp án; còn một từ thì tắt "Đổi" |
| Q7 | Trợ năng | Vừa phải: ký hiệu theo màu, bàn phím trên web, giảm chuyển động. Trình đọc màn hình cho phần chơi để việc sau |
| Q8 | Thoát và tạm dừng | Có nút thoát (xác nhận) và tạm dừng; che bảng khi dừng; không giới hạn thời gian dừng |
| Q9 | Lối vào game trên mobile? | Một thẻ "Game từ vựng" ở màn chính mở thẳng Bắn chữ; không thêm tab mới |
| Q10 | XP game có vào tổng XP, mục tiêu ngày, streak? | Chưa, để việc riêng cho cả bốn game |
| Q11 | Huỷ phát đang ngắm? | Kéo xuống dưới bệ rồi thả |
| Q12 | Âm thanh? | Web dùng âm thanh sẵn có; mobile để sau |
| Q13 | Android chưa thử được | Phát hành iOS và web trước; Android chỉ sau khi thử trên máy thật |
| Q14 | Có cần cờ bật/tắt game (FEAT-019 AC-V8)? | Có: tắt thì ẩn lối vào và API không chia ván Bắn chữ. Cờ áp dụng cho Bắn chữ: thêm AC51 |
| Q15 | Phát hành iOS | TestFlight trước |
| Q16 | Sửa nghĩa từ vựng trong DB đang chạy | Có lệnh tự cập nhật khi API khởi động, chỉ cho từ tự soạn chưa ai duyệt |
| Q17 | Từ của ván bỏ dở | Không tính là "đã gặp" |
| Q18 | Bóng xuống thế nào? (2026-12-23) | Trôi từ trên xuống liên tục như game bắn bóng quen thuộc, không đứng sẵn gần vạch |
| Q19 | Khi nào thua? | 3 tim, mất tim khi chạm vạch; trụ hết giờ là thắng. Không trừ giờ (thay AC22 cũ) |
| Q20 | Luật "trượt 3 lần dồn trần"? | Bỏ, cùng 3 chấm |
| Q21 | Luật cộng 3 giây? | Bỏ |
| Q22 | Thời lượng ván? | Mặc định 120 giây; người chơi không chọn và không thấy chỗ đặt; admin đặt là việc sau |
| Q23 | Báo mất tim? | Có cảnh báo trước và lúc mất tim (AC55, AC56) |
| Q24 | Chữ thông báo | Rút gọn, grace đã duyệt từng câu (AC1, AC19, AC25, AC27, AC56) |
| Q25 | Thua có được XP không? | Có (grace chốt 2026-12-24) |
| Q26 | Giảm chuyển động thì trần có trôi không? | Có, vì là luật chơi (grace chốt 2026-12-24) |
| Q27 | Có giới hạn thời gian không? (2026-12-24) | Không. Bỏ đồng hồ 120 giây, thay Q19 (phần thắng) và Q22 |
| Q28 | Ván kết thúc khi nào? | Vô tận: hết 3 tim, hoặc người chơi tự kết thúc |
| Q29 | Tốc độ trần? | 9 giây một hàng, mỗi phút chơi nhanh thêm 1 giây, thấp nhất 5 giây |
| Q30 | Thoát giữa ván, kỷ lục? | Kết thúc giữa ván vẫn được XP; kỷ lục điểm lưu trên từng máy |
| Q31 | Còn cần cờ bật/tắt không? (2026-12-24) | Không. Bỏ biến `BAN_CHU_ENABLED`, thay Q14. `GET /games/ban-chu/config` vẫn còn và luôn trả `enabled: true` cho bản app đã cài |

## 10. Chưa kiểm chứng
- Bản thử đã chơi trên iPhone bằng Expo Go (đời máy chưa ghi). grace **chưa xác nhận** trên máy: bản sửa màn nháy, thẻ mất tim, chữ rút gọn.
- Nhịp nhanh dần (Q29) chưa thử trên người chơi thật. Mô phỏng cũ, khi còn đồng hồ: 100 ván (3 giây một phát, 120 giây): người bắn đúng một nửa thắng khoảng 56, đúng 80% thắng 100, bắn bừa thắng 0. Đổi sang 7 giây thì người đúng một nửa còn khoảng 22.
- Số từ A1 (khoảng 124) và A2 (khoảng 86) ước theo độ dài file, chưa đếm chính xác; số từ `published` trong DB đang chạy chưa kiểm.
- Ngưỡng cỡ chữ và kích thước ở AC34 chưa thử trên thiết bị thật.
