# Build context is the repository root (a pnpm monorepo), not apps/api:
#   docker build -f apps/api/Dockerfile .
# Fly.io: flyctl deploy --ha=false --config apps/api/fly.toml --dockerfile apps/api/Dockerfile
FROM node:22-bookworm-slim

# Prisma's query engine needs OpenSSL; ca-certificates lets the API reach Google to verify ID tokens.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# Keep the pnpm version in step with "packageManager" in the root package.json.
RUN corepack enable && corepack prepare pnpm@10.28.0 --activate

WORKDIR /app

# Install dependencies first so this layer is cached until a manifest changes.
# The Prisma schema is copied too because "postinstall" runs `prisma generate`.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/api/prisma apps/api/prisma
RUN pnpm install --frozen-lockfile --filter @ielts/api...

COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
# The API loads lessons at runtime from <repo root>/content/lessons (see apps/api/src/config.ts).
COPY content/lessons content/lessons
# Word game vocabulary, seeded into the database by docker-start.sh.
COPY content/vocab content/vocab

RUN pnpm --filter @ielts/shared build && pnpm --filter @ielts/api build

ENV NODE_ENV=production
ENV PORT=3001
EXPOSE 3001

# Fly.io and Render override this with docker-start.sh (migrate, sync content, start); see apps/api/fly.toml.
CMD ["node", "apps/api/dist/main.js"]
