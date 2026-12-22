import {
  etkinlikProgramlari,
  GELISIM_PROGRAMLARI,
  type GelisimProgrami,
} from "@/lib/gelisim-programi";

import {
  etkinlikDurumu,
  etkinlikSirasi,
  type EkranEtkinligi,
} from "./etkinlikler";
import type { OrnekEkranEtkinligi } from "./ornek-takvim";

const YAKLASAN_SAYISI = 3;

/**
 * Ana sayfa · Yaklaşan etkinlikler (PO, 23 Aralık): üç programın her birinden
 * en yakın etkinlik. Etkinliği kalmayan programın yeri sıradaki en yakın
 * etkinlikle dolar. Liste tarih sırasındadır.
 */
export function yaklasanEtkinlikler(
  etkinlikler: readonly EkranEtkinligi[],
  ornekler: readonly OrnekEkranEtkinligi[],
  simdi: Date,
): EkranEtkinligi[] {
  const adaylar: {
    etkinlik: EkranEtkinligi;
    programlar: readonly GelisimProgrami[];
  }[] = [
    ...etkinlikler.map((e) => ({
      etkinlik: e,
      programlar: etkinlikProgramlari(e.id),
    })),
    ...ornekler.map((e) => ({ etkinlik: e, programlar: e.programlar })),
  ]
    .filter((a) => etkinlikDurumu(a.etkinlik, simdi) !== "gerceklesti")
    .sort((a, b) => etkinlikSirasi(a.etkinlik, b.etkinlik));

  const secilen = new Set<EkranEtkinligi>();
  for (const { kod } of GELISIM_PROGRAMLARI) {
    const ilk = adaylar.find((a) => a.programlar.includes(kod));
    if (ilk) secilen.add(ilk.etkinlik);
  }
  for (const { etkinlik } of adaylar) {
    if (secilen.size >= YAKLASAN_SAYISI) break;
    secilen.add(etkinlik);
  }
  return [...secilen].sort(etkinlikSirasi);
}

/** Takvimden gelen adın sonundaki "(weekly)" eki listede yazmaz (PO, 23 Aralık). */
export function etkinlikListeAdi(ad: string): string {
  return ad.replace(/\s*\(weekly\)/gi, "").trim() || ad;
}
