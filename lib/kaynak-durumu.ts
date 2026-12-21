import {
  sonGuncellemeyiBicimle,
  type GuncellemeSonucu,
  type SonGuncellemeSatiri,
} from "@/lib/son-guncelleme";

// Kaynak durumu · T-12.3 (US-12, AC-12.1 – AC-12.5)
//
// Dört veri kaynağının (Dijital Günlük, 360° Değerlendirme, Marketplace,
// ClickUp) son güncellemesini izleme.import_log'dan gösterir. Kural:
// docs/kurallar/kaynak-durumu.md. Veritabanı okuması
// lib/kaynak-durumu-oku.ts'te (server-only).

/** Ekrandaki sırayla kaynaklar; `kaynak` import_log.source değeridir. */
export const KAYNAKLAR = [
  { kaynak: "gunluk", ad: "Dijital Günlük" },
  { kaynak: "degerlendirme", ad: "360° Değerlendirme" },
  { kaynak: "marketplace", ad: "Marketplace" },
  { kaynak: "clickup", ad: "ClickUp" },
] as const;

export type Kaynak = (typeof KAYNAKLAR)[number]["kaynak"];

/**
 * Kaynağın son çalışması sayılan import_log.mode değerleri; null ise bütün
 * satırlar sayılır. ClickUp webhook'u yalnızca işlenemeyen olayda satır yazar
 * (divizyon-veri#146); o satır sayılırsa tek bir hata ClickUp'ı "Başarısız"
 * gösterir. Bu yüzden ClickUp'ta yalnızca senkron çalışmaları sayılır.
 */
export const SAYILAN_MODLAR: Record<Kaynak, readonly string[] | null> = {
  gunluk: null,
  degerlendirme: null,
  marketplace: null,
  clickup: ["hourly", "full"],
};

export const HENUZ_GUNCELLENMEDI = "Henüz güncellenmedi";
export const DURUM_OKUNAMADI = "Durum okunamadı";

/** Bir kaynağın import_log okumasının sonucu. */
export type KaynakOkumasi =
  { durum: "tamam"; satir: SonGuncellemeSatiri | null } | { durum: "hata" };

export type KaynakDurumu = {
  kaynak: Kaynak;
  ad: string;
} & (
  | { durum: "yok"; metin: string }
  | { durum: "okunamadi"; metin: string }
  | {
      durum: "var";
      /** Türkiye saatine göre "GG.AA.YYYY SS:dd". */
      zamanMetni: string;
      sonuc: GuncellemeSonucu | null;
      sonucMetni: string | null;
    }
);

/**
 * Her kaynağı kendi okumasından bağımsız olarak biçimler. Bir kaynağın
 * okunamaması ya da başarısız olması diğerlerini etkilemez (AC-12.5).
 */
export function kaynakDurumlari(
  okumalar: Readonly<Record<Kaynak, KaynakOkumasi>>,
): KaynakDurumu[] {
  return KAYNAKLAR.map(({ kaynak, ad }): KaynakDurumu => {
    const okuma = okumalar[kaynak];
    if (okuma.durum === "hata") {
      return { kaynak, ad, durum: "okunamadi", metin: DURUM_OKUNAMADI };
    }
    const bicim = sonGuncellemeyiBicimle(okuma.satir);
    if (bicim.durum === "yok") {
      return { kaynak, ad, durum: "yok", metin: HENUZ_GUNCELLENMEDI };
    }
    return { kaynak, ad, ...bicim };
  });
}
