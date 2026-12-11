#!/usr/bin/env bash
# Chặn lệnh nguy hiểm. Exit 2 = từ chối, stderr gửi lại cho Claude.
cmd=$(jq -r '.tool_input.command // ""')
if echo "$cmd" | grep -Eq 'git +push[^|;&]*(--force|-f( |$))|git +reset +--hard|rm +-rf +/( |$)|git +push[^|;&]* (main|master)( |$)'; then
  echo "Bị chặn: lệnh phá hủy hoặc push thẳng vào main. Dùng nhánh claude/... và PR." >&2
  exit 2
fi
exit 0
