import type { NextConfig } from "next";

// GitHub Pages용 빌드(GITHUB_PAGES=true)일 때만 정적 파일로 내보낸다.
// Pages 주소는 https://myroommate.github.io/my-budget-supabase/ 처럼 저장소 이름 아래에 열린다.
const isPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  ...(isPages
    ? {
        output: "export",
        basePath: "/my-budget-supabase",
        trailingSlash: true,
        // 정적 내보내기에는 이미지 최적화 서버가 없다 (이미지는 미리 WebP로 줄여 두었다).
        images: { unoptimized: true },
      }
    : {
        // Cache Components / Partial Prefetching은 정적 내보내기에서 지원되지 않아 일반 실행에서만 켠다.
        cacheComponents: true,
        partialPrefetching: true,
      }),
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
