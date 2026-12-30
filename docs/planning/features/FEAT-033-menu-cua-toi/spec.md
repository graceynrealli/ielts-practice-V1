# FEAT-033 · Menu "Của tôi" gọn lại (web)

Trạng thái: grace đã duyệt design và chốt làm (31/12/2026). Design: artifact "Của tôi - đề xuất menu mới".
Phạm vi: `apps/web`, kèm một trường mới ở API khóa từ vựng. Mobile chưa làm.

## Vì sao
- Trang "Của tôi" trên điện thoại dài, mọi thứ ngang hàng nhau.
- "Học tiếp" chỉ xét lộ trình Ngữ pháp: từ vựng đang học dở không hiện.
- Header điện thoại chật (XP, bánh răng, avatar, tab Quản trị).

## Quyết định
| Nội dung | Cách hiện |
|---|---|
| Tên, email | Thẻ hồ sơ riêng ở đầu trang, avatar to |
| Học tiếp | Một thẻ, tối đa 2 mục: mục học gần nhất có nút, mục còn lại là một dòng |
| XP, chuỗi học, số bài xong | Ba ô màu cạnh nhau |
| Tuần này | Thẻ nhỏ dưới ba ô |
| Tiến độ theo trình độ, Lịch sử làm bài, XP theo cấp | Dòng trong nhóm "Học tập", mở trang riêng |
| Âm thanh và hiệu ứng, Quyền riêng tư, Quản trị (khi có quyền) | Dòng trong nhóm "Cài đặt" |
| Đăng xuất | Nút bo tròn có icon ở cuối trang |
| Dòng menu | Icon trong ô vuông bo góc; dòng tiến độ tên "Theo trình độ" |
| Số "lần làm bài" ở thẻ số, nút "Xem lộ trình" | Bỏ |

Header **dưới 640px**: ẩn bánh răng, avatar và tab Quản trị (đã có trong "Của tôi"). Màn rộng giữ nguyên. Chip streak giữ nguyên.

## Quy tắc "Học tiếp"
1. Lộ trình bài (ngữ pháp, CEFR, IELTS): một lộ trình được tính khi có ít nhất một bài đã học. Mục của nó là bài tiếp theo (`nextLesson`), thời điểm là lần học gần nhất trong lộ trình.
2. Lộ trình chỉ gồm các bài đã nằm trong một lộ trình xếp trước thì bỏ (bài dùng chung không hiện hai lần). Bằng nhau về thời điểm thì theo thứ tự ngữ pháp, CEFR, IELTS.
3. Từ vựng: bộ từ được tính khi đã xong ít nhất một phần và còn bài chưa học thẻ. Mục của nó là bài mở đầu tiên chưa học thẻ.
4. Sắp theo thời điểm, mới nhất trước, lấy tối đa 2.
5. Chưa học gì: bài đầu tiên của lộ trình ngữ pháp. Học hết: thông báo đã học hết.

## Ngoài phạm vi
Lưu vị trí đang học giữa một bài từ vựng; mobile; đổi trang Cài đặt.

## Tiêu chí chấp nhận
- AC1: `/me` có tên và email của tài khoản; khách thấy lời nhắc đăng nhập như trước.
- AC2: Đang dở cả ngữ pháp và từ vựng thì thấy cả hai, mục học gần nhất có nút "Học tiếp".
- AC3: Chỉ học một loại thì không có dòng phụ; chưa học gì thì nút "Bắt đầu học".
- AC4: Ba dòng "Học tập" mở đúng trang, mỗi trang có nút quay lại.
- AC5: Dòng "Quản trị" chỉ hiện khi tài khoản có quyền.
- AC6: Đăng xuất từ `/me` hoạt động, vẫn hỏi khi còn kết quả chưa gửi.
- AC7: Dưới 640px header không còn bánh răng, avatar, tab Quản trị; từ 640px vẫn còn. Gộp dữ liệu khách sau đăng nhập vẫn chạy.
- AC8: Không tràn ngang ở 440, 390, 360, 320px.
- AC9: Không tải được dữ liệu từ vựng thì trang vẫn dùng được, chỉ thiếu mục từ vựng.
