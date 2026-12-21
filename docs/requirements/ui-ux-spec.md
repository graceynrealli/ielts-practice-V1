# Đặc tả giao diện và trải nghiệm (UI/UX)

Phiên bản 1.0, 2026-12-21. Tổng hợp từ code (`apps/web`, `apps/mobile`, `packages/shared/src/design-tokens.ts`) và FEAT-015. Mockup do grace duyệt nằm ở các artifact đã đăng trong dự án; ảnh chụp kiểm tra nằm trong `ielts-e2e/` ở thư mục dự án.

## 1. Nguyên tắc
1. Giống Duolingo ở cảm giác: thân thiện, ít chữ, phản hồi tức thì, âm thanh, chuỗi ngày, XP (grace chốt ở FEAT-015).
2. Tiếng Việt cho hướng dẫn và giải thích; tiếng Anh cho câu hỏi, ví dụ.
3. Mobile-first: dùng tốt trên điện thoại, một tay, 10 đến 15 phút.
4. Không chỉ dựa vào màu để báo đúng sai: luôn kèm biểu tượng và chữ.
5. Tôn trọng giảm chuyển động của hệ thống.
6. Không dùng "tim" (hearts) hay hình phạt kiểu mất tim.

## 2. Hệ thống thiết kế (design tokens)
Nguồn: `design-tokens.ts`, kiểm bằng `tokens.test.ts` để web và mobile giống nhau.
| Nhóm | Giá trị |
|---|---|
| Phông chữ | Nunito (mobile dùng `@expo-google-fonts/nunito`) |
| Màu chính | mint `#22b573` (đậm `#128a54`), sun `#ffc21a` (`#d99a00`), sky `#3aa0ff` (`#1c72c4`), red `#ff5a4e` (`#c93a30`) |
| Nền, thẻ, viền, chữ | bg `#eef6ef`, card `#ffffff`, line `#d6e3d9`, ink `#1e2b25` |
| Nền nhạt | sunSoft `#fff3cc`, redSoft `#ffe4e1`, mintSoft `#dff6e9`, skySoft `#e1f0ff` |
| Khối nút | cạnh dưới dày 5, độ lún khi bấm 4 (kiểu nút 3D) |
| Bo góc | md 18, lg 22 |
| Vùng chạm tối thiểu | 48 px |
| Linh vật | "Mầm" với các trạng thái (vui...) |
Ý nghĩa màu: mint = đúng, thành công; red = sai; sun = XP, chuỗi, nhấn mạnh; sky = thông tin, liên kết.
**[Giả định]** Tỷ lệ tương phản chưa kiểm theo WCAG; cần audit (NFR-11).

