#!/usr/bin/env bash
# Sau khi sửa file bài học gốc (content/lessons, dữ liệu nhập vào DB; bài đang chạy soạn ở /admin): kiểm tra nhanh cấu trúc. Chỉ cảnh báo (exit 2 để Claude sửa).
f=$(jq -r '.tool_input.file_path // ""')
case "$f" in
  */content/lessons/*.json)
    jq empty "$f" 2>/dev/null || { echo "Lesson JSON không hợp lệ: $f" >&2; exit 2; }
    for k in id slug title level sections exercises; do
      jq -e "has(\"$k\")" "$f" >/dev/null || { echo "Lesson thiếu trường '$k': $f (xem docs/content-schema.md)" >&2; exit 2; }
    done;;
esac
exit 0
