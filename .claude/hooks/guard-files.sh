#!/usr/bin/env bash
# Không cho sửa file bí mật.
f=$(jq -r '.tool_input.file_path // ""')
case "$f" in
  *.env|*.env.*|*/secrets/*|*credentials*.json)
    case "$f" in *.env.example) exit 0;; esac
    echo "Bị chặn: không ghi vào file bí mật ($f). Dùng biến môi trường và .env.example." >&2
    exit 2;;
esac
exit 0
