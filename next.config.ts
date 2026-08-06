import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Docker/self-host only — Vercel uses its own build adapter
  ...(process.env.DOCKER_BUILD === "1" ? { output: "standalone" as const } : {}),
};

export default nextConfig;
