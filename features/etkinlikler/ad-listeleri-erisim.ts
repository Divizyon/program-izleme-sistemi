import type { EtkinlikErisimKaydiDeposu } from "@/lib/erisim-kaydi";
import { kisiselVeriyiGorebilir, type Oturum } from "@/lib/yetki";

// Etkinlik ad listelerinin erişimi · E10-T04 (US-10.2.1: AC-12).
//
// Adlar kişisel veridir: liste her açıldığında erişim kaydına yazılır (PO
// kararı, 5 Aralık); kayıt yazılamazsa liste açılmaz (503) ve ekran nedenini
// yazar. Açılış başına tek satır yazılır: kim, ne zaman, hangi etkinlik;
// kişi kolonları boştur (Teknik Liderlik, 12 Aralık; divizyon-veri#235).
// Boş listenin açılışı da kayda geçer. Kaydı yalnızca Direktörlük görür; bu
// epikte kaydı gösteren ekran yoktur.
//
// Sıra: rol, veri, erişim kaydı, gösterim (features/eslesmeyen-kayitlar/
// erisim.ts ile aynı). Rolü olmayan veri okumaz, kayıt da yazılmaz.

/** Erişim kaydındaki ekran adı (participant_access_log_screen_check). */
export const AD_LISTESI_EKRANI = "etkinlik_detayi" as const;

export type AdListesiErisimSonucu<T> =
  | { durum: 200; veri: T }
  /** 401 oturum yok · 403 rol yetmiyor · 503 erişim kaydı yazılamadı */
  | { durum: 401 | 403 | 503 };

/**
 * Etkinliğin ad listelerini açar. Erişim kaydı veri okunduktan sonra,
 * gösterimden önce yazılır; yazılamazsa veri ekrana gitmez.
 */
export async function adListesiniAc<T>({
  oturum,
  etkinlikId,
  veriOku,
  depo,
  simdi = () => new Date(),
}: {
  oturum: Oturum;
  etkinlikId: string;
  veriOku: () => Promise<T>;
  depo: EtkinlikErisimKaydiDeposu;
  simdi?: () => Date;
}): Promise<AdListesiErisimSonucu<T>> {
  if (oturum === null) return { durum: 401 };
  if (!kisiselVeriyiGorebilir(oturum.rol)) return { durum: 403 };

  const veri = await veriOku();
  try {
    await depo.ekleEtkinlik({
      kullaniciId: oturum.kullaniciId,
      etkinlikId,
      ekran: AD_LISTESI_EKRANI,
      zaman: simdi(),
    });
  } catch {
    return { durum: 503 };
  }
  return { durum: 200, veri };
}
