import { etkinlikTuruGrubu } from "@/lib/etkinlik-turu";
import type { GelisimProgrami } from "@/lib/gelisim-programi";
import {
  ornekEtkinlikler,
  ornekKatilanEkipleri,
  ornekKayit,
} from "@/lib/ornek-program-verisi";
import { formatGun } from "@/lib/tarih";

import type { EkranEtkinligi } from "./etkinlikler";

/** Takvimde görünen örnek etkinlik ve programları (lib/ornek-program-verisi). */
export type OrnekEkranEtkinligi = EkranEtkinligi & {
  programlar: readonly GelisimProgrami[];
};

/** Gerçek etkinliklerin ilk ve son günü arasındaki örnek etkinlikler. */
export function ornekTakvim(
  gercekler: readonly EkranEtkinligi[],
  simdi: Date,
): OrnekEkranEtkinligi[] {
  const gunler = gercekler.map((e) => e.gun).sort();
  if (gunler.length === 0) return [];
  return ornekEtkinlikler(gunler[0], gunler.at(-1)!).map((e) => {
    const an = (saat: string) => `${e.gun}T${saat}:00+03:00`;
    const gecti = new Date(an(e.bitisSaati)) < simdi;
    const katilanEkipleri = gecti ? ornekKatilanEkipleri(e) : [];
    const tur = etkinlikTuruGrubu(e.kind);
    return {
      id: e.id,
      gun: e.gun,
      ad: e.ad,
      turAdi: tur.ad,
      turKodu: null,
      turGrubu: tur.kod,
      baslangicAni: an(e.baslangicSaati),
      bitisAni: an(e.bitisSaati),
      tarihMetni: formatGun(e.gun),
      baslangicSaati: e.baslangicSaati,
      bitisSaati: e.bitisSaati,
      kayit: { durum: "var", sayi: ornekKayit(e) },
      katilim: gecti
        ? {
            katilan: katilanEkipleri.length,
            eslesmeyen: 0,
            katilanEkipleri,
          }
        : null,
      programlar: e.programlar,
    };
  });
}
