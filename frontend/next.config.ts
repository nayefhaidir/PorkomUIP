import type { NextConfig } from "next";
const goApiUrl = (process.env.GO_API_URL ?? "http://localhost:8080").replace(/\/$/, "");

const nextConfig: NextConfig = {
  output: process.env.STATIC_EXPORT === "true" ? "export" : "standalone",
  trailingSlash: process.env.STATIC_EXPORT === "true",
  poweredByHeader: false,
  outputFileTracingRoot: process.cwd(),
  ...(process.env.STATIC_EXPORT === "true" ? {} : {
    async rewrites() {
      return { beforeFiles: [{ source: "/api/:path*", destination: `${goApiUrl}/api/:path*` }] };
    },
  }),
};
export default nextConfig;
