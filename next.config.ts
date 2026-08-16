import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // GitHub Pages 정적 호스팅을 위한 Static HTML Export 설정
  output: "export",
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
};

export default nextConfig;
