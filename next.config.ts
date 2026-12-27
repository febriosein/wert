import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native / WASM packages are loaded from node_modules at runtime instead of being bundled.
  serverExternalPackages: ["@node-rs/argon2", "heic-convert", "heic-decode", "libheif-js"],
  async headers() {
    return [
      {
        // Engine files from scripts/copy-vendor-assets.mjs: the version is in the path, so a copy
        // in the browser cache never goes stale.
        source: "/vendor/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
  turbopack: {
    resolveAlias: {
      fs: { browser: "./src/lib/tools/engine/empty.ts" },
      path: { browser: "./src/lib/tools/engine/empty.ts" },
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
