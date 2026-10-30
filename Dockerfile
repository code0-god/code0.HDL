# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev

FROM dependencies AS build
RUN apt-get update && apt-get install -y --no-install-recommends openjdk-17-jdk-headless ca-certificates \
    && rm -rf /var/lib/apt/lists/*
ENV CHISEL_RUNTIME_DIR=/opt/chisel-runtime
COPY scripts/chisel-runtime ./scripts/chisel-runtime
COPY lib/chisel-runtime ./lib/chisel-runtime
RUN npm run prepare:chisel
COPY . .
ARG NEXT_PUBLIC_SITE_URL
ARG DEPLOYED_SHA=local
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build
RUN printf '%s\n' "$DEPLOYED_SHA" > .next/DEPLOYED_SHA && rm -rf .next/cache

FROM node:22-bookworm-slim AS production-dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

FROM node:22-bookworm-slim AS production
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV CHISEL_RUNTIME_DIR=/opt/chisel-runtime
COPY --from=production-dependencies --chown=1000:1000 /app/node_modules ./node_modules
# Next loads the TypeScript config at startup; it must never install a compiler
# over the network in the running container.
COPY --from=build --chown=1000:1000 /app/node_modules/typescript ./node_modules/typescript
COPY --from=build --chown=1000:1000 /app/.next ./.next
COPY --from=build --chown=1000:1000 /app/public ./public
COPY --from=build --chown=1000:1000 /app/learn ./learn
COPY --from=build --chown=1000:1000 /app/examples ./examples
COPY --from=build --chown=1000:1000 /app/practice ./practice
COPY --from=build --chown=1000:1000 /app/content ./content
COPY --from=build --chown=1000:1000 /app/vendor ./vendor
COPY --from=build --chown=1000:1000 /app/lib/chisel-runtime ./lib/chisel-runtime
COPY --from=build --chown=1000:1000 /app/package.json /app/next.config.ts ./
COPY --from=build --chown=1000:1000 /opt/chisel-runtime /opt/chisel-runtime
USER 1000:1000
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e 'fetch("http://127.0.0.1:"+process.env.PORT+"/api/version").then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))'
CMD ["node", "node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0"]
