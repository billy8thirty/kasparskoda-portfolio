# syntax=docker/dockerfile:1

FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# --ignore-scripts: the only install script is the stray "node" npm package,
# which would download a second Node binary we don't need.
RUN npm ci --ignore-scripts

FROM node:24-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Call next directly so the system Node is used, not node_modules/.bin/node.
RUN node node_modules/next/dist/bin/next build

FROM node:24-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
# Seed content; mount a volume on /app/content so CMS edits survive updates.
COPY --from=builder --chown=node:node /app/content ./content

USER node
EXPOSE 3000
VOLUME ["/app/content"]
CMD ["node", "server.js"]
