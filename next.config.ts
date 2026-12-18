import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native / WASM packages are loaded from node_modules at runtime instead of being bundled.
  serverExternalPackages: ["@node-rs/argon2", "heic-convert", "heic-decode", "libheif-js"],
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
