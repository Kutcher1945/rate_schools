# --------- STAGE 1: BUILD ----------
FROM node:18-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --only=production=false

COPY . .

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Важно: Next соберёт папку /app/out (static export)
RUN npm run build

# --------- STAGE 2: PRODUCTION (NGINX) ----------
FROM nginx:alpine AS production

# Кладём статику строго в подпапку модуля
COPY --from=builder /app/out /usr/share/nginx/html/module-school-ranking

# Кастомный nginx для SPA в подпапке
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
