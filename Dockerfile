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

# Собираем приложение для продакшена (статический экспорт)
RUN npm run build

# Этап 2: Продакшен сервер
FROM nginx:alpine AS production

# Копируем собранное приложение из этапа сборки
COPY --from=builder /app/out /usr/share/nginx/html/module-school-ranking

# Устанавливаем правильные права доступа
RUN chmod -R 755 /usr/share/nginx/html/

# Копируем кастомную конфигурацию nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Открываем порт 80
EXPOSE 80

# Запускаем nginx
CMD ["nginx", "-g", "daemon off;"]


