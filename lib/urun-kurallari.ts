import type { MarketplaceUrunu } from "@/lib/marketplace-urunleri";

// Ürün olgunluğu ve sprinti için ortak kurallar. Üretim görünümü (Epic 4,
// features/uretim-urunleri) ve gerçekleşen ürün sayımı (Epic 6,
// lib/gerceklesen-urun-sayimi.ts) aynı kuralı kullanır: Epic 6 yeni bir ürün
// kuralı tanımlamaz. Bir özellik başka özelliği içe aktaramadığı için kural
// buradadır; davranış, Epic 4'te olduğu gibidir.

/** Boş olgunluk ya da kaynak değerinin ekrandaki adı. */
export const BELIRTILMEMIS = "Belirtilmemiş";

/** Marketplace sitesi; MARKETPLACE_SITE_URL boşsa ve ürünün sayfası yoksa bu açılır. */
export const MARKETPLACE_ADRESI = "https://marketplace.divizyon.dev/";

/** Olgunluk seviyeleri (marketplace.maturity_levels, dv sözlük verisi). */
export const OLGUNLUK_SEVIYELERI = [
  { kod: "demo", ad: "Demo" },
  { kod: "beta", ad: "Beta" },
  { kod: "live", ad: "Yayında" },
  { kod: "discontinued", ad: "Durduruldu" },
] as const;

export type OlgunlukSeviyesi = (typeof OLGUNLUK_SEVIYELERI)[number]["kod"];

/** Bilinen seviyenin kodu; boş ya da bilinmeyen değer için null. */
export function olgunlukKodu(deger: string | null): OlgunlukSeviyesi | null {
  return OLGUNLUK_SEVIYELERI.find((s) => s.kod === deger)?.kod ?? null;
}

/** Seviyenin adı; bilinmeyen değer olduğu gibi, boş değer "Belirtilmemiş". */
export function olgunlukAdi(deger: string | null): string {
  if (!deger) return BELIRTILMEMIS;
  return OLGUNLUK_SEVIYELERI.find((s) => s.kod === deger)?.ad ?? deger;
}

/**
 * Ürünün sprint durumu (Epic 4 sprint hücresi):
 *  - eslesti: ortak listedeki sprint; id sprintin kimliği (metin).
 *  - eslesmedi: ortak listede yok ya da Sprint case ürününde sprint boş.
 *  - yok: kaynağı Sprint case olmayan ürün; sprint boştur, eşleşmedi sayılmaz.
 */
export type UrunSprinti =
  { durum: "eslesti"; id: string } | { durum: "eslesmedi" } | { durum: "yok" };

export function urunSprinti(
  u: Pick<MarketplaceUrunu, "sprintEslesme" | "sprintId">,
): UrunSprinti {
  if (u.sprintEslesme === "eslesti" && u.sprintId !== null) {
    return { durum: "eslesti", id: String(u.sprintId) };
  }
  return { durum: u.sprintEslesme === "yok" ? "yok" : "eslesmedi" };
}
