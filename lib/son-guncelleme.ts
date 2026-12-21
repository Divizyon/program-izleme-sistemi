import { formatTarihSaat } from "@/lib/tarih";

// Son güncelleme bilgisi · T-24.1 (US-24, AC-24.1, AC-24.2)
//
// Katılım ekranlarının üst bilgisinde (/katilim, /katilim/toplu,
// /katilim/haftalik) Dijital Günlük'ten son veri güncellemesinin zamanını
// (GG.AA.YYYY SS:dd, Europe/Istanbul) ve sonucunu gösterir.
// Veritabanı okuması lib/son-guncelleme-oku.ts'te (server-only).

export const HENUZ_GUNCELLEME_YOK = "Henüz güncelleme kaydı yok";

export const GUNCELLEME_SONUC_ADLARI = {
  success: "Başarılı",
  partial: "Kısmi başarılı",
  failed: "Başarısız",
} as const;

export type GuncellemeSonucu = keyof typeof GUNCELLEME_SONUC_ADLARI;

/** izleme.import_log satırından kullanılan alanlar. */
export interface SonGuncellemeSatiri {
  finished_at: string | null;
  started_at: string;
  result: string | null;
  /** Alınamayan kayıt sayısı (import_log.rejected); kısmi okumada (E4-T07). */
  rejected?: number | null;
}

export type SonGuncellemeVerisi =
  | { durum: "yok"; metin: string }
  | {
      durum: "var";
      /** Türkiye saatine göre "GG.AA.YYYY SS:dd". */
      zamanMetni: string;
      sonuc: GuncellemeSonucu | null;
      sonucMetni: string | null;
      /**
       * Kısmi okumada alınamayan kayıt sayısı (E4-T07); bilinmiyorsa null ya
       * da yok. Eşleşmeyen kayıtlar girmez.
       */
      alinamayan?: number | null;
    };

function guncellemeSonucuMu(deger: string | null): deger is GuncellemeSonucu {
  return deger !== null && Object.hasOwn(GUNCELLEME_SONUC_ADLARI, deger);
}

/**
 * izleme.import_log son satırını ekranda gösterilecek biçime çevirir.
 * finished_at varsa onu, yoksa started_at'i Türkiye saatine çevirir.
 */
export function sonGuncellemeyiBicimle(
  satir: SonGuncellemeSatiri | null | undefined,
): SonGuncellemeVerisi {
  if (!satir) return { durum: "yok", metin: HENUZ_GUNCELLEME_YOK };

  const zaman = satir.finished_at ?? satir.started_at;
  let zamanMetni: string;
  try {
    zamanMetni = formatTarihSaat(zaman);
  } catch {
    return { durum: "yok", metin: HENUZ_GUNCELLEME_YOK };
  }

  const sonuc = guncellemeSonucuMu(satir.result) ? satir.result : null;
  return {
    durum: "var",
    zamanMetni,
    sonuc,
    sonucMetni: sonuc ? GUNCELLEME_SONUC_ADLARI[sonuc] : null,
    // Yalnızca kısmi okumada (E4-T07); öteki sonuçlarda alan hiç yok.
    ...(sonuc === "partial"
      ? {
          alinamayan:
            typeof satir.rejected === "number"
              ? Math.max(0, satir.rejected)
              : null,
        }
      : {}),
  };
}

/** Bu istekteki ekran okumasının özeti (lib/okuma-logu.ts · buIstektekiOkuma). */
export interface OkumaOzeti {
  sonuc: "success" | "partial" | "failed";
  bitis: Date;
  /** Alınamayan kayıt sayısı (E4-T07). */
  reddedilen?: number;
}

/**
 * Ekranın "Son güncelleme"si okumanın kendisinden (Performans 2, Selçuk
 * 13 Aralık): okuma başarılıysa (success ya da partial) okumanın anı ve
 * sonucu. Okuma başarısızsa ya da bu istekte okuma yoksa null; çağıran
 * import_log'daki son başarılı okumaya döner. import_log satırı artık yanıttan
 * sonra yazıldığı için ekran bir önceki açılışın saatini göstermez.
 */
export function okumaAnindanGuncelleme(
  okuma: OkumaOzeti | null,
): SonGuncellemeVerisi | null {
  if (okuma === null || okuma.sonuc === "failed") return null;
  const an = okuma.bitis.toISOString();
  return sonGuncellemeyiBicimle({
    finished_at: an,
    started_at: an,
    result: okuma.sonuc,
    rejected: okuma.reddedilen ?? null,
  });
}
