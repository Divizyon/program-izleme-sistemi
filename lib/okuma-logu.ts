// Ekran okumalarının import_log yardımcıları · T-13.1 (AC-13.5, AC-13.6)
//
// divizyon-veri docs/izleme/kaynak-okuma-zamani.md: gunluk, marketplace ve
// degerlendirme her ekran okumasında (açılış ve "Yenile"), başarılı ya da
// değil, import_log'a bir satır yazar. Başarısız okumanın nedeni errors'a
// { kod: "OKUMA", asama, neden } olarak düşer; ClickUp senkronunun GENEL ve
// KAPANIS satırlarıyla aynı biçim. Anahtar, satır ya da kişisel veri yazılmaz.

/** Başarısız okumanın errors'taki kodu. */
export const OKUMA_HATA_KODU = "OKUMA";

/** Başarısız okumanın import_log.errors satırı. */
export interface OkumaHatasiKaydi {
  kod: typeof OKUMA_HATA_KODU;
  /** Okumanın hangi adımda düştüğü (ör. "okuma", "aktiflik-okuma"). */
  asama: string;
  /** Veritabanı hata kodu varsa başında, ardından hata mesajı. */
  neden: string;
}

/** Yakalanan hatadan import_log.errors satırı üretir. */
export function okumaHatasiKaydi(
  asama: string,
  hata: unknown,
): OkumaHatasiKaydi {
  const kod =
    typeof hata === "object" && hata !== null && "code" in hata
      ? String(hata.code)
      : null;
  const mesaj = hata instanceof Error ? hata.message : String(hata);
  return {
    kod: OKUMA_HATA_KODU,
    asama,
    neden: kod ? `${kod}: ${mesaj}` : mesaj,
  };
}

/**
 * Log satırını yazmayı dener. Yazılamazsa sunucu log'una not düşer ve okumayı
 * durdurmaz: log yazılamadı diye okunan veri ekrandan düşmez (360 okumasıyla
 * aynı davranış).
 */
export async function loguDene(
  kaynak: string,
  yaz: () => Promise<void>,
): Promise<void> {
  try {
    await yaz();
  } catch (hata) {
    console.error("[import-log] satır yazılamadı", {
      kaynak,
      mesaj: hata instanceof Error ? hata.message : String(hata),
    });
  }
}
