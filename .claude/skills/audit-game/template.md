# Khung báo cáo một game

```markdown
# Report 2: <Tên game> (`<khoá>`)

Ngày, commit nền. Spec trên main; spec chưa merge (ghi rõ đã duyệt hay chờ chốt).

## A. Tổng quan
| Mục | Hiện trạng | Nhãn | Evidence |
|---|---|---|---|

## B. ... N.   (mỗi nhóm một mục, không bỏ nhóm nào)
```

## Nhãn
| Nhãn | Nghĩa |
|---|---|
| XM | Đã có, đã xác minh bằng code hoặc test |
| CXM | Đã có, chưa xác minh đủ (chưa chạy thật, chưa đo) |
| CTK | Chưa triển khai |
| CĐT | Chưa có đặc tả |
| MT | Spec và code mâu thuẫn |
| PO | Cần PO quyết |

"XM" không gồm trình duyệt, production, DB thật, điện thoại trừ khi đã chạy thật. Kết luận quan trọng phải có `file:dòng`, tên test hoặc số đo. Nhóm không áp dụng vẫn ghi mục và lý do.

## 14 nhóm và câu hỏi phải trả lời
| Nhóm | Phải trả lời |
|---|---|
| A. Tổng quan | tên, mục đích, gameplay, người chơi, bắt đầu, kết thúc, chế độ, game gốc |
| B. Cấu trúc | số level, chapter, stage; số thử thách; mở khoá; hoàn thành; bỏ qua, chơi lại; endless |
| C. Nội dung | số từ; chủ đề; đa dạng; phân bố theo level; trùng lặp; đáp án và biến thể; thêm, sửa, gỡ; nội dung hết phù hợp |
| D. Thời gian | mỗi ván, mỗi câu; đếm ngược; hết giờ; cộng trừ; tạm dừng; gia hạn; theo độ khó |
| E. Gợi ý | có không; loại; số ban đầu, tối đa; điều kiện; bổ sung; giãn cách; bị trừ gì; khi hết; mua thêm |
| F. Thắng thua | thắng; thua; số lần sai; mạng; hết giờ; chơi tiếp; hồi sinh, retry; kết thúc bất thường |
| G. Điểm thưởng | công thức; theo độ khó, thời gian; thưởng phạt; ảnh hưởng gợi ý; sao, huy hiệu; thưởng level; streak, xếp hạng |
| H. Độ khó | mức; cách xác định; quy tắc tăng; cân bằng dễ, vừa, khó; điều chỉnh; giữa các level |
| I. Tiến trình | lưu; level hiện tại, cao nhất; kết quả ván; đồng bộ; reset; khôi phục; cập nhật phiên bản |
| J. Trạng thái | các trạng thái thật trong code và điều kiện chuyển (không áp sẵn một bộ cho mọi game) |
| K. UX/UI | màn trước, trong, kết quả; điểm, giờ, gợi ý, tiến độ; thao tác; loading, rỗng, lỗi; xác nhận thoát, chơi lại; cỡ màn hình |
| L. Lỗi và biên | mất mạng; server lỗi; thoát đột ngột; bấm liên tục; request trùng; hết giờ lúc gửi; dữ liệu hỏng, thiếu, trùng; lệch giờ; khôi phục; gian lận |
| M. Monetization | quảng cáo, vật phẩm, tiền ảo, mua lượt, premium, giao dịch lỗi |
| N. Vận hành | trạng thái game; bật tắt; quản lý level, nội dung; phát hành level; cấu hình; thống kê, analytics, feedback; đổi được mà không phát hành app |

## Một phát hiện (ghi ở `04-gap-analysis.md`)
ID, game/module, mô tả, hiện tại, kỳ vọng (chỉ khi có căn cứ), evidence, tác động, đề xuất, PO cần quyết: YES/NO.

Mức: CRITICAL (mất dữ liệu học, lộ bí mật, game không chạy), HIGH (hỏng trải nghiệm hoặc rủi ro phát hành lớn), MEDIUM, LOW.

## Một quyết định (ghi ở `05-po-decisions.md`)
Câu hỏi; các phương án; được và mất; ảnh hưởng gameplay; ảnh hưởng frontend, backend, database. Không đánh dấu phương án nào là đã chọn.
