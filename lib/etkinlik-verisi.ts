import type { Gun } from "@/lib/devam";
import { BOS_KATILIM, type EtkinlikKatilimi } from "@/lib/etkinlik-katilimi";
import type { GunlukEtkinligi } from "@/lib/gunluk-katilim";
import type { LumaKayitlari, LumaOkumaSonucu } from "@/lib/luma";
import type { OkumaOzeti, SonGuncellemeSatiri } from "@/lib/son-guncelleme";
import { formatGun, formatSaat, formatTarihSaat } from "@/lib/tarih";

// Etkinlik verisi · T10.1 (US-10.1.4: AC-1–4, US-10.2.1: AC-11 veri, AC-13)
//
// Etkinlik ekranlarının (T10.2–T10.5) okuyacağı tek model: etkinlik listesi
// Dijital Günlük'ten, kayıt sayısı Luma'dan; her kaynağın son güncellemesi
// ayrı. Günlük kopyalanmaz (K4); Luma CSV'leri izleme'de saklanır (E10-T06). Son
// başarılı veriyi ekranda tutmak ekranın işidir (lib/yenileme.ts ·
// korunanIcerik); bu model güncellenemeyen kaynağı ve o kaynağın son başarılı
// güncelleme zamanını verir. Okuma: lib/etkinlik-verisi-oku.ts (server-only).

export const ETKINLIK_METINLERI = {
  henuzAlinmadi: "Etkinlik verisi henüz alınmadı",
  guncellenemedi: "Etkinlik verisi güncellenemedi",
  belirtilmemis: "Belirtilmemiş",
  kayitYok: "Kayıt yok",
  sonBasarili: "Son başarılı güncelleme",
  sonBasariliYok: "yok",
  henuzGuncellenmedi: "Henüz güncellenmedi",
} as const;

/** Ekrandaki sırayla etkinlik verisinin kaynakları; `kaynak` import_log.source. */
export const ETKINLIK_KAYNAKLARI = [
  { kaynak: "luma", ad: "Luma kayıtları" },
  { kaynak: "gunluk", ad: "Dijital Günlük" },
] as const;

export type EtkinlikKaynagi = (typeof ETKINLIK_KAYNAKLARI)[number]["kaynak"];

/** Bir kaynağın import_log'daki son satırı ve son başarılı satırı. */
export type KaynakGecmisi =
  | {
      durum: "tamam";
      son: SonGuncellemeSatiri | null;
      /** Sonucu success ya da partial olan son satır (lib/yenileme.ts gibi). */
      sonBasarili: SonGuncellemeSatiri | null;
    }
  | { durum: "okunamadi" };

/**
 * Bu istekteki okuma varsa kaynağın son güncellemesi okumanın anıdır
 * (Performans 2 ve 4): import_log satırı yanıttan sonra yazıldığı için
 * geçmişte bu açılışın satırı henüz yoktur. Başarılı okuma son başarılı
 * güncellemeyi de günceller. Geçmiş okunamadıysa ya da okuma yoksa geçmiş
 * olduğu gibi kalır.
 */
export function gecmiseOkumayiEkle(
  gecmis: KaynakGecmisi,
  okuma: OkumaOzeti | null,
): KaynakGecmisi {
  if (okuma === null || gecmis.durum !== "tamam") return gecmis;
  const an = okuma.bitis.toISOString();
  const satir: SonGuncellemeSatiri = {
    started_at: an,
    finished_at: an,
    result: okuma.sonuc,
  };
  return {
    durum: "tamam",
    son: satir,
    sonBasarili: okuma.sonuc === "failed" ? gecmis.sonBasarili : satir,
  };
}

/** Günlük okumasının bu modelde kullanılan sonucu. */
export type GunlukOkumasi =
  | {
      durum: "tamam";
      etkinlikler: GunlukEtkinligi[];
      /** Etkinlik başına katılan ve eşleşmeyen sayısı (T10.3); yoksa 0. */
      katilim?: ReadonlyMap<string, EtkinlikKatilimi>;
    }
  /** Görünüm henüz yok: veri hiç alınmadı sayılır. */
  | { durum: "gorunum_yok" }
  | { durum: "hata" };

