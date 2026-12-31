import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Bawaannya 1 MB, terlalu kecil untuk foto label.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  turbopack: {
    // Tailwind CSS memproses semua berkas .css.
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
