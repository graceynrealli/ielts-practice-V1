# Kế hoạch sản phẩm IELTS Practice

Thư mục này là nơi duy nhất ghi kế hoạch. Đọc theo thứ tự: `product-brief.md` -> bảng dưới -> spec từng feature.

- Yêu cầu gốc và quyết định của grace: [00-yeu-cau-goc.md](00-yeu-cau-goc.md)
- Phân tích sản phẩm, MVP, roadmap, rủi ro: [product-brief.md](product-brief.md)
- Cách tech-lead điều phối FE/BE/content (wave, đường găng, file dễ xung đột): [ke-hoach-thuc-thi.md](ke-hoach-thuc-thi.md)
- Bảng theo dõi 64 việc: [board.md](board.md)

## Đã làm (trước kế hoạch này)
| Mã | Nội dung | Trạng thái |
|---|---|---|
| FEAT-001 | Schema bài học (zod) + bài mẫu 05 | Đã merge (#5) |
| FEAT-002 | API: đăng nhập Google, tiến độ, lộ trình, bài học | Đã merge (#6) |
| FEAT-003 | Web: màn Lộ trình, trang bài, đăng nhập mock | PR #7 chờ grace merge |

## Feature đề xuất
| Mã | Tên | Giai đoạn | Agent chính | Phụ thuộc |
|---|---|---|---|---|
| [FEAT-008](features/FEAT-008-mo-hinh-lo-trinh/spec.md) | Mô hình lộ trình 3 tab (dữ liệu `tracks`) | MVP | backend, content | #7 |
| [FEAT-006](features/FEAT-006-chuyen-bai-legacy/spec.md) | Chuyển 13 bài HTML cũ sang JSON | MVP | content | 008 (schema) |
| [FEAT-004](features/FEAT-004-luyen-tap-cham-bai/spec.md) | Luyện tập và chấm bài | MVP | backend, frontend | #7 |
| [FEAT-005](features/FEAT-005-dang-nhap-google/spec.md) | Đăng nhập Google (web + mobile), gộp tiến độ khách | MVP | backend, frontend | #7 |
| [FEAT-007](features/FEAT-007-tien-do-trang-cua-toi/spec.md) | Tiến độ và màn "Của tôi" | MVP | backend, frontend | 004, 005 |
| [FEAT-009](features/FEAT-009-mobile-expo/spec.md) | App mobile Expo (song song với web) | MVP | frontend, backend | hợp đồng 004/005/007/008 |
| [FEAT-010](features/FEAT-010-on-tap-loi-sai/spec.md) | Ôn tập lỗi sai | Giai đoạn 2 | backend, frontend | 004, 007 |
| [FEAT-011](features/FEAT-011-noi-dung-ielts/spec.md) | Nội dung IELTS (tab IELTS) | Giai đoạn 2 | content, backend | 006, 008 |
| [FEAT-012](features/FEAT-012-kiem-tra-dau-vao/spec.md) | Kiểm tra đầu vào, gợi ý trình độ | Giai đoạn 3 | content, backend, frontend | 004, 006 |
| [FEAT-013](features/FEAT-013-cms-bai-hoc/spec.md) | CMS bài học (soạn, duyệt, xuất bản, RBAC) | Sau MVP | backend, frontend | 006 |
| [FEAT-015](features/FEAT-015-duolingo-parity/spec.md) | Giống Duolingo: cổng đăng nhập, âm thanh, cài đặt | Bản nháp chờ grace | frontend | 005, 014 |

Mỗi feature có `spec.md` (PM), `tasks.md` (tech-lead), và `api-contract.yaml` khi API đổi (004, 005, 007, 010, 011, 012; 008 và 009 không đổi hoặc chỉ dùng lại, ghi rõ trong tasks).

## Quy ước mã việc và nhánh
- Mã việc: `T<số feature>-<số thứ tự>`, ví dụ `T004-2`. Nhánh theo skill `branch-naming`: `feature/feat-004-t2-<nội-dung>` (phiên đám mây thêm tiền tố `claude/`).
- Mỗi việc một nhánh một PR. `reviewer` chạy trước PR. Hợp đồng sai: dừng, quay lại bước lập kế hoạch (CLAUDE.md).
