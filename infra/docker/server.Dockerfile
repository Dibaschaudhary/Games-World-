# Multi-stage Dockerfile for Games World Backend API (@gamesworld/server)
# Build context must be repository root so file:../database resolves cleanly.

FROM node:22-alpine AS builder
WORKDIR /app

# Install native build dependencies required by sharp and argon2 on Alpine if needed
RUN apk add --no-cache openssl python3 make g++

COPY database/package.json ./database/package.json
COPY server/package.json ./server/package.json

WORKDIR /app/database
RUN npm install

WORKDIR /app/server
RUN npm install

WORKDIR /app
COPY database/ ./database/
COPY server/ ./server/

WORKDIR /app/database
RUN npx prisma generate

WORKDIR /app/server
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app/server
ENV NODE_ENV=production

RUN apk add --no-cache openssl

COPY --from=builder /app/database /app/database
COPY --from=builder /app/server/package.json ./package.json
COPY --from=builder /app/server/node_modules ./node_modules
COPY --from=builder /app/server/dist ./dist

# Run as unprivileged node user
USER node

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4000/api/health').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "dist/index.js"]
