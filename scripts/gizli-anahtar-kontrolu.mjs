// Build sonrası istemci paketinde (.next/static) service_role anahtarı ya da
// onu okuyan kod var mı diye bakar (T-0.3). Bulursa 1 ile çıkar.
//
//   npm run build && npm run check:gizli
//
// SUPABASE_SECRET_KEY ortamda tanımlıysa değerin kendisi de aranır; değer
// hiçbir zaman ekrana yazılmaz.

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const KLASOR = ".next/static";
const ARANANLAR = ["SUPABASE_SECRET_KEY", "servisIstemcisi", "sb_secret_"];
const deger = process.env.SUPABASE_SECRET_KEY;

async function* dosyalar(klasor) {
  for (const giris of await readdir(klasor, { withFileTypes: true })) {
    const yol = join(klasor, giris.name);
    if (giris.isDirectory()) yield* dosyalar(yol);
    else yield yol;
  }
}

let bulunan = 0;
let taranan = 0;
try {
  for await (const yol of dosyalar(KLASOR)) {
    taranan++;
    const icerik = await readFile(yol, "utf8");
    for (const aranan of ARANANLAR) {
      if (icerik.includes(aranan)) {
        console.error(`${yol}: "${aranan}" bulundu`);
        bulunan++;
      }
    }
    if (deger && icerik.includes(deger)) {
      console.error(`${yol}: SUPABASE_SECRET_KEY değeri bulundu`);
      bulunan++;
    }
  }
} catch (hata) {
  console.error(`${KLASOR} okunamadı; önce npm run build çalıştırın.`, hata);
  process.exit(1);
}

if (bulunan > 0) process.exit(1);
console.log(`${taranan} dosya tarandı; istemci paketinde gizli anahtar yok.`);
