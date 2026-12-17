import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev server only: lets a browser on 127.0.0.1 load the dev scripts.
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
