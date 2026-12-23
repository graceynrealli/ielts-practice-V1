#!/usr/bin/env bash
# Run API + web locally with mock login against a local Postgres container.
# Never uses DATABASE_URL from .env, which may point at a remote database.
# Usage: pnpm dev:local   (Ctrl+C stops API and web)
set -euo pipefail

readonly DB_CONTAINER="${DB_CONTAINER:-ielts-local-db}"
readonly DB_IMAGE="postgres:17"
readonly DB_PORT=5433
readonly API_PORT=3001
readonly WEB_PORT=3000
readonly API_URL_LOCAL="http://localhost:${API_PORT}"
readonly WEB_URL_LOCAL="http://localhost:${WEB_PORT}"
readonly WAIT_SECONDS=60

cd "$(dirname "${BASH_SOURCE[0]}")/.."

fail() { echo "Lỗi: $*" >&2; exit 1; }

for port in "$API_PORT" "$WEB_PORT"; do
  if ss -ltn "sport = :$port" | grep -q LISTEN; then
    fail "cổng $port đang được dùng. Tắt tiến trình đó trước."
  fi
done

if ! docker container inspect "$DB_CONTAINER" >/dev/null 2>&1; then
  echo "Tạo container $DB_CONTAINER..."
  docker run -d --name "$DB_CONTAINER" -p "127.0.0.1:${DB_PORT}:5432" \
    -e POSTGRES_USER=ielts -e POSTGRES_DB=ielts \
    -e POSTGRES_PASSWORD="$(openssl rand -hex 16)" "$DB_IMAGE" >/dev/null
fi
docker start "$DB_CONTAINER" >/dev/null

db_env() {
  docker container inspect "$DB_CONTAINER" --format '{{range .Config.Env}}{{println .}}{{end}}' | sed -n "s/^$1=//p"
}

# -h 127.0.0.1: during first init Postgres only listens on the socket, so wait for TCP.
for ((i = 0; i < WAIT_SECONDS; i++)); do
  docker exec "$DB_CONTAINER" pg_isready -q -h 127.0.0.1 && break
  sleep 1
done
docker exec "$DB_CONTAINER" pg_isready -q -h 127.0.0.1 || fail "Postgres chưa sẵn sàng sau ${WAIT_SECONDS}s."

DATABASE_URL="postgresql://$(db_env POSTGRES_USER):$(db_env POSTGRES_PASSWORD)@127.0.0.1:${DB_PORT}/$(db_env POSTGRES_DB)"
export DATABASE_URL
export NODE_ENV=development AUTH_MOCK=true NEXT_PUBLIC_AUTH_MOCK=true
export NEXT_PUBLIC_API_URL="$API_URL_LOCAL" API_URL="$API_URL_LOCAL"
export WEB_ORIGIN="$WEB_URL_LOCAL" ADMIN_EMAILS=demo@example.com
JWT_SECRET="$(openssl rand -hex 32)"
export JWT_SECRET

[[ -d node_modules ]] || pnpm install
pnpm --filter @ielts/shared build
pnpm --filter @ielts/api build
pnpm --filter @ielts/api db:migrate
# Same as apps/api/docker-start.sh: without it the word games have no words. Existing words are never overwritten.
pnpm --filter @ielts/api vocab:seed --publish

# Stop the whole process group (API, web and their children) on exit.
trap 'trap - EXIT INT TERM; kill 0 2>/dev/null || true' EXIT INT TERM

PORT="$API_PORT" pnpm --filter @ielts/api start &
api_pid=$!
pnpm --filter @ielts/web dev --port "$WEB_PORT" &
web_pid=$!

if [[ -z "${NO_OPEN:-}" ]] && command -v xdg-open >/dev/null; then
  (curl -s --retry "$WAIT_SECONDS" --retry-delay 1 --retry-all-errors -o /dev/null "$WEB_URL_LOCAL" \
    && xdg-open "$WEB_URL_LOCAL" >/dev/null 2>&1) &
fi

# Only the servers: the browser opener also runs in the background and exits early.
wait -n "$api_pid" "$web_pid"
