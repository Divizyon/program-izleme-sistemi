// Vitrin (Marketplace ürünleri, V2 tasarımı): kategori ve platform süzgeci ile
// döner halkanın hesapları. Kategori ve platform düğmeleri Marketplace'in sabit
// listesinden (E4-T09 kartı); listede olmayan bir değer veride geçerse sona eklenir.

import type { UrunSatiri } from "./urunler";

export const TUMU = "Tümü";
export const KATEGORISIZ = "Kategorisiz";

/** Marketplace'in sabit kategori ve platform listeleri (E4-T09 kartı). */
export const KATEGORILER = [
  "Web",
  "Mobil",
  "Yapay zekâ",
  "Blockchain",
  "Araç/Kütüphane",
  "Diğer",
] as const;
export const PLATFORMLAR = ["Web", "Mobil", "Masaüstü", "Diğer"] as const;

/** Kart genişliği (px); halkanın yarıçapı buna göre büyür. */
export const KART_GENISLIGI = 260;

export interface VitrinSecimi {
  kategori: string;
  platform: string;
}

export const VARSAYILAN_SECIM: VitrinSecimi = {
  kategori: TUMU,
  platform: TUMU,
};

type VitrinUrunu = Pick<UrunSatiri, "kategori" | "platformlar">;

const kategoriAdi = (u: VitrinUrunu) => u.kategori ?? KATEGORISIZ;

const platformUyar = (u: VitrinUrunu, platform: string) =>
  platform === TUMU || u.platformlar.includes(platform);

export function vitrineSuz<T extends VitrinUrunu>(
  urunler: readonly T[],
  secim: VitrinSecimi,
): T[] {
  return urunler.filter(
    (u) =>
      platformUyar(u, secim.platform) &&
      (secim.kategori === TUMU || kategoriAdi(u) === secim.kategori),
  );
}

/** Platform düğmeleri: "Tümü", sabit liste, sonra veride geçen başka platformlar. */
export function platformSecenekleri(urunler: readonly VitrinUrunu[]): string[] {
  return [
    TUMU,
    ...new Set([...PLATFORMLAR, ...urunler.flatMap((u) => u.platformlar)]),
  ];
}

/**
 * Kategori düğümleri ve seçili platformdaki ürün sayıları: sabit liste (ürünü
 * olmayan da 0 ile), veride geçen başka kategoriler ve en sonda "Kategorisiz".
 */
export function kategoriSecenekleri(
  urunler: readonly VitrinUrunu[],
  platform: string,
): { ad: string; sayi: number }[] {
  const uyan = urunler.filter((u) => platformUyar(u, platform));
  const adlar = [
    ...new Set([
      ...KATEGORILER,
      ...urunler.flatMap((u) => (u.kategori ? [u.kategori] : [])),
    ]),
    KATEGORISIZ,
  ];
  return [
    { ad: TUMU, sayi: uyan.length },
    ...adlar.map((ad) => ({
      ad,
      sayi: uyan.filter((u) => kategoriAdi(u) === ad).length,
    })),
  ];
}

/** Komşu kartlar üst üste binmesin diye yarıçap kart sayısıyla büyür. */
export function halkaYaricapi(n: number): number {
  if (n < 3) return 320;
  return Math.max(
    320,
    Math.round(KART_GENISLIGI / 2 / Math.tan(Math.PI / n)) + 70,
  );
}

/** Döndürme adımından öndeki kartın sırası (eksi adımlar da sarar). */
export function onIndeks(dondurme: number, n: number): number {
  return n === 0 ? 0 : ((dondurme % n) + n) % n;
}

/** Kartın öndekine en kısa yoldan işaretli uzaklığı (-n/2..n/2). */
export function onaUzaklik(sira: number, on: number, n: number): number {
  let d = sira - on;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  return d;
}
