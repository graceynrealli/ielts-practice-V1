# Bộ tài liệu yêu cầu và vận hành

Bộ tài liệu này mô tả **app IELTS Practice như đang có trong repo** (BRD và SRS cập nhật 2027-01-02, nhánh `main` tại PR #224; các tài liệu còn lại vẫn tính đến 2026-12-21, xem Q-S01 trong srs.md). Nó tổng hợp lại từ code, ADR và các kế hoạch trong `docs/planning/`, không thay thế chúng. Khi tài liệu và code khác nhau, code đúng; hãy sửa tài liệu.

| Tài liệu | Nội dung | Người đọc chính |
|---|---|---|
| [brd.md](brd.md) | Business Requirements Document: vì sao làm app, mục tiêu, phạm vi, rủi ro, chỉ số, lộ trình, chi phí | grace, người ra quyết định |
| [srs.md](srs.md) | SRS web + API theo template v2.2: FR, màn hình, RBAC, dữ liệu, API, NFR, AC | dev, tester |
| [srs-mobile.md](srs-mobile.md) | SRS mobile theo template mobile: phần riêng và khác biệt của app Expo | dev, tester |
| [use-cases.md](use-cases.md) | Vai trò, user story, use case, quy tắc nghiệp vụ | PM, dev, tester |
| [architecture.md](architecture.md) | Thiết kế kiến trúc (SAD): thành phần, luồng, quyết định | dev |
| [data-model.md](data-model.md) | Mô hình dữ liệu và dữ liệu trên máy khách | dev |
| [api-overview.md](api-overview.md) | Tổng quan điểm cuối API, quyền, mã lỗi | dev, tester |
| [ui-ux-spec.md](ui-ux-spec.md) | Đặc tả giao diện, design tokens, từng màn | designer, dev |
| [security-privacy.md](security-privacy.md) | Bảo mật, mối đe dọa, quyền riêng tư, việc cần làm | grace, dev |
| [test-plan.md](test-plan.md) | Kế hoạch kiểm thử, ca kiểm thử, khoảng trống | tester, reviewer |
| [uat-checklist.md](uat-checklist.md) | Danh sách nghiệm thu bằng tay | grace |
| [traceability-matrix.md](traceability-matrix.md) | Truy vết BR, FR, FEAT, mã, kiểm thử | PM, reviewer |
| [release-ops.md](release-ops.md) | Phát hành, cấu hình, vận hành, rollback | grace, dev |
| [project-plan.md](project-plan.md) | Trạng thái tính năng, mốc, backlog | grace, PM |
| [risk-register.md](risk-register.md) | Sổ rủi ro | grace |
| [user-guide.md](user-guide.md) | Hướng dẫn cho học viên | học viên |
| [admin-guide.md](admin-guide.md) | Hướng dẫn quản trị và soạn bài | quản trị, biên tập |
| [content-guide.md](content-guide.md) | Quy chuẩn viết bài ngữ pháp | content |
| [glossary.md](glossary.md) | Bảng thuật ngữ | mọi người |

## Quy ước trong bộ tài liệu
- **Mã yêu cầu:** `BO-xx` (mục tiêu), `REQ-xx`, `BR-xx` (quy tắc nghiệp vụ), `FR-xx` (chức năng), `NFR-xx` (phi chức năng), `UC-xx` (use case). Mã ổn định, không đánh số lại; yêu cầu bỏ đi thì ghi "đã bỏ".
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
6. `/privacy` còn là bản nháp, thiếu email liên hệ; mật khẩu quản trị từng gõ trong chat nên nên đổi (security-privacy mục 7).
7. Thứ tự ưu tiên giai đoạn tới (project-plan mục 3 và 4).
