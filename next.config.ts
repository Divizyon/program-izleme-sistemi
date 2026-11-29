import type { NextConfig } from "next";
import { getServerEnv } from "./lib/env";

// Ortam değişkenlerini açılışta doğrula: eksik ya da hatalı bir değişken varsa
// next dev ve next build, değişkenin adını söyleyen bir hatayla durur.
getServerEnv();

const nextConfig: NextConfig = {
  /* config options here */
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
};

export default nextConfig;
