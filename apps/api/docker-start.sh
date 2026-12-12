#!/bin/sh
# Container start for hosts without a separate migration step (Render Free; see render.yaml).
# Applies pending Prisma migrations (a no-op when up to date), then starts the API.
# Kept as a script with a space-free path because Render did not run a quoted `sh -c "..."` dockerCommand.
set -e
pnpm --filter @ielts/api db:migrate
exec node apps/api/dist/main.js
