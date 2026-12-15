import type { Kaynak, KaynakOkumasi } from "@/lib/kaynak-durumu";
import type { ProgramKapsami } from "@/lib/program-secimi";
import { HENUZ_GUNCELLEME_YOK } from "@/lib/son-guncelleme";
import { formatGun, formatTarihSaat } from "@/lib/tarih";

// Direktörlük özeti: sayfa düzeni (E8-T01, IZL-US8.1.1)
//
// Saf mantık. Sayfanın üstünde dönem adı, kapsanan tarih aralığı ve "En eski
// veri" (kartların kaynaklarının en eski son güncellemesi; PO, Ayşegül,
// 14 Aralık); altında beş kart alanı. Kartların içeriği, verisi, hata
// durumları ve kart başına güncellik sonraki işlerdir (E8-T02…T06); burada
// yalnızca kart alanları ve sırası tanımlıdır. Kural: docs/kurallar/direktorluk-ozeti.md.
//
// Özette kişi adı, e-posta, bireysel puan ya da kişi bazlı kayıt yer almaz
// (AC-5): ekrana giden model yalnızca dönem bilgisi ve kart başlıklarıdır.

/**
 * Kart alanları, ekrandaki sırayla (soldan sağa, yukarıdan aşağıya). Katılım
 * ve Üretim ayrı iki karttır (E8-T02). Sonraki işler bir kartın içeriğini
 * `KART_ICERIKLERI`'ne (DirektorlukOzetiEkrani.tsx) ekler; alan buradan gelir.
 *
 * `kaynak`, kartın verisinin geldiği kaynaktır (import_log.source):
 *  - Katılım: Dijital Günlük (devam, IZL-E2)
 *  - Üretim: ClickUp (aktif sprintin planlanana göre üretimi, IZL-E3)
 *  - Gelişim: 360° Değerlendirme
 *  - Destek: Dijital Günlük (destek talepleri, T-18.7)
 *  - Ürün hedefi: Marketplace (gerçekleşen ürün, E6-T10)
 */
export const OZET_KARTLARI = [
  { kod: "katilim", baslik: "Katılım", kaynak: "gunluk" },
  { kod: "uretim", baslik: "Üretim", kaynak: "clickup" },
  { kod: "gelisim", baslik: "Gelişim", kaynak: "degerlendirme" },
  { kod: "destek", baslik: "Destek", kaynak: "gunluk" },
  { kod: "urun_hedefi", baslik: "Ürün hedefi", kaynak: "marketplace" },
] as const satisfies readonly { kod: string; baslik: string; kaynak: Kaynak }[];

/** Kartların kaynakları, tekrarsız. */
export const OZET_KAYNAKLARI: readonly Kaynak[] = [
  ...new Set(OZET_KARTLARI.map((k) => k.kaynak)),
];

export type OzetKartKodu = (typeof OZET_KARTLARI)[number]["kod"];

/** Kartın içeriği henüz bağlı değilken alanda görünen metin. */
export const KART_ICERIGI_YOK = "İçerik sonraki adımda bağlanacak.";

/** Aktif program yokken üst bilgide görünen metin. */
export const PROGRAM_YOK = "Aktif program yok";
/** Program bilgisi okunamadığında üst bilgide görünen metin. */
export const PROGRAM_OKUNAMADI = "Program bilgisi okunamadı";
/** Dönemin adı boşsa. */
export const DONEM_ADI_YOK = "Adsız program dönemi";
/** Tarih aralığı gösterilemediğinde. */
export const ARALIK_YOK = "—";
/** Üst bilgideki en eski verinin etiketi (PO, 14 Aralık). */
export const EN_ESKI_VERI_ETIKETI = "En eski veri";
/** Kartların kaynaklarının hiçbirine ulaşılamadığında. */
export const VERI_ALINAMADI = "Veri alınamadı";

/**
 * Bir kaynağın özet için durumu: ulaşılamadı ya da ulaşıldı (son başarılı
 * güncelleme zamanıyla; kaydı yoksa null).
 */
export type OzetKaynakZamani =
  { durum: "ulasilamadi" } | { durum: "ulasildi"; zaman: Date | null };

/**
 * import_log'daki son satırdan kaynağın durumu. Kaynak ulaşılamadı sayılır:
 * durumu okunamazsa ya da son çalışması başarısız (failed) ise. Son çalışması
 * başarılı ya da kısmi başarılıysa (partial da güncellemedir, ortak yenileme
 * kuralı) zamanı bitiş, yoksa başlangıç anıdır. Kaydı olmayan kaynak ulaşılmış
 * ama zamanı yok sayılır.
 */
