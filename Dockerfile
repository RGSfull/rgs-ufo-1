# syntax=docker/dockerfile:1.5

FROM node:20-bookworm-slim AS base
ENV NODE_ENV=production
WORKDIR /app

# OpenSSL + certy + git + PNPM (globálně přes npm, žádný corepack)
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates git build-essential libssl-dev \
 && rm -rf /var/lib/apt/lists/* \
 # Use corepack to prepare/activate a pnpm version that exists for Node 20
 && corepack enable \
 && corepack prepare pnpm@10.18.3 --activate \
 && pnpm --version

# create non-root user early so builder can chown files to it
RUN useradd -m nextjs

# ---------- deps ----------
FROM base AS deps
COPY package.json pnpm-lock.yaml ./
# pokud máš .npmrc, přidej:
# COPY .npmrc ./
RUN pnpm install --frozen-lockfile

# ---------- build ----------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm prisma:generate
RUN pnpm build
# Ensure build outputs and node_modules are owned by nextjs so runner can run without permission issues
RUN chown -R nextjs:nextjs /app/node_modules /app/.prisma /app/.next || true

# ---------- runner ----------
FROM base AS runner
USER nextjs
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY --chown=nextjs:nextjs --from=builder /app/.next ./.next
COPY --chown=nextjs:nextjs --from=builder /app/node_modules ./node_modules
COPY --chown=nextjs:nextjs --from=builder /app/package.json ./package.json
COPY --chown=nextjs:nextjs --from=builder /app/prisma ./prisma
EXPOSE 3000
CMD ["pnpm","start"]