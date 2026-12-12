# FEAT-014: Chọn mức độ khi luyện tập (Dễ / Vừa / Khó) và điểm XP theo mức

Trạng thái: đề xuất, chờ grace chốt. Áp dụng cho **web và mobile**. Dựa trên FEAT-004 (luyện tập, chấm, điều kiện đạt) và FEAT-013 (CMS, phân quyền). Yêu cầu nguyên văn: `00-yeu-cau.md`.

Mục "Mặc định của PM" là phần PM đề xuất, chưa phải quyết định của grace; grace đổi được.

Cập nhật: grace thêm yêu cầu "một trang admin riêng để cấu hình điểm EXP theo từng mức". Phần này nằm ở mục 5b (AC32 trở đi). Trước đây XP chỉ là hiển thị, không lưu; nay XP là dữ liệu thật ở server.

## 1. Mục tiêu
Học viên mở bài thì xem lý thuyết trước; bấm "Luyện tập" mới vào bài tập, và chọn mức Dễ, Vừa hay Khó cho vừa sức. Mức độ là nhãn độ khó của một nhóm bài tập; người có quyền soạn quyết định nhóm nào, loại bài tập nào nằm ở mức nào trong CMS. Đạt một mức thì học viên nhận điểm XP theo mức đó; người có quyền cấu hình giá trị XP của từng mức ở một trang admin riêng.

## 2. Người dùng và quyền
| Vai trò | Làm được |
|---|---|
| Khách | Xem lý thuyết, chọn mức, làm bài; kết quả và XP lưu trên máy (như FEAT-004) |
| Đã đăng nhập | Như khách, kết quả và XP lưu server và đồng bộ |
| Người soạn có `lesson.edit` | Gán mức cho từng cấp bài tập trong `/admin` |
| Người có `lesson.publish` | Xuất bản bài đã gán mức |
| Người có `xp.manage` (MỚI) | Xem và sửa điểm XP của ba mức ở `/admin/xp` |

Thêm đúng một quyền mới: `xp.manage`. Cần bổ sung vào bảng quyền ở FEAT-013 mục 2 (dòng "`xp.manage`: Xem và sửa điểm XP theo mức"). Vai trò mặc định có quyền này: **Quản trị** (đã là "mọi quyền"). **Biên tập** và **Duyệt bài** không có (XP ảnh hưởng toàn bộ học viên, nên chỉ giao cho người được gán riêng qua vai trò tùy chỉnh). Xem Q7.

## 3. Phạm vi
Trong phạm vi:
- Màn chọn mức giữa trang lý thuyết và bài tập, trên web và mobile.
- Mỗi cấp bài tập (phần tử của `exercises`) có thêm `difficulty: easy | medium | hard`. Loại bài tập (`type`) không bị buộc theo mức; một mức chứa các cấp thuộc bất kỳ loại nào.
- CMS: gán và kiểm tra mức cho từng cấp.
- Tiến độ và lần làm ghi kèm mức; "Hoàn thành" khi đạt ở mức đã chọn.
- Chuyển 14 bài hiện có và seed DB.
- **XP thật ở server:** giá trị XP mỗi mức cấu hình được, trang `/admin/xp`, quyền `xp.manage`, cộng XP khi đạt một mức, tổng XP của người dùng, hiển thị XP ở màn kết quả, thanh đầu trang (web và mobile) và trang "Của tôi".

Ngoài phạm vi:
- Đổi luật chấm, giới hạn thời gian, điều kiện đạt (giữ nguyên FEAT-004 AC24 đến AC30).
- Chấm điểm bài theo độ khó (điểm % vẫn như cũ). XP chỉ là điểm thưởng khi đạt, không thay điểm chấm.
- Bảng xếp hạng, cấp bậc (level) hay huy hiệu theo XP, đổi XP lấy quà, mở khóa mức theo mức trước (cả ba mức luôn chọn được).
- XP khác nhau theo từng bài hoặc từng loại bài (chỉ cấu hình theo mức, ba giá trị chung toàn hệ thống).
- Cộng XP hồi tố cho lần làm trước khi tính năng này có (xem D9, Q9).
- Số liệu phân tích (analytics): không làm.
- Bắt buộc mỗi mức có đủ loại bài; cấu hình giờ theo mức.
- Soạn trên mobile; trang `/admin/xp` chỉ có trên web.

