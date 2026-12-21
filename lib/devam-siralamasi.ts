import type { SiralamaYonu } from "./ortak-filtre";

// Devam oranına göre sıralama · T-29.1 (US-29)
//
// Ekip özeti ve katılımcı devam listesi "Devam Oranı" sütun başlığından
// sıralanır. Kural docs/kurallar/devam-siralamasi.md'de.
//
//   - Artan: en düşük oran üstte (ilk tıklama); azalan: en yüksek üstte.
//   - Eşit oranda devamsız etkinliği fazla olan üstte (iki yönde de).
//   - Oranı olmayan satır ("—") iki yönde de sonda.
//   - Kalan eşitlikte gelen sıra korunur (kararlı).
//   - Sıralama yalnızca verilen (filtreden geçmiş, görünen) satırlara uygulanır.

/** Adreste sıralama alanının adı: ?sirala=devam */
export const DEVAM_SIRALAMA_ALANI = "devam";
export type DevamSiralamaAlani = typeof DEVAM_SIRALAMA_ALANI;

/**
 * Uygulamadaki bütün sıralanabilir alanlar. Tarayıcıdaki bileşenler adresteki
 * sıralamayı bu listeye göre çözer (sorgudakiSiralama); ekranın kabul etmediği
 * alanı sunucu zaten yok sayar (ortakFiltreyiOku).
 */
export const SIRALAMA_ALANLARI: readonly string[] = [DEVAM_SIRALAMA_ALANI];

export interface DevamSiralamaDegeri {
  /** 0–100; hesaplanamıyorsa null. */
  oran: number | null;
  /** Devamsız olunan etkinlik sayısı. */
  devamsiz: number;
}

export function devamaGoreSirala<T>(
  satirlar: readonly T[],
  yon: SiralamaYonu,
  oku: (satir: T) => DevamSiralamaDegeri,
): T[] {
  const carpan = yon === "azalan" ? -1 : 1;
  return satirlar
    .map((satir, sira) => ({ satir, sira, d: oku(satir) }))
    .sort((x, y) => {
      if (x.d.oran === null || y.d.oran === null) {
        if (x.d.oran === y.d.oran) return x.sira - y.sira;
        return x.d.oran === null ? 1 : -1;
      }
      return (
        carpan * (x.d.oran - y.d.oran) ||
        y.d.devamsiz - x.d.devamsiz ||
        x.sira - y.sira
      );
    })
    .map((x) => x.satir);
}

/**
 * Sütun başlığına tıklanınca seçilecek yön: sıralama yoksa ya da azalansa
 * artan, artansa azalan.
 */
export function sonrakiYon(mevcut: SiralamaYonu | null): SiralamaYonu {
  return mevcut === "artan" ? "azalan" : "artan";
}
