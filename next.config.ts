import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Используем обычный Next.js сервер (не статический экспорт)
  // так как у нас есть динамические API роуты и внешние запросы
  ...(process.env.NODE_ENV === 'production' && {
    basePath: '/module-school-ranking',
    assetPrefix: '/module-school-ranking',
    trailingSlash: true,
  }),

  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    // imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  /* config options here */
};

export default nextConfig;