export type KayitBilgisi =
  | ({ durum: "var" } & LumaKayitlari)
  /** Luma'da karşılığı yok. */
  | { durum: "kayit_yok"; metin: string }
  /** Luma okunamadı ya da hiç alınmadı; kaynak uyarısı açıklar. */
  | { durum: "bilinmiyor" };

export interface EtkinlikSatiri {
  id: string;
  gun: Gun;
  ad: string;
  tur: string;
  /** "GG.AA.YYYY" */
  tarihMetni: string;
  /** "SS:dd", Türkiye saati. */
  baslangicSaati: string;
  bitisSaati: string;
  /** Planlanan başlangıç anı (ISO); etkinlik durumu ve takvim için (T10.2). */
  baslangicAni: string;
  /** Planlanan bitiş anı (ISO); eksikse null. */
  bitisAni: string | null;
  kayit: KayitBilgisi;
  /** Günlük'ten katılan ve eşleşmeyen sayısı (T10.3). */
  katilim: EtkinlikKatilimi;
}

export interface KaynakGuncelligi {
  kaynak: EtkinlikKaynagi;
  ad: string;
  /** Son güncellemenin zamanı ("GG.AA.YYYY SS:dd") ya da "Henüz güncellenmedi". */
  sonGuncellemeMetni: string;
  /** Bu yenilemede kaynak okunabildi mi. */
  basarili: boolean;
}

export interface EtkinlikVerisi {
  /** Günlük verisi hiç alınmadıysa "henuz_alinmadi": boş liste ya da 0 gösterilmez. */
  durum: "liste" | "henuz_alinmadi" | "guncellenemedi";
  /** Bu yenilemenin satırları; Günlük okunamadıysa null (ekran son başarılı veriyi tutar). */
  satirlar: EtkinlikSatiri[] | null;
  kaynaklar: KaynakGuncelligi[];
  /** Güncellenemeyen her kaynak için bir uyarı. */
  uyarilar: string[];
}

const B = ETKINLIK_METINLERI.belirtilmemis;

function saatMetni(an: string | null): string {
  if (!an) return B;
  try {
    return formatSaat(an);
  } catch {
    return B;
  }
}

function zamanMetni(satir: SonGuncellemeSatiri | null): string | null {
  if (!satir) return null;
  try {
    return formatTarihSaat(satir.finished_at ?? satir.started_at);
  } catch {
    return null;
  }
}

function kayitBilgisi(luma: LumaOkumaSonucu, etkinlikId: string): KayitBilgisi {
  if (luma.durum !== "tamam") return { durum: "bilinmiyor" };
  const kayit = luma.kayitlar.get(etkinlikId);
  if (!kayit) return { durum: "kayit_yok", metin: ETKINLIK_METINLERI.kayitYok };
  return { durum: "var", ...kayit };
}

/** Günlük etkinliğini ekran satırına çevirir; eksik alan "Belirtilmemiş". */
export function etkinlikSatiri(
  e: GunlukEtkinligi,
  luma: LumaOkumaSonucu,
  katilim: EtkinlikKatilimi = BOS_KATILIM,
): EtkinlikSatiri {
  return {
    id: e.id,
    gun: e.gun,
    ad: e.baslik?.trim() || B,
    tur: e.tur?.trim() || B,
    tarihMetni: formatGun(e.gun),
    baslangicSaati: saatMetni(e.baslangic),
    bitisSaati: saatMetni(e.bitis),
    baslangicAni: e.baslangic,
    bitisAni: e.bitis,
    kayit: kayitBilgisi(luma, e.id),
    katilim,
  };
}

/**
 * Bu yenilemede kaynak okunabildi mi. Luma kaynağı yoksa okunamamış
 * sayılır; Günlük görünümü yoksa veri hiç alınmamıştır.
 */
