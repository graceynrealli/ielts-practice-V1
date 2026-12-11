#!/usr/bin/env bash
# Chặn deploy production từ máy/phiên Claude: production chỉ qua GitHub Actions khi merge vào main.
# Chặn thêm lệnh in/ghi secret vào repo.
cmd=$(jq -r '.tool_input.command // ""')
if echo "$cmd" | grep -Eq 'vercel[^|;&]*--prod|vercel +deploy[^|;&]*--prod|fly(ctl)? +deploy|railway +up'; then
  echo "Bị chặn: deploy production chỉ chạy qua GitHub Actions khi merge vào main. Dùng PR để có preview." >&2
  exit 2
fi
if echo "$cmd" | grep -Eq '(FLY_API_TOKEN|VERCEL_TOKEN|DATABASE_URL|JWT_SECRET|GOOGLE_CLIENT_SECRET)=[^ ]+' && echo "$cmd" | grep -Eq '>>? *[^ ]*(\.env|\.ya?ml|\.toml|\.json)'; then
  echo "Bị chặn: không ghi secret vào file trong repo. Đặt qua GitHub/Vercel/Fly secrets." >&2
  exit 2
fi
exit 0
