import type { KayitDurumu } from "@/lib/devam";
import {
  ETKINLIK_KAYNAKLARI,
  ETKINLIK_METINLERI,
  type KayitBilgisi,
} from "@/lib/etkinlik-verisi";

// Etkinlik detayındaki iki ad listesi · T10 · E10-T04 (US-10.2.1: AC-8, 9, 12 ad listesi kısmı).
//
// Saf mantık: veri okumaz, erişim kaydı yazmaz. Girdi etkinlik verisinden
// (lib/etkinlik-verisi.ts) ve Günlük katılımından gelir; kimin hangi listeyi
// göreceğine ve erişim kaydına features/etkinlik-ad-listeleri/erisim.ts bakar.
//
// - Kayıt olanlar (Luma) ve Katılanlar (Dijital Günlük) iki ayrı listedir.
//   Birleşik durum ("Kayıt oldu", "Kayıtsız katıldı") yazılmaz; iki kaynak
//   kişi düzeyinde eşleştirilmez.
// - Katılan = Katıldı + Online. Online katılanın adının yanında "Online" yazar.
// - Sprint etkinliğinde (Teknik Atölye) yalnızca katılanlar listesi vardır.

/** Sprint etkinliğinin türü (PO, Epic-10 rehberi): Luma'da kaydı yoktur. */
export const SPRINT_ETKINLIGI_TURU = "Teknik Atölye";

export const AD_LISTESI_METINLERI = {
  kayitOlanlarBasligi: "Kayıt olanlar (Luma)",
  katilanlarBasligi: "Katılanlar (Dijital Günlük)",
  online: "Online",
  kayitOlanYok: "Bu etkinliğe kayıt olan yok.",
  katilanYok: "Bu etkinlikte katılan yok.",
} as const;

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
  /** Günlük'ün bu etkinlik için kişi kayıtları. */
  katilimlar: readonly KatilimKaydi[];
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

export interface AdListeleri {
  /** Sprint etkinliğinde null: kayıt olanlar listesi yoktur. */
  kayitOlanlar: KayitOlanlarListesi | null;
  katilanlar: KatilanSatiri[];
}

const LUMA_ADI = ETKINLIK_KAYNAKLARI.find((k) => k.kaynak === "luma")!.ad;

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
  katilimlar: readonly KatilimKaydi[],
  adlar: ReadonlyMap<string, string>,
): KatilanSatiri[] {
  const kisiler = new Map<string, KatilanSatiri>();
  for (const k of katilimlar) {
    if (k.durum !== "attended" && k.durum !== "online") continue;
    const ad = adlar.get(k.kullaniciId)?.trim();
    if (!ad) continue;
    const var_ = kisiler.get(k.kullaniciId);
    const online = k.durum === "online";
    if (!var_)
      kisiler.set(k.kullaniciId, { kullaniciId: k.kullaniciId, ad, online });
    else if (!online) var_.online = false;
  }
  return [...kisiler.values()].sort(
    (a, b) =>
      a.ad.localeCompare(b.ad, TR) ||
      a.kullaniciId.localeCompare(b.kullaniciId),
  );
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