## 4. Mặc định của PM (grace đổi được)
- D1: Bài cũ được chuyển bằng cách chia các cấp hiện có (đã có thứ tự) thành ba phần liên tiếp theo thứ tự: đầu = Dễ, giữa = Vừa, cuối = Khó. Với n cấp: `base = floor(n/3)`, `r = n mod 3`. r = 0: base/base/base. r = 1: phần dư cho Vừa. r = 2: phần dư cho Dễ và Vừa. Ví dụ: 5 cấp = 2/2/1, 6 = 2/2/2, 7 = 2/3/2, 4 = 1/2/1. Lý do: thứ tự cấp hiện tại đã đi từ dễ đến khó. Người soạn chỉnh lại sau trong CMS.
- D2: Bài thiếu một mức thì ẩn lựa chọn mức đó. Mỗi bài cần ít nhất một mức có ít nhất một cấp (lưu bản nháp vẫn được, xuất bản thì bị chặn). Bài chỉ có một mức thì vẫn hiện màn chọn mức với một lựa chọn (giữ luồng nhất quán).
- D3: Bài "Hoàn thành" khi đạt ở **bất kỳ** mức nào (đạt = đúng hết, theo FEAT-004 AC27). Lộ trình coi bài là đã xong khi có một mức đạt.
- D4: Tiến độ ghi mức cao nhất đã đạt. Hiển thị huy hiệu nhỏ mức cao nhất đã đạt: xem câu hỏi Q1.
- D5: Mỗi lần làm (`attempt`) ghi mức đã làm. Gộp tiến độ khách vào tài khoản và đồng bộ hàng đợi vẫn chạy, mang theo mức.
- D6: Số câu hiển thị ở màn chọn mức = số câu của mọi cấp thuộc mức đó (kể cả câu `open`).
- D7: Giá trị XP mặc định: Dễ = 10, Vừa = 20, Khó = 30. Lưu trong DB, sửa được ở `/admin/xp`; không đặt cứng trong code client.
- D8: XP chỉ cộng **một lần** cho mỗi cặp (bài, mức), ở lần đầu đạt. Làm lại mức đã đạt không cộng thêm (chống cày XP bằng cách lặp lại). Lần "Làm lại câu sai" không bao giờ cộng XP. Xem Q8.
- D9: Không cộng hồi tố: lần làm đã có trước khi tính năng này chạy không được tặng XP; tổng XP của mọi người bắt đầu từ 0. Mức đã đạt từ trước vẫn coi là "đã đạt" nhưng không có XP, nên làm lại mức đó cũng không cộng (xem R9, Q9).
- D10: XP của một lần đạt lấy theo giá trị cấu hình **tại thời điểm đạt** và lưu cùng lần làm. Đổi cấu hình sau đó không viết lại lịch sử và không đổi tổng XP đã có.
- D11: Giá trị XP được phép bằng 0 (nghĩa là mức đó không thưởng XP). Khi XP = 0, màn kết quả không hiện dòng "+0 XP". Xem Q10.

## 5. Tiêu chí chấp nhận
**Luồng và màn chọn mức**
- AC1: Bấm một bài trong lộ trình mở trang lý thuyết, **không** vào bài tập ngay. Nút "Luyện tập" thay cho "Làm bài tập" (FEAT-004 AC1).
- AC2: Bấm "Luyện tập" mở màn chọn mức với tối đa ba thẻ: Dễ, Vừa, Khó (theo thứ tự đó). Chỉ vào bài tập sau khi chọn một thẻ.
- AC3: Mỗi thẻ hiện tên mức, số câu của mức, và trạng thái bằng chữ: "Chưa làm", "Chưa đạt" hoặc "Đạt" (kèm biểu tượng, không chỉ dựa vào màu).
- AC4: Trạng thái thẻ: "Đạt" khi có ít nhất một lần làm đầy đủ ở mức đó đạt; "Chưa đạt" khi có lần làm đầy đủ nhưng chưa lần nào đạt; "Chưa làm" khi chưa có lần làm đầy đủ. Lần "Làm lại câu sai" không đổi trạng thái.
- AC5: Mức không có cấp nào thì không hiện thẻ. Bài không có bài tập thì không hiện nút "Luyện tập".
- AC6: Chọn mức chỉ chạy các cấp của mức đó, theo thứ tự trong bài; số câu hiện ở thẻ khớp số câu thực tế khi làm.
- AC7: Từ màn chọn mức quay lại được trang lý thuyết; thoát giữa bài quay về màn chọn mức.

