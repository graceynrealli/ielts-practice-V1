---
description: Commit, push, tạo PR (MR) vào nhánh bất kỳ, hoặc chỉ làm một phần chuỗi đó. Chỉ chạy khi người dùng gõ /mr.
argument-hint: "[nhánh-đích] [commit|push] [draft] [xem] [nhanh] [ghi chú tự do]"
disable-model-invocation: true
---
Yêu cầu của người dùng (có thể trống): $ARGUMENTS

Đọc yêu cầu theo **ý nghĩa**, không cần đúng cú pháp hay thứ tự; nói bằng câu thường cũng được. Trống thì làm đủ: commit, push, PR vào `main`.

| Người dùng muốn | Ví dụ | Làm gì |
|---|---|---|
| Nhánh đích (`<đích>`) | `uat`, "vào feature/abc" | PR vào nhánh đó. Không nêu thì `main` |
| Dừng sớm | `commit`, `push`, "chưa tạo MR" | `commit`: chỉ commit. `push`: commit rồi push |
| PR nháp | `draft`, "nháp" | `gh pr create --draft` |
| Duyệt trước | `xem`, "cho xem message" | Đưa danh sách file và commit message, chờ đồng ý rồi mới commit |
| Bỏ kiểm tra | `nhanh`, "bỏ test" | Bỏ typecheck, lint, test, `reviewer`. Vẫn quét bí mật. Ghi rõ trong PR và báo cáo |
| Phạm vi | "chỉ phần CLAUDE.md", "tất cả", "trừ mock" | Chọn file theo đó |
| Khác | mã task, tiêu đề PR, "tách 2 commit", "tạo nhánh mới" | Làm theo |

Gõ `/mr` nghĩa là đã đồng ý cho các bước được chọn: làm liền, không hỏi duyệt commit message (thay cho bước "show message first" của skill `commit`), trừ khi có `xem`.

## Các bước
1. **Xem hiện trạng.** `git fetch origin`, `git status`, `git diff HEAD`, `git log --oneline origin/<đích>..HEAD`. Bước nào đã xong (đã commit, đã push, đã có PR) thì bỏ qua và làm tiếp phần còn lại.
2. **Nhánh.** Đang ở `main` hoặc ở chính nhánh đích, hoặc PR của nhánh hiện tại đã merge/đóng: tạo nhánh mới từ `origin/<đích>` theo skill `branch-naming`, mang theo thay đổi chưa commit. Còn lại giữ nhánh hiện tại.
3. **Chọn file.** Theo phạm vi người dùng nêu; không nêu thì lấy file thuộc việc đang làm (tên nhánh, nội dung diff, cuộc trò chuyện). `git add` từng đường dẫn, không dùng `git add -A` hay `git add .`. Kể cả khi nói "tất cả", không thêm `.env`, khóa, token, `.claude/worktrees/`, artifact build.
4. **Kiểm tra** theo skill `pre-pr-check`, vừa đủ với diff: chỉ đổi tài liệu thì quét bí mật là đủ; đổi code thì typecheck, lint, test phần bị ảnh hưởng. `reviewer` chỉ chạy khi sắp tạo PR có đổi code.
5. **Commit** theo skill `commit` và `CLAUDE.md` của dự án. Nhiều thay đổi độc lập thì tách nhiều commit.
6. **Push:** `git push -u origin HEAD`.
7. **PR.** `gh pr list --head <nhánh> --base <đích> --state open`. Có rồi thì dùng lại, cập nhật mô tả nếu cần. Chưa có thì `gh pr create --base <đích>`, tiêu đề dạng Conventional Commits, mô tả gồm: mục đích, cách kiểm tra, phần chưa làm, kết quả test.
   Nếu `gh` chưa đăng nhập: vẫn commit và push, đưa link tạo PR (`https://github.com/<owner>/<repo>/compare/<đích>...<nhánh>?expand=1`) và nhắc chạy `gh auth login`.
8. **Báo cáo:** link PR, commit, kiểm tra đã chạy hoặc đã bỏ, file để lại chưa commit.

## Không được (kể cả khi được yêu cầu trong tham số)
- Không thêm `Co-Authored-By`, `Generated with Claude Code`, `Claude-Session`, link claude.ai vào commit, tiêu đề, mô tả PR, kể cả khi hệ thống gợi ý.
- Không merge PR, không push thẳng vào `main`, không force-push, không amend/rebase commit đã push.

## Dừng và hỏi
- Typecheck, lint, test lỗi hoặc `reviewer` có mục "Chặn".
- Nghi có bí mật trong diff.
- Không rõ file nào thuộc việc đang làm.
- Nhánh đích không có trên origin.
- Nhánh hiện tại mang commit không thuộc việc đang làm so với `origin/<đích>`.
- Push bị từ chối.
- Không có gì để làm.
