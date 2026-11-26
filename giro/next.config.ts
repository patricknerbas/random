import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // car photos are shrunk in the browser, but server actions still carry form data
    serverActions: { bodySizeLimit: "2mb" },
  },
};

export default nextConfig;
