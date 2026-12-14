import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Class Nexus uses Next.js server actions and route handlers.
  // Do not enable output: "export"; the app needs a Node.js runtime.
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
