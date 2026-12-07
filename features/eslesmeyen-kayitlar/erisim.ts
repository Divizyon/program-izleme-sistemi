import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

import {
  eslesmeyenListesi,
  type EslesmeyenKayit,
  type ListeSatiri,
  type Suzme,
} from "./liste";

// Eşleşmeyen kayıtlar ekranı (T-17.2). Hangi rolün göreceğine lib/yetki.ts
// karar verir; burada kural yazılmaz. Oturum lib/oturum.ts ile okunur.

export function eslesmeyenKayitlarErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.eslesmeyen_kayitlar.adres);
}

export type EslesmeyenErisimSonucu =
  | {
      durum: 200;
      /** Veri okunamadıysa false; ekran bunu söyler. */
      veriVar: boolean;
      satirlar: ListeSatiri[];
    }
  | { durum: 401 | 403 };

/** Sıra: rol kontrolü, sonra veri. Rolü olmayan veri okumaz. */
export async function eslesmeyenKayitlaraEris({
  oturum,
  suzme,
  veriOku,
}: {
  oturum: Oturum;
  suzme: Suzme;
  veriOku: () => Promise<readonly EslesmeyenKayit[] | null>;
}): Promise<EslesmeyenErisimSonucu> {
  const erisim = eslesmeyenKayitlarErisimi(oturum);
  if (erisim === 401) return { durum: 401 };
  if (erisim !== 200) return { durum: 403 };

  const kayitlar = await veriOku();
  return {
    durum: 200,
    veriVar: kayitlar !== null,
    satirlar: kayitlar ? eslesmeyenListesi(kayitlar, suzme) : [],
  };
}
