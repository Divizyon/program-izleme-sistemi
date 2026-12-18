// Vitrin (Marketplace ürünleri, V2 tasarımı): kategori ve platform süzgeci ile
// döner halkanın hesapları. Kategori ve platform adları veriden gelir;
// Marketplace'in sabit listesi burada tekrar yazılmaz.

import type { UrunSatiri } from "./urunler";

export const TUMU = "Tümü";
export const KATEGORISIZ = "Kategorisiz";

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

/** Platform düğmeleri: "Tümü" ve veride geçen platformlar, ilk görülme sırasıyla. */
export function platformSecenekleri(urunler: readonly VitrinUrunu[]): string[] {
  return [TUMU, ...new Set(urunler.flatMap((u) => u.platformlar))];
}

/**
 * Kategori düğümleri ve seçili platformdaki ürün sayıları. "Kategorisiz"
 * yalnızca kategorisi boş ürün varsa ve en sonda görünür.
 */
export function kategoriSecenekleri(
  urunler: readonly VitrinUrunu[],
  platform: string,
): { ad: string; sayi: number }[] {
  const uyan = urunler.filter((u) => platformUyar(u, platform));
  const adlar = [
    ...new Set(urunler.flatMap((u) => (u.kategori ? [u.kategori] : []))),
  ];
  if (urunler.some((u) => !u.kategori)) adlar.push(KATEGORISIZ);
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
