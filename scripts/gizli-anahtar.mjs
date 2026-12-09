// İstemci paketinde gizli anahtar taraması (T-0.3, T-0.6). CLI:
// scripts/gizli-anahtar-kontrolu.mjs. Ayrı modül olması test edilebilsin diye.

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

/** Değerden bağımsız aranan iz: anahtarın adı ve onu okuyan kod. */
export const ARANANLAR = [
  "SUPABASE_SECRET_KEY",
  "servisIstemcisi",
  "sb_secret_",
];

/**
 * dotenv biçimli metinden bir değişkenin değerini okur (vercel pull'un
 * yazdığı .vercel/.env.*.local). Yoksa ya da boşsa undefined.
 * Desteklenen: AD=deger, AD="deger", AD='deger', başta `export `.
 */
export function envDegeri(metin, ad) {
  for (const satir of metin.split(/\r?\n/)) {
    const m = satir.match(
      /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/,
    );
    if (!m || m[1] !== ad) continue;
    let deger = m[2].trim();
    const tirnak = deger[0];
    if (
      (tirnak === '"' || tirnak === "'") &&
      deger.endsWith(tirnak) &&
      deger.length >= 2
    ) {
      deger = deger.slice(1, -1);
      if (tirnak === '"') deger = deger.replace(/\\n/g, "\n");
    }
    return deger === "" ? undefined : deger;
  }
  return undefined;
}

async function* dosyalar(klasor) {
  for (const giris of await readdir(klasor, { withFileTypes: true })) {
    const yol = join(klasor, giris.name);
    if (giris.isDirectory()) yield* dosyalar(yol);
    else yield yol;
  }
}

/**
 * Klasörlerdeki her dosyada izleri ve (verildiyse) anahtarın değerini arar.
 * Bulunanlarda değer hiçbir zaman döndürülmez; yalnızca yol ve neyin bulunduğu.
 */
export async function tara(klasorler, gizliDeger) {
  const bulunanlar = [];
  let taranan = 0;
  for (const klasor of klasorler) {
    for await (const yol of dosyalar(klasor)) {
      taranan++;
      const icerik = await readFile(yol, "utf8");
      for (const aranan of ARANANLAR) {
        if (icerik.includes(aranan))
          bulunanlar.push({ yol, ne: `"${aranan}"` });
      }
      if (gizliDeger && icerik.includes(gizliDeger)) {
        bulunanlar.push({ yol, ne: "SUPABASE_SECRET_KEY değeri" });
      }
    }
  }
  return { taranan, bulunanlar };
}
