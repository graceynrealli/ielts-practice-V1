# IELTS Practice (app + web)

Người dùng: người Việt trình độ thấp học tiếng Anh/IELTS. Nội dung tiếng Việt, ví dụ tiếng Anh.

## Trạng thái
Giai đoạn nền tảng: chưa có code tính năng. Đọc docs/adr/0001-tech-stack.md (stack đề xuất) và docs/architecture.md. ADR 0001 đã Accepted, có thể bắt đầu code theo kế hoạch trong docs/architecture.md.

## Quy ước
- Ngôn ngữ code, tên biến, commit: tiếng Anh. Tài liệu và nội dung bài: tiếng Việt.
- TypeScript strict, không `any`. pnpm monorepo.
- Nhánh `claude/...`, PR vào main, không push thẳng main (hook chặn).
- Không commit bí mật; dùng .env.example.
- Quyết định lớn ghi bằng skill write-adr.

## Agents (.claude/agents)
frontend, backend, content, reviewer. Giao việc theo vai trò; reviewer chạy trước mỗi PR.

## Skills
new-lesson, write-adr, pre-pr-check, cộng superpowers (brainstorming, writing-plans, test-driven-development, verification-before-completion).

## Nội dung có sẵn
content/legacy-html: 14 bài HTML tương tác (04-19), tiến độ lưu localStorage. Là nguồn chuyển sang JSON.

## Deploy
Skill `deploy`: preview qua PR, production chỉ khi merge vào main (GitHub Actions). Hook chặn deploy production bằng tay. Secret cần cấu hình: xem .claude/skills/deploy/SKILL.md.
