# ========== BUILD ==========
FROM node:18-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_BASE_PATH=/module-school-ranking

RUN npm run build

# ========== PRODUCTION ==========
FROM nginx:alpine

COPY --from=builder /app/out /usr/share/nginx/html/module-school-ranking
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