**Hoàn thành và kết quả**
- AC8: Đạt ở mức đã chọn (đúng hết, FEAT-004 AC27) thì bài thành "Hoàn thành", dù mức khác chưa làm. Chưa đạt thì bài giữ "Đang học" (không hạ bài đã "Hoàn thành").
- AC9: Làm lại câu sai không bao giờ làm bài hoàn thành (FEAT-004 AC6, AC28 giữ nguyên).
- AC10: Màn kết quả hiện mức vừa làm, điểm %, "Đạt" hoặc "Chưa đạt". Nút: khi chưa đạt, nút chính "Làm lại mức này", kèm "Làm lại câu sai" và "Chọn mức khác". Khi đạt: "Chọn mức khác" và "Bài tiếp theo" hoặc "Về lộ trình" (nếu còn bài sau). Dòng XP nhận được: xem AC38.
- AC11: Lộ trình hiện bài là xong khi có một mức đạt; trạng thái này giống nhau trên web và mobile.
- AC12: Huy hiệu mức cao nhất đã đạt trên lộ trình (nếu grace chọn hiện, Q1): Dễ < Vừa < Khó.

**Lưu và đồng bộ**
- AC13: `attempt` ghi mức đã làm; tiến độ bài ghi mức cao nhất đã đạt (null nếu chưa đạt mức nào). Tiến độ vẫn "chỉ đi lên" (FEAT-004 AC19), gồm cả mức cao nhất đã đạt.
- AC14: Khách: kết quả theo từng mức lưu trên máy, mở lại vẫn thấy trạng thái từng mức.
- AC15: Gộp tiến độ khách khi đăng nhập giữ trạng thái từng mức và mức cao nhất đã đạt; không mất mức đạt của bên nào, không gửi trùng.
- AC16: Hàng đợi gửi lại khi mất mạng mang theo mức; sau khi đồng bộ, trạng thái thẻ khớp trên mọi thiết bị.
- AC17: Dữ liệu cũ (lần làm và tiến độ chưa có mức, tạo trước FEAT-014) vẫn đọc được. Cách xử lý (gán mức nào cho lần làm cũ) xem Q3.

**CMS (`/admin`)**
- AC18: Trong form soạn bài, mỗi cấp bài tập có lựa chọn bắt buộc Dễ / Vừa / Khó; đổi mức không đổi loại hay nội dung cấp.
- AC19: Các cấp được nhóm hoặc gắn nhãn theo mức; loại bài tập của cấp tự do (cùng một mức có thể có nhiều loại, một loại có thể ở nhiều mức).
- AC20: Lưu bản nháp bị từ chối (400, lỗi theo trường) nếu cấp thiếu `difficulty` hoặc giá trị ngoài ba mức.
- AC21: Xuất bản bị chặn nếu bài không có mức nào có cấp, kèm thông báo rõ. Bản nháp thiếu mức vẫn lưu được.
- AC22: Xem trước (FEAT-013 AC9) có màn chọn mức, chạy từng mức, không ghi tiến độ, lần làm hay XP.
- AC23: Sau khi xuất bản, học viên thấy mức mới trong 30 giây (FEAT-013 AC6). Đổi mức của cấp trong bản mới không xóa lịch sử đã làm; trạng thái thẻ tính theo bản bài đang xuất bản (rủi ro R2).

