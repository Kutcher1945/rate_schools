import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Для продакшена включаем статический экспорт
  ...(process.env.NODE_ENV === 'production' && {
    output: 'export',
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
