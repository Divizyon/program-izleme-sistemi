import type { EslesmeyenErisimKaydiDeposu } from "@/lib/erisim-kaydi";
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
// Kayıt özeti kişinin adını ve e-postasını gösterebilir (PO kararı, 8 Aralık):
// kişi bilgisi gösterilen her satır için erişim kaydı yazılır (ekran
// eslesmeyen_kayitlar, eşleşmeyen kaydın kimliğiyle). Kayıt yazılamazsa liste
// gösterilmez (503); katılımcı listesi ve detayıyla aynı kural.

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
  /** 401 oturum yok · 403 rol yetmiyor · 503 erişim kaydı yazılamadı */
  | { durum: 401 | 403 | 503 };

/**
 * Sıra: rol kontrolü, veri, erişim kaydı, gösterim. Rolü olmayan veri okumaz,
 * kayıt da yazılmaz. Kayıt yalnızca süzmeden sonra ekranda görünen ve kişi
 * bilgisi olan satırlar için, tek istekle yazılır.
 */
export async function eslesmeyenKayitlaraEris({
  oturum,
  suzme,
  veriOku,
  depo,
  simdi = () => new Date(),
}: {
  oturum: Oturum;
  suzme: Suzme;
  veriOku: () => Promise<readonly EslesmeyenKayit[] | null>;
  depo: EslesmeyenErisimKaydiDeposu;
  simdi?: () => Date;
}): Promise<EslesmeyenErisimSonucu> {
  const erisim = eslesmeyenKayitlarErisimi(oturum);
  if (erisim === 401 || oturum === null) return { durum: 401 };
  if (erisim !== 200) return { durum: 403 };

  const kayitlar = await veriOku();
  const satirlar = kayitlar ? eslesmeyenListesi(kayitlar, suzme) : [];

  const kisisel = satirlar.filter((s) => s.kisiBilgisi);
  if (kisisel.length > 0) {
    const zaman = simdi();
    try {
      await depo.ekleEslesmeyenler(
        kisisel.map((s) => ({
          kullaniciId: oturum.kullaniciId,
          eslesmeyenKayitId: s.id,
          ekran: "eslesmeyen_kayitlar" as const,
          zaman,
        })),
      );
    } catch {
      return { durum: 503 };
    }
  }

  return { durum: 200, veriVar: kayitlar !== null, satirlar };
}
