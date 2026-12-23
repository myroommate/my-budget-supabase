import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 같은 네트워크의 다른 기기(폰·다른 PC)가 IP로 개발 서버에 접속할 수 있게 허용
  allowedDevOrigins: ["10.4.4.101"],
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
