# Многоэтапная сборка для Next.js приложения
# Этап 1: Сборка приложения
FROM node:18-alpine AS builder

# Устанавливаем рабочую директорию
WORKDIR /app

# Копируем файлы зависимостей
COPY package.json package-lock.json ./

# Устанавливаем зависимости
RUN npm ci --only=production=false

# Копируем исходный код
COPY . .

# Устанавливаем NODE_ENV для production build
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_BASE_PATH=/module-school-ranking

# Собираем приложение для продакшена
RUN npm run build

# Этап 2: Продакшен сервер с Next.js
FROM node:18-alpine AS production

WORKDIR /app

# Копируем package.json для установки production зависимостей
COPY package.json package-lock.json ./

# Устанавливаем только production зависимости
RUN npm ci --only=production

# Копируем собранное приложение
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma 2>/dev/null || true

# Копируем другие необходимые файлы
COPY --from=builder /app/middleware.ts ./middleware.ts 2>/dev/null || true
COPY --from=builder /app/i18n-config.ts ./i18n-config.ts 2>/dev/null || true

# Открываем порт 3000 для Next.js сервера
EXPOSE 3000

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_BASE_PATH=/module-school-ranking

# Запускаем Next.js сервер
CMD ["npm", "start"]


