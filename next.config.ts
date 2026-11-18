import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // dev 서버는 localhost 외 호스트(127.0.0.1 등)에서 오는 JS 요청을 막아 hydration 이 안 되고 버튼이 먹통이 된다
  allowedDevOrigins: ["127.0.0.1"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
