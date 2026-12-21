# Bộ tài liệu yêu cầu và vận hành

Bộ tài liệu này mô tả **app IELTS Practice như đang có trong repo** (tính đến 2026-12-21, nhánh `main` sau PR #95). Nó tổng hợp lại từ code, ADR và các kế hoạch trong `docs/planning/`, không thay thế chúng. Khi tài liệu và code khác nhau, code đúng; hãy sửa tài liệu.

| Tài liệu | Nội dung | Người đọc chính |
|---|---|---|
| [brd.md](brd.md) | Business Requirements Document: vì sao làm app, ai dùng, mục tiêu kinh doanh, phạm vi, rủi ro | grace, người ra quyết định |
| [srs.md](srs.md) | Software Requirements Specification: yêu cầu chức năng (mã FR-xx) và phi chức năng (NFR-xx) | dev, tester |
| [use-cases.md](use-cases.md) | Vai trò, user story, use case chính, quy tắc nghiệp vụ | PM, dev, tester |
| [data-model.md](data-model.md) | Mô hình dữ liệu (bảng, quan hệ, quy tắc) và dữ liệu lưu trên máy khách | dev |
| [api-overview.md](api-overview.md) | Tổng quan các điểm cuối API, quyền, mã lỗi | dev, tester |
| [test-plan.md](test-plan.md) | Kế hoạch kiểm thử, truy vết yêu cầu sang kiểm thử | tester, reviewer |
| [release-ops.md](release-ops.md) | Phát hành, cấu hình, vận hành, sao lưu, việc grace tự làm | grace, dev |

## Quy ước trong bộ tài liệu
- **Mã yêu cầu:** `BR-xx` (nghiệp vụ), `FR-xx` (chức năng), `NFR-xx` (phi chức năng), `UC-xx` (use case). Mã ổn định, không đánh số lại; yêu cầu bỏ đi thì ghi "đã bỏ".
- **Trạng thái:** `Có` = đã có trong code trên `main`; `Một phần` = có nhưng thiếu ý nào đó (ghi rõ); `Chưa` = đã lên kế hoạch nhưng chưa làm; `Ngoài phạm vi` = chủ ý không làm.
- **Giả định:** đánh dấu **[Giả định]** những chỗ tài liệu suy ra mà repo chưa ghi rõ hoặc chưa kiểm chứng. grace xác nhận hoặc sửa.
- Tài liệu chi tiết theo từng tính năng vẫn ở `docs/planning/features/FEAT-<số>-<tên>/` (spec, api-contract, tasks). Bộ này chỉ trỏ tới chúng.

## Các điểm cần grace xác nhận
Gom ở đây để khỏi tìm trong từng tài liệu:
1. **Đăng nhập bằng email:** hiện chỉ có Google cho học viên; email + mật khẩu chỉ có cho tài khoản quản trị (FEAT-016). Học viên chưa đăng ký được bằng email. Nếu cần, đây là yêu cầu mới (BRD mục 9).
2. **Mục tiêu đo lường** (BRD mục 5) là đề xuất; chưa có số liệu thật hay công cụ phân tích.
3. **Mobile** có code nhưng chưa từng chạy thử trên máy thật (theo ghi chú dự án); xem NFR và test-plan.
4. **Nội dung IELTS** (tab IELTS) chưa có bài; B2 đến C2 mới có 1 bài mỗi cấp.
5. Các mục **[Giả định]** rải rác trong từng tài liệu.
