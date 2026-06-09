import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Pin the workspace root so Next doesn't pick up unrelated parent lockfiles.
  outputFileTracingRoot: path.join(__dirname, ".."),
  serverExternalPackages: ["@modelcontextprotocol/sdk"],
};

export default nextConfig;
