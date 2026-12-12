import type { NextConfig } from "next";
import { getServerEnv } from "./lib/env";

// Ortam değişkenlerini açılışta doğrula: eksik ya da hatalı bir değişken varsa
// next dev ve next build, değişkenin adını söyleyen bir hatayla durur.
getServerEnv();

// Geliştirme sunucusu (`npm run dev`) varsayılan olarak yalnızca localhost'tan
// gelen isteklere sayfanın JavaScript'ini verir. Ekip ortak test sitesini iç
// ağ adresinden (ör. http://10.5.50.123:3000) açınca diğer bilgisayarlarda
// JavaScript yüklenmiyor, hiçbir düğme çalışmıyordu. İç ağ adresleri (RFC
// 1918) izinli sayılır; internetteki adresler izinli değildir. Yalnızca
// geliştirme sunucusunu etkiler, `npm run build` / `npm start` değişmez.
const IC_AG_ADRESLERI = [
  "10.*.*.*",
  "192.168.*.*",
  ...Array.from({ length: 16 }, (_, i) => `172.${16 + i}.*.*`),
];

const nextConfig: NextConfig = {
  allowedDevOrigins: IC_AG_ADRESLERI,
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