function okundu(
  kaynak: EtkinlikKaynagi,
  gunluk: GunlukOkumasi,
  luma: LumaOkumaSonucu,
): boolean {
  return kaynak === "gunluk"
    ? gunluk.durum === "tamam"
    : luma.durum === "tamam";
}

/**
 * Kaynak hiç alınmadı mı: bu yenilemede okunamadı ve geçmişte başarılı
 * güncellemesi yok (geçmiş okunamadıysa alınmış olabilir, uyarı verilir).
 */
function hicAlinmadi(okunabildi: boolean, gecmis: KaynakGecmisi): boolean {
  return !okunabildi && gecmis.durum === "tamam" && gecmis.sonBasarili === null;
}

/**
 * İki kaynağın okumasını ve import_log geçmişini ekran modeline çevirir.
 *
 * - Liste yalnızca Günlük etkinlikleridir, gün ve başlangıç sırasıyla.
 * - Luma'da karşılığı olmayan etkinlikte "Kayıt yok".
 * - Güncellenemeyen kaynak için "Etkinlik verisi güncellenemedi" uyarısı,
 *   kaynağın adı ve son başarılı güncellemesinin zamanıyla. Günlük için bu
 *   uyarı yazılmaz: ekranın ortak uyarı alanı (OrtakYenileme, E4-T07) aynı
 *   şeyi "Dijital Günlük'e şu an ulaşılamıyor." ile söyler.
 * - Günlük verisi hiç alınmadıysa "Etkinlik verisi henüz alınmadı".
 */
export function etkinlikVerisi(girdi: {
  gunluk: GunlukOkumasi;
  luma: LumaOkumaSonucu;
  gecmis: Readonly<Record<EtkinlikKaynagi, KaynakGecmisi>>;
}): EtkinlikVerisi {
  const { gunluk, luma, gecmis } = girdi;

  const kaynaklar: KaynakGuncelligi[] = [];
  const uyarilar: string[] = [];
  for (const { kaynak, ad } of ETKINLIK_KAYNAKLARI) {
    const okunabildi = okundu(kaynak, gunluk, luma);
    const g = gecmis[kaynak];
    // Luma'nın güncelliği son başarılı CSV aktarımıdır; reddedilen dosya
    // (failed) veriyi değiştirmez (E10-T06).
    const son =
      g.durum === "tamam"
        ? zamanMetni(kaynak === "luma" ? g.sonBasarili : g.son)
        : null;
    kaynaklar.push({
      kaynak,
      ad,
      sonGuncellemeMetni: son ?? ETKINLIK_METINLERI.henuzGuncellenmedi,
      basarili: okunabildi,
    });
    if (okunabildi) continue;
    if (hicAlinmadi(okunabildi, g)) {
      uyarilar.push(`${ETKINLIK_METINLERI.henuzAlinmadi}: ${ad}.`);
      continue;
    }
    // Günlük hatası ortak uyarı alanında (E4-T07); burada tekrar yazılmaz.
    if (kaynak === "gunluk") continue;
    const sonBasarili = g.durum === "tamam" ? zamanMetni(g.sonBasarili) : null;
    uyarilar.push(
      `${ETKINLIK_METINLERI.guncellenemedi}: ${ad}. ` +
        `${ETKINLIK_METINLERI.sonBasarili}: ${sonBasarili ?? ETKINLIK_METINLERI.sonBasariliYok}.`,
    );
  }

  if (gunluk.durum !== "tamam") {
    const durum =
      gunluk.durum === "gorunum_yok" || hicAlinmadi(false, gecmis.gunluk)
        ? "henuz_alinmadi"
        : "guncellenemedi";
    return { durum, satirlar: null, kaynaklar, uyarilar };
  }

  const satirlar = [...gunluk.etkinlikler]
    .sort(
      (a, b) =>
        a.gun.localeCompare(b.gun) ||
        a.baslangic.localeCompare(b.baslangic) ||
        Number(a.id) - Number(b.id),
    )
    .map((e) => etkinlikSatiri(e, luma, gunluk.katilim?.get(e.id)));
  return { durum: "liste", satirlar, kaynaklar, uyarilar };
}