**API và dữ liệu**
- AC24: `GET /lessons/:slug` trả `difficulty` cho từng cấp. Số câu mỗi mức tính được từ dữ liệu đó (client tự đếm, hoặc API trả sẵn: tech-lead quyết).
- AC25: Hợp đồng được cập nhật (chốt trước khi code): `POST /me/attempts` nhận `difficulty`; `PUT /me/progress/{lessonId}` nhận mức đã đạt và lưu mức cao nhất; `GET /me/progress` và `GET /roadmap` (nếu có tiến độ) trả mức cao nhất đã đạt và trạng thái từng mức; `GET /me/attempts` trả `difficulty`. Chi tiết do tech-lead viết ở `api-contract.yaml`. Phần XP của hợp đồng: AC40.
- AC26: Khóa trong `answers` (`"<levelIndex>:<itemIndex>"`) tính theo chỉ số cấp trong bài gốc, không theo thứ tự trong mức, để một lần làm vẫn truy được về đúng cấp. Cách chốt: tech-lead.
- AC27: `difficulty` có trong `packages/shared` (zod `lessonSchema`, kiểu, test) dùng chung web, mobile, API, CMS.

**Chuyển dữ liệu**
- AC28: 14 file `content/lessons/*.json` được gán `difficulty` theo D1, khớp `lessonSchema` mới; mỗi bài có đủ ba mức nếu có từ 3 cấp trở lên.
- AC29: Seed DB lặp lại được cho kết quả giống; `id` bài không đổi nên `progress`/`attempts` cũ vẫn khớp. Lệnh `export` ghi `difficulty` (FEAT-013 AC11).
- AC30: Việc chuyển không đổi nội dung câu hỏi nào, chỉ thêm `difficulty` (so sánh trước/sau).

**Chất lượng**
- AC31: Màn chọn mức dùng được bằng bàn phím trên web; nút chạm tối thiểu 44 px trên mobile; trạng thái đọc được bằng trình đọc màn hình (FEAT-004 AC22).

## 5b. Điểm XP theo mức
Hiện tại XP chỉ để hiển thị, không lưu ở đâu. Từ đây XP là dữ liệu thật ở server, cấu hình được theo mức. Mặc định D7 đến D11.

**Cấu hình XP và trang admin**
- AC32: Có cấu hình XP cho ba mức Dễ, Vừa, Khó, lưu trong DB (không đặt cứng trong code). Sau migration, nếu chưa ai sửa thì giá trị là 10 / 20 / 30. Seed và migration lặp lại không ghi đè giá trị đã sửa.
- AC33: Có trang **mới và riêng** `/admin/xp` (đường dẫn ví dụ, tech-lead chốt) hiện ba giá trị hiện tại và cho sửa. Trang có trong menu `/admin` chỉ với người có `xp.manage`. Không gộp vào trang Bài học hay Vai trò.
- AC34: Quyền `xp.manage` được thêm vào danh sách quyền của FEAT-013 (mục 2) và gán mặc định cho vai trò Quản trị; Biên tập và Duyệt bài không có. Điểm cuối đọc và ghi cấu hình XP của admin trả 401 khi chưa đăng nhập và 403 khi thiếu `xp.manage` (như FEAT-013 AC3). Vai trò tùy chỉnh gán được quyền này.
- AC35: Kiểm tra giá trị khi lưu: mỗi mức là số **nguyên** từ 0 đến 1000. Sai (âm, thập phân, trống, chữ, lớn hơn 1000, thiếu một mức) thì bị từ chối 400 kèm lỗi theo trường; không lưu gì (lưu cả ba hoặc không lưu gì). Form báo lỗi cạnh trường sai, không mất giá trị đang nhập.
- AC36: Mỗi lần sửa thành công ghi một dòng nhật ký (ai, khi nào, giá trị cũ và mới của từng mức), xem được ở trang Nhật ký của FEAT-013. Bấm lưu khi không có giá trị nào đổi thì không ghi dòng nhật ký.
- AC37: Khóa lạc quan như FEAT-013 AC5: hai người sửa cùng lúc, người lưu sau nhận 409 kèm giá trị mới hơn, không ghi đè; giao diện báo rõ và cho tải lại giá trị mới.

