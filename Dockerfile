FROM node:22-slim AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:22-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV SQLITE_PATH=/data/pinball.sqlite

COPY --from=builder /app/dist ./dist
COPY server.mjs ./server.mjs

RUN mkdir -p /data

EXPOSE 3000
CMD ["node", "server.mjs"]
