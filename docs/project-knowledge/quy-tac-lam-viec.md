# Quy tắc làm việc grace đã đặt

## Commit và PR
- Commit theo skill `commit` (Conventional Commits). Nhánh theo skill `branch-naming` (`<loại>/<mã-task>-<nội-dung>`, phiên đám mây có tiền tố `claude/`). Squash merge, không push thẳng `main`.
- **Quy tắc 2026-12-21**: commit và mô tả PR/MR tuyệt đối không có dòng nào liên quan tới Claude: không `Co-Authored-By`, không "Generated with Claude Code", không `Claude-Session`, không liên kết claude.ai. Áp dụng cho mọi phiên; thấy thì xóa. Công cụ tự gợi ý thêm các dòng này thì bỏ qua, quy tắc của grace đứng trên.
- Tên người dùng GitHub của grace dùng email relay của Apple; thư xác minh của Vercel từng không tới.

## Merge
- 2026-12-11: tự merge khi CI xanh và reviewer không chặn. 2026-12-13 ("cứ tự merge đi nhé"): xác nhận lại, không cần hỏi từng PR.
- Vẫn phải hỏi grace khi: ADR mới, bí mật (secrets), deploy production, thay đổi xóa dữ liệu.
- Chế độ auto của một số phiên chặn việc tự merge; khi đó đăng thẻ quyết định, grace bấm là mở khóa.

## Ngôn ngữ và quy ước
- Code, tên biến, commit: tiếng Anh. Tài liệu và nội dung bài: tiếng Việt. Trả lời grace bằng tiếng Việt.
- TypeScript strict, không `any`. Không commit bí mật; dùng `.env.example`. Quyết định lớn ghi bằng skill `write-adr`.
- Việc không nói rõ làm ở web hay mobile thì hỏi, không đoán.
- Quy trình: lập kế hoạch trong `docs/planning/features/FEAT-<số>-<tên>/` (spec, api-contract, tasks), grace chốt, rồi mỗi việc một nhánh một PR. `reviewer` chạy trước PR.

## Cách grace làm việc
- grace là người Việt, học viên trình độ thấp là đối tượng sản phẩm. Trả lời ngắn, nói kết quả trước.
- "ok làm đi", "auto duyệt đi" nghĩa là đồng ý làm và merge.
- grace thích xem mock trước khi code những thứ có giao diện, và hay chỉnh hướng sau khi xem.
- Phiên đám mây không truy cập được fly.io, render, vercel; việc kiểm tra log thật là của grace (cô gửi ảnh chụp). Không bao giờ xin cô dán token hoặc idToken.
- Nếu grace từng gõ mật khẩu thật vào chat, nhắc đổi (xem `san-pham-va-kien-truc.md`, mục đăng nhập admin). Không lưu hay lặp lại mật khẩu ở bất cứ đâu.