**Cộng XP khi đạt**
- AC38: Khi học viên đạt một mức (đúng hết, FEAT-004 AC27) lần đầu cho cặp (bài, mức) đó, server cộng XP bằng giá trị cấu hình của mức tại thời điểm đạt và trả `xpAwarded` trong phản hồi lưu lần làm. Màn kết quả hiện "+20 XP" (số theo giá trị thật) cùng trạng thái "Đạt". Chưa đạt, hoặc đã từng đạt cặp (bài, mức) đó, hoặc "Làm lại câu sai": `xpAwarded` = 0 và không hiện dòng "+ XP" (màn kết quả có thể ghi "Bạn đã nhận XP của mức này rồi" khi đã đạt trước đó).
- AC39: Số XP của lần đạt được lưu cùng `attempt` (`xpAwarded`). Đổi cấu hình sau đó không đổi `xpAwarded` của lần làm cũ và không đổi tổng XP đã có; chỉ áp cho các lần đạt sau đó. Tổng XP của người dùng = tổng `xpAwarded` của mọi lần làm của họ. Gửi lặp cùng một lần làm (hàng đợi gửi lại, mất mạng) không cộng hai lần.
- AC40: Hợp đồng API được cập nhật (tech-lead viết ở `api-contract.yaml`, chốt trước khi code): `GET /admin/xp-config` và `PUT /admin/xp-config` (cần `xp.manage`; PUT nhận ba giá trị và phiên bản để khóa lạc quan); `GET /xp-config` hoặc giá trị XP kèm trong phản hồi bài học/lộ trình để màn chọn mức có thể hiện "tối đa +X XP" (tech-lead chốt, xem Q11); `POST /me/attempts` trả `xpAwarded`; `GET /me/attempts` trả `xpAwarded`; `GET /me/stats` trả `totalXp`. Server là nơi quyết định có cộng XP hay không (không tin số XP từ client).
- AC41: Có Prisma migration: bảng cấu hình XP (ba giá trị, phiên bản, người sửa, thời điểm), cột `xpAwarded` cho `attempts` (mặc định 0), và `totalXp` (hoặc tính từ `attempts`, tech-lead chốt). Dữ liệu cũ: mọi lần làm cũ có `xpAwarded` = 0 (D9), không lỗi khi đọc. Đổi trên DB chạy được lặp lại và trên dữ liệu đang có.
- AC42: Lần làm bị server đánh giá là đã từng đạt cặp (bài, mức) đó thì không cộng, dù client gửi lệch; hai thiết bị cùng đạt một mức gần như đồng thời chỉ cộng một lần.

**Hiển thị XP**
- AC43: Tổng XP hiện ở thanh đầu trang (chip, ví dụ "120 XP") trên **web và mobile**, và ở trang "Của tôi". Sau khi đạt một mức, chip cập nhật ngay không cần tải lại trang.
- AC44: Trang "Của tôi" hiện tổng XP và, nếu thuận tiện, XP đã nhận theo từng mức (Dễ/Vừa/Khó). Số liệu lấy từ `GET /me/stats`.
- AC45: Khách: XP được tính và lưu trên máy theo cùng luật (một lần cho mỗi cặp bài, mức; giá trị XP lấy từ cấu hình lần tải gần nhất, nếu chưa tải được thì dùng mặc định 10/20/30 đã nhúng; xem R10). Chip và màn kết quả hiện XP như người đã đăng nhập.
- AC46: Khi khách đăng nhập, XP trên máy được gộp vào tài khoản cùng lúc với tiến độ (AC15): cặp (bài, mức) đã có XP ở server thì không cộng lần hai; cặp chỉ có ở máy thì được cộng; tổng sau gộp không đếm đôi và không mất XP của bên nào. Chạy gộp lặp lại không đổi kết quả. Số XP của lần gộp là do server xác nhận (theo giá trị cấu hình tại thời điểm gộp hoặc giá trị khách đã nhận: xem Q12).
- AC47: Trạng thái đồng bộ XP: mất mạng thì chip hiện giá trị trên máy và gửi lại sau (như AC16); sau khi đồng bộ, tổng XP khớp trên mọi thiết bị.
- AC48: Chip và dòng "+ XP" đọc được bằng trình đọc màn hình (ví dụ "Tổng 120 điểm XP", "Nhận thêm 20 điểm XP"); không chỉ dựa vào màu hoặc hoạt ảnh.

