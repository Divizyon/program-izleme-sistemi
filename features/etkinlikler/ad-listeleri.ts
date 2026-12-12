import type { KayitDurumu } from "@/lib/devam";
import {
  ETKINLIK_KAYNAKLARI,
  ETKINLIK_METINLERI,
  type KayitBilgisi,
} from "@/lib/etkinlik-verisi";

// Etkinlik detayındaki iki ad listesi · E10-T04 (US-10.2.1: AC-8, 9, 12 ad listesi kısmı).
//
// Saf mantık: veri okumaz, erişim kaydı yazmaz. Girdi etkinlik verisinden
// (lib/etkinlik-verisi.ts) ve Günlük katılımından gelir; okumayı
// ad-listeleri-veri.ts, rolü ve erişim kaydını ad-listeleri-erisim.ts yapar.
//
// - Kayıt olanlar (Luma) ve Katılanlar (Dijital Günlük) iki ayrı listedir.
//   Birleşik durum ("Kayıt oldu", "Kayıtsız katıldı") yazılmaz; iki kaynak
//   kişi düzeyinde eşleştirilmez.
// - Katılan = Katıldı + Online. Online katılanın adının yanında "Online" yazar.
// - Sprint etkinliğinde (Teknik Atölye) yalnızca katılanlar listesi vardır.

/** Sprint etkinliğinin türü (PO, Epic-10 rehberi): Luma'da kaydı yoktur. */
export const SPRINT_ETKINLIGI_TURU = "Teknik Atölye";

export const AD_LISTESI_METINLERI = {
  baslik: "Ad listeleri",
  kayitOlanlarBasligi: "Kayıt olanlar (Luma)",
  katilanlarBasligi: "Katılanlar (Dijital Günlük)",
  online: "Online",
  kayitOlanYok: "Bu etkinliğe kayıt olan yok.",
  katilanYok: "Bu etkinlikte katılan yok.",
  yukleniyor: "Ad listeleri yükleniyor…",
  hata: "Ad listeleri açılamadı.",
} as const;

/** Erişim kaydı yazılamadığında ve diğer hatalarda ekranın yazdığı neden. */
export const AD_LISTESI_UYARILARI: Readonly<Record<number, string>> = {
  401: "Bu listeyi görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  404: "Etkinlik bulunamadı.",
  503: "Erişim kaydı yazılamadığı için ad listeleri gösterilemiyor.",
};

const TR = "tr-TR";

/** Türü Teknik Atölye olan etkinlik sprint etkinliğidir (büyük/küçük harf gözetilmez). */
export function sprintEtkinligiMi(tur: string | null | undefined): boolean {
  if (!tur) return false;
  return (
    tur.trim().toLocaleLowerCase(TR) ===
    SPRINT_ETKINLIGI_TURU.toLocaleLowerCase(TR)
  );
}

/** Günlük'ün bir etkinlikteki bir kişi kaydı (lib/devam.ts durum kodlarıyla). */
export interface KatilimKaydi {
  kullaniciId: string;
  durum: KayitDurumu;
}

export interface AdListesiGirdisi {
  /** Etkinlik türü; eksikse null. */
  tur: string | null;
  /** Luma tarafı: lib/etkinlik-verisi.ts'in etkinlik satırındaki kayıt bilgisi. */
  kayit: KayitBilgisi;
  /** Günlük'ün bu etkinlik için kişi kayıtları; Günlük okunamadıysa null. */
  katilimlar: readonly KatilimKaydi[] | null;
  /**
   * Kullanıcı kimliği → "Ad Soyad" (ortak katılımcı listesi). Listede
   * olmayan kişi eşleşmeyen kayıttır (T10.3 uyarısı); bu listeye girmez.
   */
  adlar: ReadonlyMap<string, string>;
}

export type KayitOlanlarListesi =
  /** Luma'daki onaylı kayıtların adları, kaynaktaki sırayla. */
  | { durum: "adlar"; adlar: string[] }
  /** Luma'da karşılığı yok. */
  | { durum: "kayit_yok"; metin: string }
  /** Luma okunamadı ya da hiç alınmadı. */
  | { durum: "henuz_alinmadi"; metin: string };

export interface KatilanSatiri {
  kullaniciId: string;
  ad: string;
  online: boolean;
}

export type KatilanlarListesi =
  | { durum: "adlar"; satirlar: KatilanSatiri[] }
  /** Günlük okunamadı: boş liste gösterilmez. */
  | { durum: "henuz_alinmadi"; metin: string };

export interface AdListeleri {
  /** Sprint etkinliğinde null: kayıt olanlar listesi yoktur. */
  kayitOlanlar: KayitOlanlarListesi | null;
  katilanlar: KatilanlarListesi;
}

const LUMA_ADI = ETKINLIK_KAYNAKLARI.find((k) => k.kaynak === "luma")!.ad;
const GUNLUK_ADI = ETKINLIK_KAYNAKLARI.find((k) => k.kaynak === "gunluk")!.ad;

function kayitOlanlarListesi(kayit: KayitBilgisi): KayitOlanlarListesi {
  switch (kayit.durum) {
    case "var":
      return { durum: "adlar", adlar: [...kayit.adlar] };
    case "kayit_yok":
      return { durum: "kayit_yok", metin: kayit.metin };
    case "bilinmiyor":
      return {
        durum: "henuz_alinmadi",
        metin: `${ETKINLIK_METINLERI.henuzAlinmadi}: ${LUMA_ADI}`,
      };
  }
}

/**
 * Katılanlar: durumu Katıldı ya da Online olan, ortak listede adı bulunan
 * kişiler; bir kişi bir kez sayılır (Katıldı Online'ı geçer: iki kayıt
 * varsa kişi "Online" yazılmaz). Ada göre sıralı (tr-TR).
 */
function katilanlarListesi(
  katilimlar: readonly KatilimKaydi[] | null,
  adlar: ReadonlyMap<string, string>,
): KatilanlarListesi {
  if (katilimlar === null) {
    return {
      durum: "henuz_alinmadi",
      metin: `${ETKINLIK_METINLERI.henuzAlinmadi}: ${GUNLUK_ADI}`,
    };
  }
  const kisiler = new Map<string, KatilanSatiri>();
  for (const k of katilimlar) {
    if (k.durum !== "attended" && k.durum !== "online") continue;
    const ad = adlar.get(k.kullaniciId)?.trim();
    if (!ad) continue;
    const online = k.durum === "online";
    const var_ = kisiler.get(k.kullaniciId);
    if (!var_) {
      kisiler.set(k.kullaniciId, { kullaniciId: k.kullaniciId, ad, online });
    } else if (!online) {
      var_.online = false;
    }
  }
  const satirlar = [...kisiler.values()].sort(
    (a, b) =>
      a.ad.localeCompare(b.ad, TR) ||
      a.kullaniciId.localeCompare(b.kullaniciId),
  );
  return { durum: "adlar", satirlar };
}

/** Etkinliğin iki ad listesini kurar. */
export function adListeleriniKur(girdi: AdListesiGirdisi): AdListeleri {
  return {
    kayitOlanlar: sprintEtkinligiMi(girdi.tur)
      ? null
      : kayitOlanlarListesi(girdi.kayit),
    katilanlar: katilanlarListesi(girdi.katilimlar, girdi.adlar),
  };
}
