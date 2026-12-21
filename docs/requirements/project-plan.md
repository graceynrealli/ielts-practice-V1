# Kế hoạch và trạng thái dự án

Phiên bản 1.0, 2026-12-21. Tổng hợp trạng thái thật theo lịch sử `main` (PR đến #95) và ghi chú dự án. `docs/planning/board.md` ghi mọi việc là "chưa làm" và đã lỗi thời.

## 1. Tổ chức và quy trình
- Chủ sản phẩm: grace. Thực thi bởi các agent AI theo vai trò (pm, tech-lead, frontend, backend, content, reviewer).
- Quy trình: lập kế hoạch trong `docs/planning/features/FEAT-N/` (spec, api-contract, tasks) -> grace chốt -> mỗi việc một nhánh một PR -> reviewer -> CI xanh -> squash merge.
- Quy ước: commit Conventional Commits, không dòng nhắc Claude hay Co-Authored-By; nhánh `<loại>/<mã-task>-<nội-dung>`; không push thẳng `main`; không force-push nhánh người khác.

## 2. Trạng thái tính năng
| FEAT | Tên | Trạng thái | Ghi chú |
|---|---|---|---|
| 001, 002 | Schema bài, API nền | Xong | |
| 003 | Web Lộ trình, đăng nhập mock | Xong (gộp vào chuỗi PR sau) | |
| 004 | Luyện tập và chấm bài | Xong | 7 loại bài, giới hạn giờ, đạt = 100% |
| 005 | Đăng nhập Google, gộp khách | Xong | grace xác nhận đăng nhập Google chạy |
| 006 | Chuyển 13 bài HTML cũ | Xong | 14 bài đã chuyển và tăng độ khó |
| 007 | Tiến độ, "Của tôi", chuỗi | Xong | |
| 008 | Mô hình lộ trình 3 tab | Xong về mô hình; tab IELTS rỗng | |
| 009 | Mobile Expo | Một phần | có code; **chưa kiểm trên máy thật**; chưa có cổng đăng nhập, âm thanh, Cài đặt |
| 010 | Ôn tập lỗi sai | Chưa | giai đoạn 2 |
| 011 | Nội dung IELTS | Chưa | giai đoạn 2 |
| 012 | Kiểm tra đầu vào | Chưa | giai đoạn 3 |
| 013 | CMS bài học, RBAC | Xong | còn: khóa lạc quan khi xuất bản, nhật ký chi tiết |
| 014 | Mức Dễ/Vừa/Khó, XP | Xong | |
| 015 | Giống Duolingo | Một phần | xong web: cổng đăng nhập, âm thanh, Cài đặt, kết thúc mức; chưa: mobile, admin âm thanh/lời cổ vũ, XP lặp lại, mục tiêu ngày, đóng băng chuỗi, XP tuần, hộp "Thời gian", dọn mã khách (T015-2) |
| 016 | Đăng nhập quản trị bằng mật khẩu | Xong | chưa kiểm bằng trình duyệt và Postgres thật tại thời điểm PR |
| 017 | Phân trang admin, bảng cấp/lộ trình | Kế hoạch | chưa làm |
| Nội dung | Lộ trình ngữ pháp A1 đến C2 | Một phần | 40 bài: A1 16, A2 11, B1 10, B2 1, C1 1, C2 1; còn theo `grammar-roadmap.md` |
| Tài liệu | BRD, SRS và bộ liên quan | PR này | chờ grace duyệt |

## 3. Giai đoạn và mốc
| Mốc | Nội dung | Trạng thái |
|---|---|---|
| M0 Nền tảng | monorepo, CI, schema | Xong |
| M1 MVP web | học trọn bài, tiến độ, đăng nhập | Xong |
| M2 Quản trị nội dung | CMS, RBAC, đăng nhập quản trị | Xong |
| M3 Động lực | mức, XP, âm thanh, cổng đăng nhập | Xong (web) |
| M4 Nội dung A1 đến B1 | 37 bài | Xong |
| M5 Mobile đạt web | kiểm máy thật, cổng đăng nhập, âm thanh, Cài đặt | Chưa |
| M6 Giữ chân | ôn lỗi sai, mục tiêu ngày, đóng băng chuỗi, XP tuần | Chưa |
| M7 IELTS | nội dung tab IELTS, kiểm tra đầu vào | Chưa |
| M8 Công khai | `/privacy` hoàn chỉnh, xóa tài khoản, giám sát, store | Chưa |

Chưa có ngày dự kiến; **[Giả định]** grace đặt thứ tự ưu tiên (BRD mục 9, câu 4). Công cụ `estimate` có thể dùng để ước lượng công sức khi grace chốt.

## 4. Việc tồn đọng (backlog đề xuất, ưu tiên cao đến thấp)
| # | Việc | Loại | Lý do |
|---|---|---|---|
| 1 | Điền email `/privacy`, duyệt chính sách | grace | rủi ro R10 |
| 2 | Đổi mật khẩu quản trị đã lộ | grace | R04 |
| 3 | Kiểm mobile trên máy thật | grace + frontend | R02 |
| 4 | Nghe thử 9 âm thanh | grace | R12 |
| 5 | Quy trình `content:seed/update` sau khi merge bài mới | backend/ops | R05 |
| 6 | Quyết định đăng ký email cho học viên | grace | BRD Q1 |
| 7 | FEAT-015 phần còn lại | frontend, backend | giữ chân |
| 8 | FEAT-017 phân trang admin | frontend, backend | khi số bài nhiều |
| 9 | Bài B1 đến C2 còn thiếu, tab IELTS | content | R08 |
| 10 | Giám sát lỗi, quét phụ thuộc và bí mật, e2e CI | ops | R16, R17, bảo mật |
| 11 | Xóa tài khoản tự phục vụ | backend, frontend | trước khi lên store |
| 12 | Khóa lạc quan khi xuất bản, nhật ký chi tiết | backend | độ tin cậy CMS |

## 5. Thống kê mã (tham khảo, 2026-12-21)
Số file test: shared 16, api 14, web 26, mobile 32 (tổng khoảng 88). 40 file bài. 6 migration. Khoảng 95 PR đã gộp vào `main`.

## 6. Quản trị thay đổi
Đổi phạm vi hoặc hợp đồng: dừng, báo, sửa ở bước lập kế hoạch (CLAUDE.md). Quyết định kiến trúc lớn ghi ADR. Thay đổi tài liệu yêu cầu đi cùng PR đổi hành vi (SRS, test-plan, traceability).
