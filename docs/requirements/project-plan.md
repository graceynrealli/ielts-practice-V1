# Kế hoạch và trạng thái dự án

Phiên bản 1.1, 02/01/2027. Trạng thái lấy từ `tasks.md` của từng FEAT, đối chiếu mã nguồn và lịch sử `main` (đến PR #224); không dựa riêng vào dòng "Trạng thái" đầu spec vì nhiều dòng đã cũ. Không chạy test hay thử tay khi lập tài liệu này. `docs/planning/board.md` đã lỗi thời.

## 1. Tổ chức và quy trình
- Chủ sản phẩm: grace. Thực thi bởi các agent AI theo vai trò (pm, tech-lead, frontend, backend, content, reviewer).
- Quy trình: lập kế hoạch trong `docs/planning/features/FEAT-N/` (spec, api-contract, tasks) -> grace chốt -> mỗi việc một nhánh một PR -> reviewer -> CI xanh -> merge.
- Quy ước: commit Conventional Commits, không đồng tác giả tự động; nhánh `<loại>/<mã-task>-<nội-dung>`; không push thẳng `main`; không force-push nhánh người khác.

## 2. Trạng thái tính năng
"Xong" = code trên `main`. Xong không đồng nghĩa đã thử trên thiết bị thật hay trên production.

| FEAT | Tên | Trạng thái | Ghi chú |
|---|---|---|---|
| 001, 002 | Schema bài, API nền | Xong | không có thư mục kế hoạch |
| 003 | Web Lộ trình, đăng nhập mock | Xong | không có thư mục kế hoạch |
| 004 | Luyện tập và chấm bài | Xong | e2e trình duyệt (T004-7) chưa làm |
| 005 | Đăng nhập Google, gộp khách | Xong | thêm hướng dẫn cho trình duyệt trong app, khôi phục phiên khi API ngủ; chưa có e2e web (T005-7) |
| 006 | Chuyển bài HTML cũ | Xong | |
| 007 | Tiến độ, "Của tôi", chuỗi | Xong | giao diện "Của tôi" thay ở FEAT-033 |
| 008 | Mô hình lộ trình 3 tab | Xong | tab IELTS chưa có bài; vị trí bài nay do FEAT-038 quản |
| 009 | Mobile Expo | Một phần | có lộ trình, bài, luyện tập, game, đấu, khoá thẻ, IPA, Trang chủ; **chưa kiểm máy thật**; chưa có cổng đăng nhập, âm thanh, Cài đặt |
| 010 | Ôn tập lỗi sai | Chưa | |
| 011 | Nội dung IELTS | Chưa | |
| 012 | Kiểm tra đầu vào | Chưa | |
| 013 | CMS bài học, RBAC | Xong | nhật ký chưa ghi chi tiết thay đổi |
| 014 | Mức Dễ/Vừa/Khó, XP | Xong | web và mobile |
| 015 | Giống Duolingo | Một phần | xong web: cổng đăng nhập, âm thanh, Cài đặt, kết thúc mức; chưa: mobile, admin âm thanh, XP lặp lại, mục tiêu ngày, đóng băng chuỗi, XP tuần |
| 016 | Đăng nhập quản trị bằng mật khẩu | Xong | thêm nút vào admin ở thẻ đăng nhập (PR #224) |
| 017 | Phân trang admin, bảng cấp/lộ trình | Được thay thế phần lớn | FEAT-038 đã làm tìm/lọc/phân trang, bảng khoá và thang cấp độ; không làm theo `tasks.md` của 017. **[Giả định]** grace xác nhận đóng |
| 018 | Phát âm và IPA | Một phần | trang `/phat-am` web và mobile, âm thanh, khối `pronunciation` trong schema và hiển thị: xong. **Chưa bài nào dùng khối này** (T018-5, T018-8); mẫu soạn ở admin (T018-7) **[TBD]** mức hoàn thiện |
| 019 | Trò chơi (khung, Lật thẻ, Tìm từ) | Xong | Lật thẻ nhiều chặng, 4 kiểu bàn; phần Ghép chữ do FEAT-022 thay |
| 020 | (không có) | [N/A] | không có thư mục, không thấy commit |
| 021 | Game Bắn chữ | Xong code | API, web, app đã có; bảng kiểm tay `acceptance.md` chưa đánh dấu; chưa thấy ghi kết quả thử iPhone |
| 022 | Ghép chữ mới | Một phần | luật, API, web, mobile xong; kho từ có A1 308, A2 86, chưa có B1 (C02 đặt mục tiêu A2 >= 300, C03 chưa làm) |
| 023 | Duyệt bài an toàn | Một phần | T1, T2 đã merge (PR #162); **T3 chặn tự duyệt chưa làm** (chưa có `editor_ids`), chờ Q2, Q3 |
| 024 | Ghép chữ đấu online | Xong | kiểm chéo local 24/12/2026; còn thử iPhone, Android, production |
| 025 | Giao diện Lộ trình web | Xong | đã merge; báo cáo nghiệm thu T10 **[TBD]** |
| 026 | Header mobile web | Xong | đã merge đến T4; nghiệm thu T5 **[TBD]** |
| 027 | Quản trị từ vựng | Xong | mở rộng tiếp ở FEAT-038 (cụm từ, chủ đề, CSV) |
| 028 | Nhập/xuất bài học JSON | Xong | màn nhập gộp chung bài và bộ thẻ ở FEAT-038 |
| 029 | Lật thẻ đấu online | Xong code | PR #177-#180, bật mặc định; kiểm chéo (T5) chưa thấy ghi kết quả |
| 030 | Tìm từ đấu online | Xong code | như trên |
| 031 | Khoá từ vựng CEFR | Xong | web, mobile, admin |
| 032 | Cấu hình thưởng XP game | Xong | T1-T7; XP game đã cộng vào tổng XP |
| 033 | Menu "Của tôi" | Xong | nghiệm thu local 31/12/2026 |
| 034 | Tạo thẻ từ vựng | Một phần | công cụ dựng thẻ và A1 (92 bài, 1092 thẻ) xong; A2, B1, B2 chưa |
| 035 | Giao diện khoá từ vựng web | Xong | mobile giữ giao diện cũ |
| 036 | Trang chủ và menu | Xong | web và app; chưa chạy trên thiết bị, ảnh chụp chưa được xem |
| 037 | Thêm thẻ thủ công | Xong | |
| 038 | Quản trị theo khoá học | Code đã merge (PR #222) | 4 đợt: khung admin, khoá/nhóm/thang cấp độ, trình soạn và nhập, kho từ và chủ đề; chưa thấy ghi nghiệm thu; `tasks.md` không đánh dấu tiến độ |
| Nội dung | Lộ trình ngữ pháp A1 đến C2 | Một phần | 40 bài: A1 16, A2 11, B1 10, B2 1, C1 1, C2 1 |
| Tài liệu | BRD, SRS và bộ liên quan | Đang cập nhật | BRD/SRS viết lại theo template; chờ grace duyệt |

## 3. Giai đoạn và mốc
Giai đoạn theo BRD mục 8.2.

| Giai đoạn | Nội dung | Trạng thái |
|---|---|---|
| 0. Nền tảng | monorepo, CI, schema, API | Xong |
| 1. MVP web + mobile | MOD-01..04, MOD-13 | Xong code; mobile còn BAC-09 (thiết bị thật) |
| 1b. Quản trị và động lực | MOD-09, XP, âm thanh, cổng đăng nhập | Xong trừ FEAT-023 T3 |
| 2. Từ vựng, game, IPA | MOD-05..08 | Gần xong code; còn nội dung (từ B1, thẻ A2-B2, bài phát âm), nghiệm thu đấu online và FEAT-038 |
| 3. Giữ chân và cá nhân hoá | MOD-10..12, phần còn lại FEAT-015 | Chưa; ngày `[TBD]` |
| 4. Mở rộng | Store, nghe/nói, AI chấm viết, thanh toán | Chưa lập kế hoạch |

Ngày mốc: `[TBD]`. Thứ tự ưu tiên: **[Giả định]**, grace chốt (`Q-03`).

## 4. Backlog đề xuất (ưu tiên cao đến thấp)
| # | Việc | Người | Lý do |
|---|---|---|---|
| 1 | Làm FEAT-023 T3 (chặn tự duyệt); chốt Q2, Q3, `Q-11` | grace, backend | BR-05, AC-13 chưa đạt |
| 2 | Điền email ở `/privacy`, duyệt chính sách | grace | R10 |
| 3 | Đổi mật khẩu quản trị đã lộ | grace | R04 |
| 4 | Kiểm mobile, game, đấu online trên máy thật | grace, frontend | R02, R22 |
| 5 | Nghiệm thu FEAT-038 trên môi trường có dữ liệu thật; sao lưu trước migration | backend | R20 |
| 6 | Xác nhận API đang chạy ở Fly.io; sửa hoặc tắt `keepalive.yml` và `render.yaml` còn nhắc Render | ops | R24 |
| 7 | Chạy test Postgres trong CI; thêm smoke e2e trình duyệt | ops | R17, R20 |
| 8 | Giám sát lỗi, uptime; quét bí mật và phụ thuộc | ops | R16, R04 |
| 9 | Nội dung: từ B1 và thêm A2, thẻ A2-B2, bài phát âm, bài B2-C2, IELTS | content | R08, R21 |
| 10 | Xoá tài khoản tự phục vụ (FR-83) | backend, frontend | bắt buộc trước khi lên store |
| 11 | FEAT-015 phần còn lại, giao diện thẻ mới và âm thanh/Cài đặt trên mobile | frontend | giữ chân, ngang bằng |
| 12 | FEAT-010, 012; nhật ký chi tiết | pm | giai đoạn 3 |

## 5. Thống kê mã (02/01/2027)
File test: `packages/shared` 64, `apps/api` 44, `apps/web` 108, `apps/mobile` 50, `scripts` 1 (tổng 267). 40 file bài, 1 file bộ thẻ, 19 migration (đến `0018_topics`, có hai migration mang số 0012).

## 6. Quản trị thay đổi
Đổi phạm vi hoặc hợp đồng: dừng, báo, sửa ở bước lập kế hoạch (CLAUDE.md). Quyết định kiến trúc lớn ghi ADR. Đổi hành vi thì cập nhật SRS, test-plan, traceability trong cùng PR, và đánh dấu tiến độ trong `tasks.md`.
