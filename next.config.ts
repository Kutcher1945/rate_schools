import type { NextConfig } from "next";

console.log(">>> NEXT_PUBLIC_BASE_PATH:", process.env.NEXT_PUBLIC_BASE_PATH);

const nextConfig: NextConfig = {
  // ВАЖНО: модуль собираем статикой под nginx/ingress
  output: "export",

  // Путь модуля внутри оболочки OpenData
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  assetPrefix: process.env.NEXT_PUBLIC_BASE_PATH || "",
  trailingSlash: true,

  images: {
    unoptimized: true,
    formats: ["image/avif", "image/webp"],
  },

  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