## 6. Bên bị ảnh hưởng
| Nơi | Thay đổi |
|---|---|
| packages/shared | `difficulty` trong schema cấp bài tập; hàm đếm câu và gom cấp theo mức; kiểu tiến độ/lần làm (`xpAwarded`); quyền `xp.manage`; kiểu và zod cấu hình XP (số nguyên 0..1000); client API (xp-config, stats); hàm tính XP dùng chung cho khách; test |
| apps/api | Prisma migration (lần làm có mức và `xpAwarded`; bảng cấu hình XP; tổng XP); validate; `LessonsService`; tiến độ chỉ đi lên theo mức; module XP (đọc/ghi cấu hình, khóa lạc quan, nhật ký, guard `xp.manage`); logic cộng XP một lần cho mỗi (bài, mức) và chống cộng lặp; `/me/stats`; seed XP mặc định, seed bài, export |
| apps/web | Màn chọn mức; trang luyện tập chạy theo mức; màn kết quả (+XP); lộ trình; lưu cục bộ, hàng đợi, gộp khách (gồm XP khách); form CMS và xem trước; **trang `/admin/xp` mới**; chip XP ở đầu trang; trang "Của tôi" |
| apps/mobile | Màn chọn mức, luyện tập theo mức, kết quả (+XP), lưu cục bộ và đồng bộ; chip XP ở đầu màn; "Của tôi" |
| content | `content/lessons/*.json` (14 bài) thêm `difficulty`; `docs/content-schema.md`, skill `new-lesson`, hook `check-lesson` cập nhật. XP không nằm trong nội dung bài |
| docs | FEAT-013 spec mục 2: thêm quyền `xp.manage` và vai trò mặc định. `docs/architecture.md`: ghi XP là dữ liệu server (nếu có mục dữ liệu) |

## 7. Trạng thái màn hình
| Màn | Trạng thái | Hiển thị |
|---|---|---|
| Chọn mức | Đang tải | Khung chờ cho ba thẻ |
| Chọn mức | Bài không tồn tại | "Không tìm thấy bài này." + về lộ trình |
| Chọn mức | Bài không có bài tập | Không có nút "Luyện tập"; không vào được màn này (vào bằng đường dẫn thì chuyển về trang bài) |
| Chọn mức | Lỗi tải | Thông báo + nút "Thử lại" |
| Chọn mức | Chưa đăng nhập | Dùng bình thường, trạng thái thẻ lấy từ máy; gợi ý "Đăng nhập để giữ tiến độ trên mọi thiết bị" (không chặn) |
| Chọn mức | Chưa đồng bộ được | Dùng trạng thái trên máy, báo "Đã lưu trên máy, sẽ đồng bộ khi có mạng" |
| Kết quả | Đang lưu / lỗi lưu | Như FEAT-004 mục 6. Khi đang lưu, dòng XP hiện "Đang tính XP..." hoặc ẩn; khi lỗi lưu vẫn hiện kết quả, XP ghi "sẽ cập nhật khi đồng bộ" |
| Kết quả | Đạt lần đầu ở mức | "Đạt" + "+20 XP" (số theo cấu hình) |
| Kết quả | Đạt lại mức đã đạt | "Đạt", không có "+ XP", ghi "Bạn đã nhận XP của mức này rồi" |
| Kết quả | Chưa đạt | Không có dòng XP |
| Kết quả | Chưa đăng nhập | Hiện "+ XP" như thường (lưu trên máy), gợi ý đăng nhập để giữ XP trên mọi thiết bị |
| Chip XP (đầu trang) | Đang tải | Khung chờ nhỏ, không chặn trang |
| Chip XP (đầu trang) | Lỗi tải hoặc mất mạng | Hiện giá trị trên máy; nếu chưa có thì ẩn chip |
| Chip XP (đầu trang) | Chưa có XP | "0 XP" |
| Chip XP (đầu trang) | Chưa đăng nhập | Hiện XP trên máy của khách |
| Của tôi | Đang tải / rỗng / lỗi | Khung chờ; rỗng = "0 XP" kèm lời mời luyện tập; lỗi = thông báo + "Thử lại" |
| Của tôi | Chưa đăng nhập | XP trên máy + gợi ý đăng nhập (không chặn) |
| `/admin/xp` | Đang tải | Khung chờ ba ô nhập |
| `/admin/xp` | Chưa đăng nhập | Chuyển về đăng nhập (như các trang admin khác) |
| `/admin/xp` | Không có quyền | "Bạn chưa được cấp quyền vào mục này." (FEAT-013 mục 7) |
| `/admin/xp` | Lỗi tải | Thông báo + "Thử lại" |
| `/admin/xp` | Giá trị sai | Lỗi cạnh ô sai ("Nhập số nguyên từ 0 đến 1000"), giữ giá trị đang nhập, nút Lưu không ghi gì |
| `/admin/xp` | Đang lưu / lưu xong / lỗi mạng | Nút Lưu khóa khi đang lưu; "Đã lưu" khi xong; lỗi mạng giữ giá trị đang nhập |
| `/admin/xp` | Xung đột (409) | "Có người vừa sửa cấu hình XP." hiện giá trị mới, cho tải lại hoặc áp lại thay đổi của mình |
| `/admin/xp` | Giá trị 0 | Cho lưu; ghi chú "Mức này sẽ không thưởng XP" |
| CMS | Cấp chưa gán mức | Lỗi cạnh trường mức, không mất nội dung đang nhập |
| CMS | Xuất bản bị chặn | Thông báo bài chưa có mức nào |

