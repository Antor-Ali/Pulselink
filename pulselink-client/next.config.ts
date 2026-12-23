import type { NextConfig } from "next";

// Optional same-origin API proxy for production. When BACKEND_URL is set
// (e.g. https://pulselink-api.onrender.com), all /api/* requests from the
// browser are forwarded to the Express server by Next.js. This keeps Better
// Auth cookies first-party and eliminates cross-origin/CORS cookie issues.
const backendUrl = process.env.BACKEND_URL?.trim().replace(/\/+$/, "");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    if (!backendUrl) return [];
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
