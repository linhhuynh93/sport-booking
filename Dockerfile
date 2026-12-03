# syntax=docker/dockerfile:1
# ============================================================
# SanGo – 2 image production, chạy tách biệt:
#   target "api" : máy chủ API (Node + SQLite), cổng 4000
#   target "web" : máy chủ 1 site đã build (SITE=player|owner|admin),
#                  phục vụ file tĩnh và chuyển tiếp /api về API_URL
# ============================================================

ARG NODE_VERSION=22

# ---------- 1. cài dependencies ----------
FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci

# ---------- 2. build ----------
FROM deps AS build
COPY tsconfig.base.json ./
COPY packages ./packages
COPY apps ./apps
RUN npm run build \
 && npm prune --omit=dev

# ---------- 3a. API ----------
FROM node:${NODE_VERSION}-alpine AS api
ENV NODE_ENV=production \
    PORT=4000 \
    DB_FILE=/data/sango.db
WORKDIR /app
COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/packages/shared ./packages/shared
COPY --from=build --chown=node:node /app/apps/api/package.json ./apps/api/
COPY --from=build --chown=node:node /app/apps/api/dist ./apps/api/dist
RUN mkdir -p /data && chown node:node /data
VOLUME ["/data"]
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -qO- http://127.0.0.1:4000/api/meta > /dev/null || exit 1
CMD ["node", "apps/api/dist/server.js"]

# ---------- 3b. site (không cần node_modules) ----------
FROM node:${NODE_VERSION}-alpine AS web
ENV NODE_ENV=production \
    SITE=player \
    PORT=3000 \
    API_URL=http://api:4000
WORKDIR /app
COPY --from=build --chown=node:node /app/apps/web/serve.mjs ./
COPY --from=build --chown=node:node /app/apps/web/dist ./dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD wget -qO- http://127.0.0.1:${PORT}/healthz > /dev/null || exit 1
CMD ["node", "serve.mjs"]
