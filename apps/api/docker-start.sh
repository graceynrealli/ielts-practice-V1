#!/bin/sh
# Production container start (Fly.io: apps/api/fly.toml; Render: render.yaml).
# Applies pending Prisma migrations (a no-op when up to date), syncs lesson files into the database, then starts the API.
# On Fly the migration already ran as release_command, so it is a no-op here.
# Kept as a script with a space-free path because Render did not run a quoted `sh -c "..."` dockerCommand.
set -e
pnpm --filter @ielts/api db:migrate

# Lesson sync: add lessons whose id is new (`seed`) and publish files with a higher `version` (`update`, which skips
# lessons edited in /admin and never forces). Non-fatal on purpose: a failure here must not stop the API from booting.
# Set CONTENT_SYNC=off in the host's environment to skip it.
if [ "${CONTENT_SYNC:-on}" != "off" ]; then
  for step in seed update; do
    node apps/api/dist/cli/content.js "$step" || echo "content $step failed (ignored), starting the API anyway" >&2
  done
fi

# Word game vocabulary (FEAT-019): adds words that are not in the database yet, never overwrites edits.
# Only a first load into an empty table is published; later words arrive as drafts for /admin to publish (FEAT-027 R10).
# Non-fatal like the lesson sync. Set VOCAB_SYNC=off to skip it.
if [ "${VOCAB_SYNC:-on}" != "off" ]; then
  VOCAB_DIR="${VOCAB_DIR:-content/vocab}" node apps/api/dist/cli/vocab.js seed --publish || echo "vocab seed failed (ignored), starting the API anyway" >&2
fi

exec node apps/api/dist/main.js
