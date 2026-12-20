# Reusable multi-stage Dockerfile for Games World React + Vite portals
# Build context: repository root
# Example: --build-arg APP_DIR=apps/player-portal

FROM node:22-alpine AS builder
ARG APP_DIR=apps/player-portal
ARG VITE_API_URL=""
ARG VITE_GAMES_CDN_ORIGIN=""
ARG VITE_PLAYER_PORTAL_URL=""

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_GAMES_CDN_ORIGIN=$VITE_GAMES_CDN_ORIGIN
ENV VITE_PLAYER_PORTAL_URL=$VITE_PLAYER_PORTAL_URL

WORKDIR /app
COPY ${APP_DIR}/package.json ./package.json
RUN npm install

COPY ${APP_DIR}/ ./
RUN npm run build

FROM nginx:1.27-alpine AS runner
COPY infra/nginx/portal.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz >/dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]
