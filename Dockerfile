# Production Dockerfile for Mushroom Bot Studio (Railway / Zeabur / VPS)
FROM node:22-slim AS builder

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:22-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0

COPY --from=builder /app/package.json /app/package-lock.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/skills ./skills
COPY --from=builder /app/data ./data

# Mount a Persistent Volume at /app/data on Railway / Zeabur so uploads, mockups & workspace.json persist across deploys!
VOLUME ["/app/data"]

EXPOSE 3030
CMD ["sh", "-c", "npx next start -H 0.0.0.0 -p ${PORT:-3030}"]
