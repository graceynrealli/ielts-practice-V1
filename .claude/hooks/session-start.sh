#!/usr/bin/env bash
# Nhắc ngữ cảnh dự án đầu mỗi phiên.
cat <<'MSG'
IELTS app: đọc CLAUDE.md và docs/architecture.md trước khi code.
Quy trình: brainstorming -> writing-plans -> TDD -> pre-pr-check.
Chưa có quyết định stack? Xem docs/adr/0001-tech-stack.md (trạng thái Proposed/Accepted).
MSG
