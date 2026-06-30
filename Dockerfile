# Telegram referral bot — Node.js (grammY), multi-stage build (polling rejimi)

# ---- Builder: barcha paketlar bilan TypeScript'ni quradi ----
FROM node:20-slim AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---- Runtime: faqat prod paketlar + tayyor dist ----
FROM node:20-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=builder /app/dist ./dist
COPY img ./img

# .env konteynerga COPY qilinmaydi — runtime'da --env-file yoki compose orqali beriladi.
# exec-form CMD: SIGTERM to'g'ridan-to'g'ri Node'ga yetib boradi (graceful shutdown).
CMD ["node", "dist/index.js"]
