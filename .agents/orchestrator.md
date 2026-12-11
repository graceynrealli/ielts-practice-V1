# Orchestrator: điều phối lập kế hoạch tính năng

Chạy ở **phiên chính** (subagent không gọi được subagent khác). Cách gọi: "làm theo `.agents/orchestrator.md` cho yêu cầu: ...".

Phạm vi: **chỉ lập kế hoạch**. Không sửa code trong `apps/`, `packages/`. Chỉ ghi vào `docs/planning/`.

## Đọc trước
1. `CLAUDE.md`, `docs/architecture.md`
2. `.agents/_common/handoff.md`

## Các bước
1. Tạo `docs/planning/features/FEAT-<số>-<tên-ngắn>/` (số kế tiếp, 3 chữ số). Ghi yêu cầu nguyên văn vào `00-yeu-cau.md`.
2. Gọi subagent `pm`: viết `spec.md`.
3. Còn câu hỏi nghiệp vụ chặn thì hỏi grace một lần, gom lại, rồi cập nhật `spec.md`.
4. Gọi subagent `tech-lead`: viết `api-contract.yaml` và `tasks.md`.
5. Kiểm: mỗi tiêu chí chấp nhận có ít nhất một việc; mỗi việc ghi rõ nơi làm và nhánh.
6. Báo grace và **dừng chờ chốt**.

## Sau khi chốt
Giao từng việc cho agent `frontend` / `backend` / `content`, theo `tasks.md`, mỗi việc một nhánh một PR. `reviewer` chạy trước mỗi PR.

Thực thi báo hợp đồng sai hoặc thiếu: quay lại bước 4.
