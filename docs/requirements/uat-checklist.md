# Danh sách nghiệm thu (UAT)

Phiên bản 1.0, 2026-12-21. Dùng khi grace hoặc người được giao kiểm tay trước khi công bố. Đánh dấu Đạt, Không đạt hoặc Bỏ qua; ghi chú lỗi. Mã TC trỏ về [test-plan.md](test-plan.md).

Môi trường: web production hoặc bản xem thử; tài khoản Google thật; tài khoản quản trị. Thiết bị: một máy tính, một điện thoại.

## A. Học viên (web)
| # | Việc kiểm | Mong đợi | KQ |
|---|---|---|---|
| A1 | Mở web chưa đăng nhập | Thấy `/welcome` | |
| A2 | Mở thẳng `/roadmap` | Chuyển về `/welcome` | |
| A3 | Đăng nhập Google | Vào Lộ trình, thấy tên và XP | |
| A4 | Xem ba tab | Ngữ pháp có bài; IELTS có thông báo trống | |
| A5 | Các trình độ không có bài | Hiện "Đang soạn" | |
| A6 | Mở một bài A1 | Lý thuyết đủ, tiếng Việt, ví dụ có dịch | |
| A7 | Bấm Luyện tập | Màn chọn Dễ/Vừa/Khó, có số câu và trạng thái | |
| A8 | Làm một mức, trả lời đúng hết | Màn kết quả "Đạt", cộng XP đúng cấu hình | |
| A9 | Làm lại cùng mức | Không cộng thêm XP | |
| A10 | Cố tình sai và để hết giờ | Tính sai, có giải thích, âm báo | |
| A11 | "Làm lại câu sai" | Không đổi trạng thái, không XP | |
| A12 | Thử đủ 7 loại bài (ít nhất một bài mỗi loại) | Chấm đúng, thao tác dễ | |
| A13 | Cuối mức: làm cấp khác / bài tiếp theo | Đi đúng nơi | |
| A14 | Trang Của tôi | XP, chuỗi, lịch sử khớp | |
| A15 | Cài đặt: tắt âm, chỉnh âm lượng, giảm chuyển động | Có hiệu lực, giữ sau tải lại | |
| A16 | Đăng xuất, đăng nhập lại | Tiến độ còn | |
| A17 | Tắt mạng khi nộp kết quả, bật lại | Kết quả vào sau khi có mạng | |
| A18 | Đăng nhập trên thiết bị thứ hai | Tiến độ đồng bộ | |
| A19 | Điện thoại màn hẹp 360 px | Không vỡ bố cục, nút bấm dễ | |
| A20 | Trang `/privacy` | Đọc được; **email liên hệ đã điền** (hiện chưa) | |

## B. Quản trị và soạn bài
| # | Việc kiểm | Mong đợi | KQ |
|---|---|---|---|
| B1 | Vào `/admin` bằng Google (email trong `ADMIN_EMAILS`) | Thấy menu đầy đủ | |
| B2 | Đăng nhập `/admin/login` đúng, sai | Đúng vào được; sai báo chung | |
| B3 | Sai mật khẩu 5 lần | Khóa 15 phút | |
| B4 | Tạo vai trò mới, gán cho một người | Người đó chỉ thấy mục đúng quyền | |
| B5 | Biên tập sửa nháp, gửi duyệt | Chuyển trạng thái "Chờ duyệt" | |
| B6 | Duyệt bài xuất bản | Học viên thấy bản mới | |
| B7 | Hai người sửa cùng nháp | Người sau nhận xung đột | |
| B8 | Lưu bài vi phạm quy tắc | Lỗi dưới ô sai, không lưu | |
| B9 | Đổi XP ở `/admin/xp` | Lần đạt kế tiếp dùng giá trị mới | |
| B10 | Xem Nhật ký | Có thao tác vừa làm | |
| B11 | Tài khoản không có quyền gõ thẳng URL admin | Bị từ chối | |

## C. Hạ tầng và vận hành
| # | Việc kiểm | Mong đợi | KQ |
|---|---|---|---|
| C1 | `GET /health`, `/health/db` | 200 | |
| C2 | Sau khi merge bài mới và chạy `content:seed` | Bài mới hiện trên Lộ trình | |
| C3 | Chạy `content:export` | Có đủ file JSON | |
| C4 | Workflow keepalive | Chạy xanh, API không ngủ lâu | |
| C5 | Lỗi hiển thị khi API đang thức dậy | Có thông báo dễ hiểu | |

## D. Mobile (khi kiểm máy thật)
| # | Việc kiểm | Mong đợi | KQ |
|---|---|---|---|
| D1 | Mở app qua Expo Go | Lộ trình hiện | |
| D2 | Đăng nhập Google | Thành công (cần Client ID Android/iOS) | |
| D3 | Làm một mức, nộp kết quả | XP và tiến độ lưu | |
| D4 | Đồng bộ với web | Cùng tiến độ | |
| D5 | Tab Của tôi | Số liệu đúng | |

## E. Chốt nghiệm thu
| Tiêu chí | Đạt |
|---|---|
| Mọi mục A, B đạt hoặc có lỗi đã ghi nhận mức Thấp | |
| Không có lỗi mức Chặn (sai điểm, mất dữ liệu, lỗ hổng quyền) | |
| `/privacy` đã điền và duyệt | |
| Người duyệt | grace: ______  Ngày: ______ |