## 8. Rủi ro
- R1: Chia theo thứ tự cấp (D1) không bảo đảm đúng độ khó thật của từng cấp; cần người soạn rà lại.
- R2: Người soạn đổi mức hoặc số cấp sau khi học viên đã làm: trạng thái "Đạt" ở một mức có thể không còn khớp nội dung mới. Mặc định: giữ lịch sử, trạng thái thẻ tính theo `attempt` đã lưu cho mức đó, không tính lại.
- R3: Hợp đồng API đổi (thêm trường) sau khi FEAT-004 và FEAT-013 đã có; client cũ không gửi mức. Cần trường tùy chọn hoặc mặc định ở server.
- R4: Điểm và "đạt" vẫn do máy khách gửi, server không chấm lại (rủi ro đã biết của FEAT-004). Nay "đạt" mở ra XP nên có động cơ gian lận: người dùng có thể gửi "đạt" giả để nhận XP. Chấp nhận ở bản này vì XP không đổi được thứ gì (không bảng xếp hạng, không quà); nếu sau này XP có giá trị thì phải chấm lại ở server. Giới hạn thiệt hại bằng D8 (mỗi cặp bài, mức chỉ một lần): tổng XP tối đa của một người bị chặn trên bởi (số bài x tổng XP ba mức).
- R5: Học viên chọn mức Dễ ít câu nên hoàn thành bài nhanh; chấp nhận theo yêu cầu của grace.
- R6: Cấu hình sai tay nhận XP quá cao hoặc đổi giá trị thường xuyên làm điểm không công bằng giữa người học sớm và muộn. Giảm bằng: giới hạn 0..1000, nhật ký thay đổi, quyền `xp.manage` hẹp, D10 không viết lại lịch sử.
- R7: Cộng XP chỉ một lần cho mỗi (bài, mức) có thể làm học viên thấy "làm lại không được gì" và mất động lực lặp lại. Đây là đánh đổi có chủ ý để chống cày; xem Q8.
- R8: Đổi mức hoặc cấu trúc cấp của bài (R2) có thể làm cặp (bài, mức) đã nhận XP không còn khớp nội dung; mặc định giữ XP đã nhận, không thu hồi.
- R9: Không cộng hồi tố (D9): học viên đã học nhiều trước đó thấy 0 XP và không thể kiếm XP từ các mức đã đạt (vì D8). Có thể gây thất vọng; xem Q9.
- R10: XP của khách tính trên máy bằng giá trị cấu hình lần tải gần nhất, có thể lệch với giá trị hiện tại ở server; và khách có thể sửa dữ liệu trên máy. Khi gộp, server là nguồn quyết định (AC46), nên số hiện ở máy khách có thể đổi sau khi đăng nhập. Cần báo rõ cho người dùng khi tổng đổi.
- R11: Cấu hình đổi trong lúc học viên đang làm bài: số "+XP" hiện ở màn kết quả là số server trả về lúc lưu, có thể khác số thấy ở màn chọn mức. Màn kết quả luôn theo số server.
- R12: Hai việc đang song song (FEAT-013 chưa chốt phần quyền): thêm `xp.manage` làm đổi bảng quyền và seed vai trò của FEAT-013; phải làm cùng hoặc sau FEAT-013 và cập nhật spec FEAT-013.

