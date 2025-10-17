# syntax=docker/dockerfile:1.5
FROM node:20-bookworm-slim AS base
ENV NODE_ENV=production
WORKDIR /app
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates git \
 && rm -rf /var/lib/apt/lists/* \
 && corepack enable \
 && corepack prepare pnpm@10.8.2 --activate

# deps
FROM base AS deps
COPY package.json pnpm-lock.yaml ./
# pokud máš .npmrc, přidej "COPY .npmrc ./"
RUN pnpm install --frozen-lockfile

# build
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm prisma:generate
RUN pnpm build

# runner
FROM base AS runner
RUN useradd -m nextjs
USER nextjs
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY --chown=nextjs:nextjs --from=builder /app/.next ./.next
COPY --chown=nextjs:nextjs --from=builder /app/node_modules ./node_modules
COPY --chown=nextjs:nextjs --from=builder /app/package.json ./package.json
COPY --chown=nextjs:nextjs --from=builder /app/prisma ./prisma
# (pokud máš next.config.mjs, přidej COPY také)

EXPOSE 3000
CMD ["pnpm","start"]