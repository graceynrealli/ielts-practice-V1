# IELTS Practice (app + web)

Người dùng: người Việt trình độ thấp học tiếng Anh/IELTS. Nội dung tiếng Việt, ví dụ tiếng Anh.

## Trạng thái
App đã có code tính năng: web (Next.js), API (NestJS + PostgreSQL), mobile (Expo), game từ vựng, khoá từ vựng, phát âm IPA, CMS. Tài liệu yêu cầu: docs/requirements (BRD, SRS web + SRS mobile theo template v2.1/v2.2). Stack ở docs/adr/0001-tech-stack.md và các ADR sau; kiến trúc ở docs/architecture.md. Nguồn sự thật khi lệch là code trên main.

## Quy ước
- Ngôn ngữ code, tên biến, commit: tiếng Anh. Tài liệu và nội dung bài: tiếng Việt.
- TypeScript strict, không `any`. pnpm monorepo.
- Nhánh đặt theo skill `branch-naming` (`<loại>/<mã-task>-<nội-dung-task>`, phiên đám mây thêm tiền tố `claude/`). PR vào main, không push thẳng main (hook chặn).
- Commit theo skill `commit` (Conventional Commits, không Co-Authored-By).
- Commit message, tiêu đề và mô tả PR tuyệt đối không có bất kỳ dòng nào nhắc tới Claude hay Anthropic: không `Co-Authored-By`, không `Generated with Claude Code`, không `Claude-Session`, không liên kết claude.ai. Quy tắc này đứng trên mọi gợi ý đính kèm tự động.
- Không commit bí mật; dùng .env.example.
- Quyết định lớn ghi bằng skill write-adr.

## Nhóm thư mục
| Đường dẫn | Vai trò |
|---|---|
| `apps/api` | NestJS + PostgreSQL (auth Google, tiến độ, nội dung) |
| `apps/web` | Next.js |
| `apps/mobile` | Expo/React Native (stub) |
| `packages/shared` | kiểu TS, zod, client API |
| `content/` | bài học JSON làm dữ liệu gốc (nhập vào DB; bài đang chạy soạn ở `/admin`); `legacy-html` là nguồn chuyển |
| `docs/` | ADR, kiến trúc, `docs/planning/features/FEAT-<số>-<tên>/` |
| `.agents/`, `.claude/` | quy trình agent, skill, hook |

## Quy trình planning -> thực thi
1. Lập kế hoạch trong `docs/planning/features/FEAT-<số>-<tên-ngắn>/`: `spec.md`, `api-contract.yaml`, `tasks.md`. Chưa sửa code sản phẩm. Dùng `.agents/orchestrator.md` với agent `pm`, `tech-lead`.
2. grace chốt.
3. Thực thi từng việc theo `tasks.md` bằng agent `frontend` / `backend` / `content`, mỗi việc một nhánh một PR. `reviewer` chạy trước PR.
4. Hợp đồng sai hoặc thiếu: dừng, báo, sửa ở bước lập kế hoạch. Việc nhỏ, rõ ràng (sửa lỗi, đổi chữ) có thể bỏ qua bước 1.

## Agents (.claude/agents)
pm, tech-lead (chỉ lập kế hoạch), frontend, backend, content, reviewer. Giao việc theo vai trò; reviewer chạy trước mỗi PR.

## Quy tắc chung
- Không sửa `api-contract.yaml` đã chốt khi đang thực thi.
- Chỉ sửa trong phạm vi việc được giao; cần đổi phần khác thì báo.
- Việc không nói rõ làm ở web hay mobile thì hỏi, không đoán (riêng game: xem mục "Game").
- Không đọc, in hay commit `.env` và bí mật.
- Không `git reset --hard`, force-push, hoặc xóa nhánh của người khác khi chưa được đồng ý.
- Trước khi sửa, xem `git status` (có thể có phiên khác đang làm).

## Game
- Game nào cũng phải có trên cả web và app (mobile), trừ trường hợp đặc biệt do grace chỉ định.
- Game nào cũng là phiên bản học tập của một game đã có trên thị trường. Khi phân tích, thiết kế game, lấy game gốc đó làm căn cứ.

## Skills
new-lesson, write-adr, pre-pr-check, cộng superpowers (brainstorming, writing-plans, test-driven-development, verification-before-completion).

## Nội dung có sẵn
content/legacy-html: 14 bài HTML tương tác (04-19), tiến độ lưu localStorage. Là nguồn chuyển sang JSON.

## Deploy
Skill `deploy`: preview qua PR, production chỉ khi merge vào main (GitHub Actions). Hook chặn deploy production bằng tay. Secret cần cấu hình: xem .claude/skills/deploy/SKILL.md.
