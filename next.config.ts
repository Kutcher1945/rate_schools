import type { NextConfig } from "next";

const basePath = "/module-school-ranking";

const nextConfig: NextConfig = {
  output: "standalone",

  basePath,
  assetPrefix: basePath,

  // Чтобы корректно работали картинки при деплое через nginx / прокси
  images: {
    unoptimized: true,        // важно для standalone + nginx
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
  },

  // Полезно для CI/CD и докера
  poweredByHeader: false,

  // Если будешь использовать i18n дальше — можно включить позже
  // i18n: {
  //   locales: ["ru", "en", "kz"],
  //   defaultLocale: "ru",
  // },

  // Турбопак можно оставить — он ок для билда
  experimental: {
    turbo: true,
  },

  // Убираем лишнюю телеметрию в проде
  env: {
    NEXT_TELEMETRY_DISABLED: "1",
  },
};

export default nextConfig;
