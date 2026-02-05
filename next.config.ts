import type { NextConfig } from "next";

const basePath = "/module-school-ranking";
const isProd = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  output: "standalone",

  ...(isProd
      ? {
        basePath,
        assetPrefix: basePath,
      }
      : {}),

  images: {
    unoptimized: isProd,
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
  },

  poweredByHeader: false,
};

export default nextConfig;
