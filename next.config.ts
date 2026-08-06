import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-host / offline portable package
  output: "standalone",
  serverExternalPackages: [
    "@electric-sql/pglite",
    "pglite-prisma-adapter",
  ],
};

export default nextConfig;
