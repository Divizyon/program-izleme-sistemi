import type { OlgunlukSeviyesi } from "./urun-kurallari";

// Ürünün gelişim aşaması (Selçuk kararı, 20 Aralık): Marketplace olgunluğu
// tasarımdaki dört aşamaya eşlenir. Boş → Fikir, demo → Prototip,
// beta → MVP, live → Yayında; durdurulan (discontinued) ürün sayılmaz.

export const URUN_ASAMALARI = ["Fikir", "Prototip", "MVP", "Yayında"] as const;

/** Aşama sırası (0 Fikir … 3 Yayında); sayılmayan ürün için null. */
export type UrunAsamasi = 0 | 1 | 2 | 3;

export function urunAsamasi(
  olgunluk: OlgunlukSeviyesi | null,
): UrunAsamasi | null {
  switch (olgunluk) {
    case null:
      return 0;
    case "demo":
      return 1;
    case "beta":
      return 2;
    case "live":
      return 3;
    default:
      return null;
  }
}