export function kaynakZamani(okuma: KaynakOkumasi): OzetKaynakZamani {
  if (okuma.durum === "hata") return { durum: "ulasilamadi" };
  const satir = okuma.satir;
  if (satir === null) return { durum: "ulasildi", zaman: null };
  if (satir.result === "failed") return { durum: "ulasilamadi" };
  if (satir.result !== "success" && satir.result !== "partial") {
    return { durum: "ulasildi", zaman: null };
  }
  const zaman = new Date(satir.finished_at ?? satir.started_at);
  return {
    durum: "ulasildi",
    zaman: Number.isNaN(zaman.getTime()) ? null : zaman,
  };
}

/**
 * Üst bilgideki "En eski veri" (PO, Ayşegül, 14 Aralık): kartların
 * kaynaklarının son güncellemelerinin en eskisi. Ulaşılamayan kaynak hesaba
 * girmez; hiçbirine ulaşılamazsa "Veri alınamadı". Ulaşılan kaynakların hiçbir
 * güncelleme kaydı yoksa "Henüz güncelleme kaydı yok".
 */
export function enEskiVeri(zamanlar: readonly OzetKaynakZamani[]): string {
  let ulasilan = 0;
  let enEski: Date | null = null;
  for (const z of zamanlar) {
    if (z.durum === "ulasilamadi") continue;
    ulasilan++;
    if (z.zaman !== null && (enEski === null || z.zaman < enEski)) {
      enEski = z.zaman;
    }
  }
  if (ulasilan === 0) return VERI_ALINAMADI;
  if (enEski === null) return HENUZ_GUNCELLEME_YOK;
  return formatTarihSaat(enEski);
}

/** Üst bilginin okunacak girdisi: program kapsamı, yoksa null; okuma hatası. */
export type UstBilgiGirdisi =
  | {
      durum: "tamam";
      kapsam: Pick<ProgramKapsami, "guncel" | "baslangic" | "bitis"> | null;
    }
  | { durum: "hata" };

export interface OzetUstBilgisi {
  /** Dönem adı; program yoksa ya da okunamadıysa bunu söyleyen metin. */
  donemAdi: string;
  /** "01.12.2026 – 31.12.2026"; dönem yoksa "—". */
  tarihAraligi: string;
  /**
   * En eski veri: "14.12.2026 09:30" (Europe/Istanbul); hiçbir kaynağa
   * ulaşılamazsa "Veri alınamadı", kayıt yoksa "Henüz güncelleme kaydı yok".
   */
  enEskiVeri: string;
}

/**
 * Üst bilgi. Dönem adı aktif programdan (programKapsami().guncel.ad), tarih
 * aralığı programın bitişik iterasyon zincirinden (E6-T10'daki program dönemi
 * ile aynı). En eski veri, kartların kaynaklarının (OZET_KAYNAKLARI) son
 * güncellemelerinin en eskisidir; kart başına güncellik E8-T06'nın işidir.
 */
export function ozetUstBilgisi(
  girdi: UstBilgiGirdisi,
  kaynaklar: Readonly<Record<Kaynak, KaynakOkumasi>>,
): OzetUstBilgisi {
  const enEski = enEskiVeri(
    OZET_KAYNAKLARI.map((k) => kaynakZamani(kaynaklar[k])),
  );
  if (girdi.durum === "hata") {
    return {
      donemAdi: PROGRAM_OKUNAMADI,
      tarihAraligi: ARALIK_YOK,
      enEskiVeri: enEski,
    };
  }
  if (girdi.kapsam === null) {
    return {
      donemAdi: PROGRAM_YOK,
      tarihAraligi: ARALIK_YOK,
      enEskiVeri: enEski,
    };
  }
  const { guncel, baslangic, bitis } = girdi.kapsam;
  return {
    donemAdi: guncel.ad.trim() === "" ? DONEM_ADI_YOK : guncel.ad.trim(),
    tarihAraligi: `${formatGun(baslangic)} – ${formatGun(bitis)}`,
    enEskiVeri: enEski,
  };
}

/** Ekrana giden model: üst bilgi ve kart alanları. Başka veri taşımaz. */
export interface OzetModeli {
  ustBilgi: OzetUstBilgisi;
  kartlar: readonly { kod: OzetKartKodu; baslik: string }[];
}

export function ozetModeli(
  girdi: UstBilgiGirdisi,
  kaynaklar: Readonly<Record<Kaynak, KaynakOkumasi>>,
): OzetModeli {
  return {
    ustBilgi: ozetUstBilgisi(girdi, kaynaklar),
    kartlar: OZET_KARTLARI.map(({ kod, baslik }) => ({ kod, baslik })),
  };
}
