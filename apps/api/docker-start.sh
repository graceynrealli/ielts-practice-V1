#!/bin/sh
# Container start for hosts without a separate migration step (Render Free; see render.yaml).
# Applies pending Prisma migrations (a no-op when up to date), syncs lesson files into the database, then starts the API.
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

exec node apps/api/dist/main.js
