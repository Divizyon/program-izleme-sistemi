import { kisiselVeriyiGorebilir, type Oturum } from "@/lib/yetki";

// Etkinlik ad listelerinin erişimi · E10-T04 (US-10.2.1: AC-12).
//
// Adlar kişisel veridir: liste her açıldığında erişim kaydına yazılır
// (PO kararı, 5 Aralık); kayıt yazılamazsa liste açılmaz (503) ve ekran
// nedenini yazar. Kaydı yalnızca Direktörlük görür; bu epikte kaydı gösteren
// ekran yoktur. Sıra: rol, veri, erişim kaydı, gösterim (features/
// eslesmeyen-kayitlar/erisim.ts ile aynı).
//
// Erişim kaydının tablosu (izleme.participant_access_log) etkinlik hedefini
// henüz kabul etmiyor (divizyon-veri'de ayrı iş; Teknik Liderlik kararı
// bekliyor). Depo bu yüzden arayüz olarak durur; gerçek depo gelene kadar
// erisim-deposu.ts'teki yer tutucu kullanılır ve liste açılmaz.

/** Erişim kaydındaki ekran adı; tablo kısıtına eklenecek değer. */
export const AD_LISTESI_EKRANI = "etkinlik_ad_listesi" as const;

export interface EtkinlikAdListesiErisimKaydi {
  /** Listeyi açan kullanıcı. */
  kullaniciId: string;
  /** Listesi açılan etkinlik (Günlük etkinlik kimliği). */
  etkinlikId: string;
  ekran: typeof AD_LISTESI_EKRANI;
  zaman: Date;
}

export interface EtkinlikAdListesiErisimKaydiDeposu {
  ekle(kayit: EtkinlikAdListesiErisimKaydi): Promise<void>;
}

export const AD_LISTESI_UYARILARI = {
  401: "Bu listeyi görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  503: "Erişim kaydı yazılamadığı için ad listeleri gösterilemiyor.",
} as const;

export type AdListesiErisimSonucu<T> =
  | { durum: 200; veri: T }
  /** 401 oturum yok · 403 rol yetmiyor · 503 erişim kaydı yazılamadı */
  | { durum: 401 | 403 | 503 };

/**
 * Etkinliğin ad listelerini açar. Rolü olmayan veri okumaz, kayıt da yazılmaz.
 * Erişim kaydı veri okunduktan sonra, gösterimden önce yazılır; yazılamazsa
 * veri ekrana gitmez.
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
  depo: EtkinlikAdListesiErisimKaydiDeposu;
  simdi?: () => Date;
}): Promise<AdListesiErisimSonucu<T>> {
  if (oturum === null) return { durum: 401 };
  if (!kisiselVeriyiGorebilir(oturum.rol)) return { durum: 403 };

  const veri = await veriOku();
  try {
    await depo.ekle({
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