## 3. Sơ đồ điều hướng
```
/welcome --(đăng nhập)--> /roadmap
/roadmap -> /lessons/[slug] (lý thuyết, theo từng bước) -> Luyện tập -> chọn mức
          -> làm bài (Phần 1/2...) -> kết quả -> kết thúc mức
                -> làm cấp khác | bài tiếp theo | làm lại câu sai
/me (Của tôi)  /settings (Cài đặt)  /privacy
/admin (đăng nhập riêng /admin/login): lessons, people, xp, audit
```
Thanh điều hướng chính trên web (`main-nav`), thanh tab dưới trên mobile (Lộ trình, Của tôi; thiết kế lại ở PR #92).

## 4. Đặc tả từng màn
### 4.1 Chào mừng (`/welcome`)
Linh vật, lời giới thiệu, nút "Đăng nhập với Google", liên kết `/privacy`. Mobile (hẹp) và desktop có bố cục riêng. Lỗi đăng nhập hiện thông báo ngay tại màn.

### 4.2 Lộ trình (`/roadmap`)
- Tab Ngữ pháp / CEFR / IELTS (tham số `?track=`).
- Mỗi trình độ A1 đến C2 là một nhóm có tiêu đề, tiến độ (đã xong/tổng), danh sách bài (`lesson-row`) với trạng thái.
- Nút "Học tiếp". Tiêu đề trang hiển thị XP, chuỗi (`header-stats`), chấm tuần (`week-dots`).
- Trạng thái rỗng: "Đang soạn" khi trình độ chưa có bài; tab IELTS rỗng có thông báo.

### 4.3 Bài học (`/lessons/[slug]`)
- Lý thuyết chia bước (`lesson-stepper`), mỗi khối `text`, `table`, `example`, `tip`. Tiêu đề bài ghim khi cuộn (PR #91).
- Cuối lý thuyết: nút "Luyện tập" mở chọn mức.
- Chọn mức: tối đa 3 thẻ Dễ/Vừa/Khó; mỗi thẻ có số câu, XP của mức, trạng thái chữ + biểu tượng.

### 4.4 Làm bài
- Thanh tiến trình theo câu, đồng hồ đếm ngược mỗi câu.
- Mỗi loại bài có điều khiển riêng: chọn đáp án, chạm từ, ô gõ, ghép từ, chạm rồi gõ sửa.
- Sau khi trả lời: khối phản hồi đúng/sai (màu + biểu tượng + chữ), lời giải thích, nút "Tiếp tục".
- Chuỗi đúng liên tiếp: âm "combo" ở 5 và 10 câu.
- Bài lớn chia "Phần 1/2".
- Hết giờ: âm `timeout`, tính sai, hiện đáp án.

### 4.5 Kết quả và kết thúc mức
- Điểm %, đạt hay chưa, XP nhận (ẩn nếu 0), câu sai và nút "Làm lại câu sai".
- Kết thúc mức: lựa chọn "làm cấp khác" (khó hơn, dễ hơn, làm lại) hoặc "sang bài tiếp theo" (mở trang lý thuyết bài kế).
- Âm `levelPass`, `levelFail`, `perfect` tương ứng.

### 4.6 Của tôi (`/me`)
Tổng XP và XP theo mức, chuỗi hiện tại và dài nhất, số bài hoàn thành, lịch sử làm bài gần đây.

### 4.7 Cài đặt (`/settings`)
Bật tắt âm thanh, thanh âm lượng (0 đến 100, mặc định 80), chuyển động (Theo hệ thống / Bật / Tắt). Lưu cục bộ ngay.

### 4.8 Quản trị (`/admin`)
Bố cục riêng, menu theo quyền: Bài học, Người dùng và quyền, XP, Nhật ký. Soạn bài: form theo từng loại bài, lỗi hiện dưới từng ô (PR #76), chọn mức cho từng cấp, trạng thái phiên bản (Nháp, Chờ duyệt, Đã xuất bản). Xem `admin-guide.md`.

## 5. Trạng thái và thông báo
| Tình huống | Hành vi |
|---|---|
| Đang tải | khung chờ hoặc chỉ báo, không để trống |
| Mất mạng khi gửi kết quả | không báo lỗi chặn; kết quả xếp hàng, tự gửi lại |
| 401 | về `/welcome` |
| 403 trong admin | thông báo không đủ quyền; ẩn mục menu không có quyền |
| Xung đột phiên bản khi soạn | báo tải lại, không ghi đè |
| Lỗi API khởi động nguội | **[Giả định]** hiển thị thông báo thử lại; chưa kiểm cụ thể màn nào |

## 6. Âm thanh
9 sự kiện: tap, correct, wrong, timeout, combo5, combo10, levelPass, levelFail, perfect (file `.mp3` sinh bằng `scripts/generate-sounds.py`). Mặc định bật. **Chưa có người nghe thử** (theo ghi chú dự án). Cấu hình âm thanh qua admin là kế hoạch (FEAT-015, chưa làm).

## 7. Tiếp cận (accessibility)
Mục tiêu: điều khiển bàn phím trên web, nhãn cho biểu tượng, đúng/sai không chỉ bằng màu, vùng chạm 48 px, giảm chuyển động. Chưa audit chính thức (xem test-plan mục 6).

## 8. Khoảng trống giao diện
Mobile chưa có cổng đăng nhập, Cài đặt, âm thanh, màn kết thúc mức kiểu mới; chế độ tối chưa có; chưa bản địa hóa ngôn ngữ khác; ảnh chụp mockup nằm ngoài repo.
