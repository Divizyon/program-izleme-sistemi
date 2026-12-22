import type { KayitDurumu } from "@/lib/devam";
import {
  ETKINLIK_KAYNAKLARI,
  ETKINLIK_METINLERI,
  type KayitBilgisi,
} from "@/lib/etkinlik-verisi";
import type { LumaKayitlari } from "@/lib/luma";

// Etkinlik detayındaki iki ad listesi · E10-T04 (US-10.2.1: AC-8, 9, 12 ad listesi kısmı).
//
// Saf mantık: veri okumaz, erişim kaydı yazmaz. Girdi etkinlik verisinden
// (lib/etkinlik-verisi.ts) ve Günlük katılımından gelir; okumayı
// ad-listeleri-veri.ts, rolü ve erişim kaydını ad-listeleri-erisim.ts yapar.
//
// - Kayıt olanlar (Luma) ve Katılanlar (Dijital Günlük) iki ayrı listedir.
// - Karşılaştırma (PO, 14 Aralık · E10-T06): gerçekleşmiş ve Luma dosyası
//   yüklenmiş etkinlikte "Kayıt yaptırıp gelmeyenler" (onaylı kayıt, Günlük'te
//   katılmadı) ve "Kayıt yaptırmadan gelenler" (Günlük'te katıldı, onaylı Luma
//   kaydı yok). Kişi eşleşmesi e-postayla (aktarımda, ortak.users). E-postası
//   eşleşmeyen Luma kişisi iki listeye de girmez, "Eşleşmedi" grubundadır.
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
  karsilastirmaBasligi: "Kayıt ve katılım karşılaştırması",
  kayitliGelmeyenler: "Kayıt yaptırıp gelmeyenler",
  kayitsizGelenler: "Kayıt yaptırmadan gelenler",
  eslesmeyenler: "Eşleşmedi (Luma e-postası katılımcı listesinde yok)",
  bosGrup: "Yok.",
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

/** Satırın kayıt bilgisi; Luma dosyası varsa tek etkinliğin adlarıyla. */
export type AyrintiliKayit =
  Exclude<KayitBilgisi, { durum: "var" }> | ({ durum: "var" } & LumaKayitlari);

export interface AdListesiGirdisi {
  /** Etkinlik türü; eksikse null. */
  tur: string | null;
  /** Planlanan bitiş geçti mi; karşılaştırma yalnız gerçekleşmiş etkinlikte. */
  gerceklesti: boolean;
  /** Luma tarafı: yalnız bu etkinliğin kayıtları. */
  kayit: AyrintiliKayit;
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

export interface Karsilastirma {
  kayitliGelmeyenler: string[];
  kayitsizGelenler: string[];
  /** Ortak listeyle eşleşmeyen kayıt olanlar; iki listeye de girmez. */
  eslesmeyenler: string[];
}

export interface AdListeleri {
  /** Sprint etkinliğinde null: kayıt olanlar listesi yoktur. */
  kayitOlanlar: KayitOlanlarListesi | null;
  katilanlar: KatilanlarListesi;
  /**
   * Yalnız gerçekleşmiş, sprint dışı, Luma dosyası yüklenmiş ve Günlük'ü
   * okunmuş etkinlikte; diğerlerinde null.
   */
  karsilastirma: Karsilastirma | null;
}

const LUMA_ADI = ETKINLIK_KAYNAKLARI.find((k) => k.kaynak === "luma")!.ad;
const GUNLUK_ADI = ETKINLIK_KAYNAKLARI.find((k) => k.kaynak === "gunluk")!.ad;

function kayitOlanlarListesi(kayit: AyrintiliKayit): KayitOlanlarListesi {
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

const adSirasi = (a: string, b: string) => a.localeCompare(b, TR);

function karsilastirma(
  kayit: AyrintiliKayit,
  katilanlar: KatilanlarListesi,
  adlar: ReadonlyMap<string, string>,
): Karsilastirma | null {
  if (kayit.durum !== "var" || katilanlar.durum !== "adlar") return null;
  const kayitli = new Set(kayit.kullaniciIdleri);
  const gelen = new Set(katilanlar.satirlar.map((s) => s.kullaniciId));
  return {
    kayitliGelmeyenler: [...kayitli]
      .filter((id) => !gelen.has(id))
      .map((id) => adlar.get(id)?.trim())
      .filter((ad): ad is string => Boolean(ad))
      .sort(adSirasi),
    kayitsizGelenler: katilanlar.satirlar
      .filter((s) => !kayitli.has(s.kullaniciId))
      .map((s) => s.ad),
    eslesmeyenler: [...kayit.eslesmeyenAdlar],
  };
}

/** Etkinliğin ad listelerini kurar. */
export function adListeleriniKur(girdi: AdListesiGirdisi): AdListeleri {
  const sprint = sprintEtkinligiMi(girdi.tur);
  const katilanlar = katilanlarListesi(girdi.katilimlar, girdi.adlar);
  return {
    kayitOlanlar: sprint ? null : kayitOlanlarListesi(girdi.kayit),
    katilanlar,
    karsilastirma:
      sprint || !girdi.gerceklesti
        ? null
        : karsilastirma(girdi.kayit, katilanlar, girdi.adlar),
  };
}
