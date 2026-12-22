// after() ad alanından çağrılır: `import { after }` biçimi, bu dosyayı
// içe aktaran App Router route handler'larında (ör. katılımcı detayı /veri)
// Turbopack'in "Pages Router'da after yok" denetimine yanlışlıkla takılıyor.
// Projede Pages Router yok; after() route handler'larda desteklenir.
import * as nextSunucu from "next/server";
import { cache } from "react";

// Ekran okumalarının import_log yardımcıları · T-13.1 (AC-13.5, AC-13.6)
//
// divizyon-veri docs/izleme/kaynak-okuma-zamani.md: gunluk, marketplace ve
// degerlendirme ekran okumaları import_log'a yazılır: hatalı okuma her
// zaman, başarılı okuma 5 dakikada bir (lib/supabase/ekran-logu-deposu.ts). Başarısız okumanın nedeni errors'a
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
 * İşi yanıt gönderildikten sonraya bırakır (next/server · after). İstek
 * dışında (birim test, betik) after() kullanılamaz; iş o zaman hemen yapılır
 * ve beklenir, yani davranış eskisiyle aynı kalır. Dönen söz, iş ertelendiyse
 * hemen, ertelenmediyse iş bitince tamamlanır.
 */
export function yanittanSonra(is: () => Promise<void>): Promise<void> {
  try {
    nextSunucu.after(is);
    return Promise.resolve();
  } catch {
    return is();
  }
}

/**
 * Log satırını yazmayı dener (Performans 2, T-0.15). Yazım yanıt
 * gönderildikten sonra yapılır; sayfa import_log insert'ini beklemez.
 * Yazılamazsa sunucu log'una not düşer ve okumayı durdurmaz: log yazılamadı
 * diye okunan veri ekrandan düşmez (360 okumasıyla aynı davranış). Bütün
 * ekran okumalarının logYaz çağrıları buradan geçer.
 */
export function loguDene(
  kaynak: string,
  yaz: () => Promise<void>,
): Promise<void> {
  return yanittanSonra(async () => {
    try {
      await yaz();
    } catch (hata) {
      console.error("[import-log] satır yazılamadı", {
        kaynak,
        mesaj: hata instanceof Error ? hata.message : String(hata),
      });
    }
  });
}

/** Bir ekran okumasının sonucu, import_log.result ile aynı değerler. */
export type OkumaSonucu = "success" | "partial" | "failed";

export interface BuIstektekiOkuma {
  sonuc: OkumaSonucu;
  /** Okumanın bittiği an (log satırının bitis'i). */
  bitis: Date;
  /**
   * Doğrulamadan geçmediği için alınamayan kayıt sayısı (import_log.rejected,
   * E4-T07). Eşleşmeyen kayıtlar buna girmez; onlar okunur ve ayrıca yazılır.
   */
  reddedilen: number;
}

const SONUC_SIRASI: Record<OkumaSonucu, number> = {
  success: 0,
  partial: 1,
  failed: 2,
};

/**
 * Bu istekte yapılan okumaların kaynak başına özeti (React cache: istek
 * başına bir Map). Log satırı artık yanıttan sonra yazıldığı için ekran
 * "Son güncelleme"yi import_log'dan değil buradan alır (Selçuk, 13 Aralık):
 * okuma başarılıysa okuma anı. Aynı istekte aynı kaynaktan birden çok okuma
 * olursa en kötü sonuç, en geç bitiş ve alınamayan kayıtların toplamı
 * tutulur (ör. katılım ve talep okumaları ayrı görünümlerden). İstek dışında
 * (test) cache kayıt tutmaz; okuma yok sayılır.
 */
const istektekiOkumalar = cache(() => new Map<string, BuIstektekiOkuma>());

export function okumaSonucunuKaydet(
  kaynak: string,
  sonuc: OkumaSonucu,
  bitis: Date,
  reddedilen = 0,
): void {
  const kayitlar = istektekiOkumalar();
  const onceki = kayitlar.get(kaynak);
  kayitlar.set(kaynak, {
    sonuc:
      onceki && SONUC_SIRASI[onceki.sonuc] > SONUC_SIRASI[sonuc]
        ? onceki.sonuc
        : sonuc,
    bitis: onceki && onceki.bitis > bitis ? onceki.bitis : bitis,
    reddedilen: (onceki?.reddedilen ?? 0) + Math.max(0, reddedilen),
  });
}

/** Bu istekte kaynaktan yapılan okumanın özeti; okuma yoksa null. */
export function buIstektekiOkuma(kaynak: string): BuIstektekiOkuma | null {
  return istektekiOkumalar().get(kaynak) ?? null;
}
