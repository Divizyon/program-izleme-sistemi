// Build sonrası istemci paketinde service_role anahtarı ya da onu okuyan kod
// var mı diye bakar (T-0.3, T-0.6). Bulursa 1 ile çıkar.
//
//   npm run build && npm run check:gizli                 # .next/static
//   npm run check:gizli -- .vercel/output/static         # Vercel'e yüklenecek çıktı
//
// Anahtarın değeri de aranır: SUPABASE_SECRET_KEY ortamda tanımlıysa ondan,
// GIZLI_ENV_DOSYASI verildiyse o dosyadan (ör. vercel pull'un yazdığı
// .vercel/.env.preview.local). Değer hiçbir zaman ekrana yazılmaz.

import { readFile } from "node:fs/promises";

import { envDegeri, tara } from "./gizli-anahtar.mjs";

const klasorler = process.argv.slice(2);
if (klasorler.length === 0) klasorler.push(".next/static");

let deger = process.env.SUPABASE_SECRET_KEY || undefined;
const envDosyasi = process.env.GIZLI_ENV_DOSYASI;
if (!deger && envDosyasi) {
  try {
    deger = envDegeri(
      await readFile(envDosyasi, "utf8"),
      "SUPABASE_SECRET_KEY",
    );
  } catch (hata) {
    console.error(`${envDosyasi} okunamadı.`, hata.code ?? "");
    process.exit(1);
  }
}

let sonuc;
try {
  sonuc = await tara(klasorler, deger);
} catch (hata) {
  console.error(
    `${klasorler.join(", ")} okunamadı; önce build alın.`,
    hata.code ?? "",
  );
  process.exit(1);
}

for (const b of sonuc.bulunanlar) console.error(`${b.yol}: ${b.ne} bulundu`);
if (sonuc.bulunanlar.length > 0) process.exit(1);
console.log(
  `${sonuc.taranan} dosya tarandı (${klasorler.join(", ")}); ` +
    `anahtar değeri ${deger ? "de arandı" : "tanımlı değil, yalnızca izler arandı"}; ` +
    "istemci paketinde gizli anahtar yok.",
);
