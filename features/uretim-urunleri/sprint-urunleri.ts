// Sprint ürünleri V8 (tuval "Ürünler · Sprint ürünleri V8"): dönem, gelişim
// programı (dal), tür ve aşamaya göre ürün sayıları. Saf hesap; veri
// features/uretim-urunleri/veri.ts'ten.
//
// Veri kuralları (veri-kontrol2, brief3):
// - Dal = categories.unit (Yazılım, Animasyon, Yeni Medya); tür = kategori adı
//   (Yapay zekâ kendi dalının içinde tür).
// - Aşama = lib/urun-asamasi.ts eşlemesi; durdurulan ürün sayılmaz.
// - Dönem = periods.name; yalnız gerçek dönemler ("QA" test dönemleri yok).
//   Dönemi ya da dalı olmayan ürün panoda yer almaz.

import { urunAsamasi, type UrunAsamasi } from "@/lib/urun-asamasi";
import type { OlgunlukSeviyesi } from "@/lib/urun-kurallari";

export const VERI_YOK = "Veri yok";

export const DALLAR = [
  { kod: "yazilim", ad: "Yazılım" },
  { kod: "animasyon", ad: "Animasyon" },
  { kod: "yeni_medya", ad: "Yeni Medya" },
] as const;

export type DalKodu = (typeof DALLAR)[number]["kod"];

export interface SprintUrunu {
  donem: string;
  dal: DalKodu;
  tur: string;
  asama: UrunAsamasi;
}

/** Ürün listesinden panoya giden satırlar. */
export function sprintUrunleri(
  urunler: readonly {
    id: string;
    kategori: string | null;
    olgunluk: OlgunlukSeviyesi | null;
  }[],
  dalDonem: ReadonlyMap<string, { dal: string | null; donem: string | null }>,
): SprintUrunu[] {
  return urunler.flatMap((u) => {
    const ek = dalDonem.get(u.id);
    const dal = DALLAR.find((d) => d.kod === ek?.dal)?.kod;
    const asama = urunAsamasi(u.olgunluk);
    if (!ek?.donem || /^QA\b/i.test(ek.donem) || !dal || asama === null)
      return [];
    return [{ donem: ek.donem, dal, tur: u.kategori ?? VERI_YOK, asama }];
  });
}

export interface Donem {
  /** Kısa ad (D1, D2 …), dönem sırasıyla. */
  id: string;
  ad: string;
}

/** Dönemler başlangıç sırasıyla (ad: "2024 Güz", "2025 Bahar" …). */
export function donemler(
  urunler: readonly Pick<SprintUrunu, "donem">[],
): Donem[] {
  const sira = (ad: string) => {
    const [yil, mevsim] = ad.split(" ");
    return Number(yil) * 2 + (/bahar/i.test(mevsim ?? "") ? 0 : 1);
  };
  return [...new Set(urunler.map((u) => u.donem))]
    .sort((a, b) => sira(a) - sira(b) || a.localeCompare(b, "tr"))
    .map((ad, i) => ({ id: `D${i + 1}`, ad }));
}

export const yuzde = (pay: number, payda: number) =>
  payda ? Math.round((pay / payda) * 100) : 0;
