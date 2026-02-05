import type { NextConfig } from "next";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "/module-school-ranking";

const nextConfig: NextConfig = {
  output: "export",

  basePath: BASE,
  assetPrefix: BASE,
  trailingSlash: true,

  images: {
    unoptimized: true,
  },
};

export default nextConfig;
