// Ortak haftalık değişim kuralı · T-31.0
//
// US-31, 33 ve 34 haftalık değişimi buradan hesaplar;
// kuralın yazılı hali docs/kurallar/haftalik-degisim.md'de.
//
// Değişim = mevcut hafta oranı − önceki hafta oranı (puan)
// Oranlar ortak devam kuralından gelir (0–100 arası ya da null).
// İki orandan biri yoksa değişim de yoktur ve "—" gösterilir.

export type DegisimYonu = "artis" | "dusus" | "degismedi";

export interface DegisimSonucu {
  /** Puan farkı, bir ondalığa yuvarlanmış. */
  puan: number;
  yon: DegisimYonu;
}

/** Oranı ekranda gösterildiği gibi bir ondalığa yuvarlar. */
function yuvarla(deger: number): number {
  return Math.round(deger * 10) / 10;
}

/**
 * Haftalık değişim. Fark, ekranda görünen (bir ondalığa yuvarlanmış)
 * oranlar üzerinden hesaplanır; böylece gösterilen sayılarla tutarlı olur.
 * Mevcut ya da önceki hafta oranı yoksa null döner.
 */
export function haftalikDegisim(
  mevcutOran: number | null,
  oncekiOran: number | null,
): DegisimSonucu | null {
  if (mevcutOran === null || oncekiOran === null) return null;

  const puan = yuvarla(yuvarla(mevcutOran) - yuvarla(oncekiOran));
  if (puan > 0) return { puan, yon: "artis" };
  if (puan < 0) return { puan, yon: "dusus" };
  return { puan: 0, yon: "degismedi" };
}

const YON_METNI: Record<DegisimYonu, string> = {
  artis: "artış",
  dusus: "düşüş",
  degismedi: "değişmedi",
};

/**
 * Ekrandaki metin: "−6 puan, düşüş", "+2,5 puan, artış", "0 puan, değişmedi".
 * Değişim yoksa "—".
 */
export function formatDegisim(sonuc: DegisimSonucu | null): string {
  if (sonuc === null) return "—";

  const mutlak = Math.abs(sonuc.puan).toLocaleString("tr-TR", {
    maximumFractionDigits: 1,
  });
  const isaret = sonuc.yon === "artis" ? "+" : sonuc.yon === "dusus" ? "−" : "";
  return `${isaret}${mutlak} puan, ${YON_METNI[sonuc.yon]}`;
}