## 9. Câu hỏi mở
- Q1: Có hiện huy hiệu mức cao nhất đã đạt trên lộ trình không? Mặc định đề xuất: có, nhỏ.
- Q2: Bài chỉ có một mức thì vẫn hiện màn chọn mức, hay vào thẳng bài tập? Mặc định: vẫn hiện.
- Q3: Lần làm và tiến độ cũ (chưa có mức) xử lý ra sao? Mặc định: gán theo mức của cấp đã làm nếu truy được, nếu không thì coi là không có mức; bài đã "Hoàn thành" giữ "Hoàn thành" và mức cao nhất đã đạt = chưa rõ (không hiện huy hiệu).
- Q4: Câu `open` (không chấm) có tính vào số câu hiển thị ở thẻ mức không? Mặc định: có (D6). Mức chỉ có `open` thì luôn "Đạt" khi đã đối chiếu hết (FEAT-004 AC27); như vậy mức đó nhận XP ngay khi đối chiếu hết, grace có đồng ý không?
- Q5: Chuyển 14 bài tự động theo D1 hay content-agent chọn tay từng bài? Mặc định: tự động theo D1, người soạn rà sau.
- Q6: Có cho đặt tên hoặc mô tả riêng cho từng mức của một bài không? Mặc định: không, tên cố định Dễ / Vừa / Khó.
- Q7 (cần grace quyết, `NEEDS_DECISION`): Vai trò nào có `xp.manage` mặc định? Mặc định: chỉ Quản trị. Lựa chọn khác: thêm cho Biên tập, hoặc tạo vai trò riêng "Quản lý XP".
- Q8 (cần grace quyết): XP cộng **một lần** cho mỗi (bài, mức) ở lần đạt đầu (mặc định D8, chống cày), hay cộng **mọi lần đạt** (khuyến khích luyện lại nhưng cày được), hay mỗi lần đạt cộng nhưng giảm dần (phức tạp hơn, ngoài mặc định)?
- Q9 (cần grace quyết): Có cộng XP hồi tố cho lần đạt trước đây không? Mặc định: không (D9). Nếu có: cần chạy một lần tính theo cấu hình mặc định cho mọi mức đã đạt, và thêm AC cùng việc ở tasks.
- Q10: Nếu một mức đặt XP = 0: cho phép (mặc định D11, không thưởng) hay cấm (tối thiểu 1)? Khi 0, có tính là "đã nhận XP" cho cặp (bài, mức) không (nghĩa là sau này tăng lên thì người đã đạt lúc 0 vẫn không được cộng)? Mặc định: có tính là đã đạt, không cộng bù.
- Q11: Hiện "tối đa +X XP" trên thẻ ở màn chọn mức không? Mặc định: có (cần client đọc cấu hình XP công khai, không cần đăng nhập).
- Q12: Khi gộp XP khách vào tài khoản, số XP của mỗi cặp (bài, mức) mới lấy theo giá trị khách đã thấy trên máy, hay theo cấu hình hiện tại ở server? Mặc định: theo cấu hình hiện tại ở server (server là nguồn quyết định, chống sửa dữ liệu máy).
- Q13: Có giới hạn tổng XP hay "cấp bậc" (level) theo XP không? Mặc định: không (ngoài phạm vi); chip chỉ hiện tổng.
- Q14: Trang `/admin/xp` chỉ cấu hình ba mức chung toàn hệ thống. Có cần sau này cấu hình theo bài hoặc theo loại bài không? Mặc định: không.
