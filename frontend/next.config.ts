import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    // El destino se resuelve desde Next.js, que corre en la Mac.
    const api = (process.env.API_ORIGIN ?? "http://127.0.0.1:3001").replace(/\/$/, "");
    return [
      { source: "/api/fields/:path*", destination: `${api}/fields/:path*` },
      { source: "/api/monitoring-records", destination: `${api}/monitoring-records` },
      { source: "/api/uploads/:path*", destination: `${api}/uploads/:path*` },
    ];
  },
  async headers() {
    return [{
      source: "/sw.js",
      headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
    }];
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  webpack(config) {
    config.module.rules.unshift({
      test: /app[\\/]globals\.css$/,
      enforce: "pre",
      use: ["@tailwindcss/turbopack"],
    });
    return config;
  },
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
