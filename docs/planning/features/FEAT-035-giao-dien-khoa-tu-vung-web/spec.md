# FEAT-035: Giao diện học khoá từ vựng CEFR trên web

Trạng thái: **đã chốt và làm xong ngày 31/12/2026**. Thiết kế đã duyệt ngày 31/12/2026: https://claude.ai/artifact/5Gpok8Ewvj2CfxPEdkd6fg

## 1. Mục tiêu
Người học trên web đi được trọn luồng theo thiết kế đã duyệt: tab CEFR → đường học của bộ từ → chọn chế độ → học thẻ → bài tập → kết quả → xem lại. FEAT-031 mới dựng khung, chưa có giao diện này.

## 2. Phạm vi
- Chỉ web. App (mobile) giữ giao diện cũ, nhưng sẽ thấy bộ A1 đã gộp. Làm app là việc sau.
- Gộp nội dung A1 (bộ viết tay và 16 bộ theo chủ đề) thành **một** bộ.
- Không đổi API, không đổi database.

## 3. Cách làm đã cân nhắc (chỗ đặt bảng chọn chế độ)
| Cách | Được | Mất |
|---|---|---|
| **A. Bảng nằm trên trang đường học; màn học ở `/course/lessons/[id]?mode=` (chọn)** | Đúng thiết kế (bảng trượt, cột phải); không cần tải thẻ để mở bảng | Bảng dùng ở hai nơi |
| B. Giữ menu ở trang bài như hiện nay, chỉ đổi màu | Ít việc | Không giống thiết kế |
| C. Toàn bộ trong một trang đường học | Chuyển màn mượt | Trang rất nặng, mất đường dẫn riêng của bài |

## 4. Quy tắc
- R1: Bộ A1 có mã `cefr-a1-basic`, tên "Từ vựng cơ bản A1". Bài 1 là bài viết tay "Chào hỏi"; các bài sau theo thứ tự chủ đề hiện có. Tên bài là tên chủ đề; số bài giao diện tự thêm ("Bài 2" + "Con người"). Tổng 92 bài, 1.092 thẻ, nội dung thẻ không đổi.
- R2: Tab CEFR có bộ đã đăng thì hiện: khung "TỪ VỰNG CEFR" kèm mascot, mỗi bộ một dòng (số thẻ, số bài, % đã học), cấp A1-B2 chưa có bộ hiện "Sắp có". Chưa có bộ nào thì giữ lộ trình ngữ pháp như cũ (FEAT-031 R4).
- R3: % đã học = số bài đã học hết thẻ / tổng số bài, làm tròn.
- R4: Đường học: mỗi bài một ô (Bài N, chủ đề, số thẻ, ★ x/4), ba trạng thái đã xong / đang học / chưa mở. "Đang học" là bài đã mở đầu tiên chưa học hết thẻ; trang tự cuộn tới đó.
- R5: Bấm ô đã mở: điện thoại hiện bảng trượt từ dưới, màn hình từ 860px hiện cột phải (mặc định là bài đang học). Bốn ô: Học thẻ, Bài tập (khoá đến khi học hết thẻ), Nghe viết và Luyện nói ("Sắp có"); chọn hướng Từ→Nghĩa hoặc Nghĩa→Từ.
- R6: Trên điện thoại, các trang `/course/*` ẩn thanh đầu trang chung, dùng thanh riêng có nút quay lại hoặc ✕.
- R7: Màn thẻ: thanh tiến độ theo số thẻ đã lật, thẻ xếp chồng, nút nghe, Lật thẻ, Trước/Sau, "Hoàn tất bài" khi đã lật hết. Nút "?" mở hướng dẫn ngắn.
- R8: Xong học thẻ: mascot, XP nhận được, Luyện tập / Về lộ trình / Xem lại thẻ.
- R9: Bài tập: chọn Dễ/Vừa/Khó, câu trắc nghiệm có nhãn A, B, C, D (mức Khó vẫn có câu gõ từ), báo đúng/sai, "Tiếp". Cách chấm giữ nguyên, server chấm.
- R10: Kết quả: %, số câu đúng, XP; Về lộ trình / Làm lại bài / Xem lại bài làm. Dưới 80% vẫn xem lại được, mascot buồn, "Chưa đạt, thử lại nhé".
- R11: Giữ đủ các thông báo lưu hiện có (đang lưu, chưa lưu được + Thử lại, chưa đăng nhập, bài vừa cập nhật).
- R12: Mở thẳng đường dẫn của bài chưa mở thì hiện "Chưa mở" và nút về đường học; `?mode=quiz` khi chưa học hết thẻ thì hiện bảng chọn.

## 5. Chỗ khác với bản thiết kế
- Thẻ "Phát âm" không có trong bản vẽ; giữ lại, chuyển xuống dưới danh sách cấp để không mất tính năng.
- Bản vẽ không có màn học cho máy tính: dùng cùng bố cục điện thoại, canh giữa, giữ thanh đầu trang.
- Con số trong bản vẽ (XP, %) chỉ để minh hoạ.

## 6. Chưa làm
Lưu từ, "Tra từ", tạm dừng và học tiếp đúng thẻ, đếm giờ, tìm kiếm, Nghe viết, Luyện nói, giao diện app.

## 7. Lưu ý vận hành
- Production hiện chưa đăng bộ từ nào, nên đổi mã bộ lúc này không mất tiến độ của ai.
- Chỉ nhập và đăng bộ A1 trên production **sau khi** cả 5 PR đã merge.
- Giới hạn 100 bài một bộ: A1 còn vừa (92); A2 sẽ vượt, phải nâng giới hạn hoặc chia bộ khi làm A2.

## 8. Nghiệm thu
- AC1: `content/courses` chỉ còn một file A1, 92 bài, 1.092 thẻ, nhập được một lần.
- AC2: Ảnh chụp bản chạy thử ở 390px và 1280px khớp bố cục các màn đã duyệt, trừ mục 5.
- AC3: Đi trọn luồng bằng tài khoản thử: học thẻ nhận XP, mở bài 2, làm bài tập, xem lại.
- AC4: Người chưa học bài 1 không vào học được bài 2.
- AC5: Test, typecheck, lint xanh.
