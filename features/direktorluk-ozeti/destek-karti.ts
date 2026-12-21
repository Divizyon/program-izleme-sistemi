import type { TalepVerisiSonucu } from "@/lib/gunluk-talep-okuma";
import { talepYanitOzeti } from "@/lib/talep-yanit-ortalamasi";
import { yanitSuresiMetni } from "@/lib/yanit-suresi";

import type { KartOkumasi } from "./kart-durumu";

// Destek talebi kartı (E8-T04, IZL-US8.1.4): ortalama ilk yanıt süresi.
//
// Değer T-18.7'nin ortak hesabından gelir (lib/talep-yanit-ortalamasi.ts);
// burada yeniden hesaplanmaz. Ayrıntılı hata ve güncellik E8-T06'nın işidir.
// Karta yalnızca bir süre metni gider: talep başlığı, açıklaması, mesajı,
// talep sahibi ve tür kodu modele hiç girmez.

/** Kartın değerinin etiketi. */
export const DESTEK_ETIKETI = "ortalama ilk yanıt süresi";

export const DESTEK_METINLERI = {
  talepYok: "Henüz talep yok",
  yanitYok: "Yanıtlanan talep yok",
  hata: "Destek talepleri okunamadı.",
  yetkisiz: "Bu kartı görme yetkiniz yok.",
  veriYok: "Talep verisi henüz bağlı değil.",
} as const;

/** Okuma sonucu: veri.ts okuma özel durumunda "hata" verir. */
export type DestekOkumasi = TalepVerisiSonucu | { durum: "hata" };

export type DestekKartiModeli =
  /** Büyük değer ve etiketi; değer süre metni ya da "—". */
  | {
      durum: "deger";
      deger: string;
      etiket: typeof DESTEK_ETIKETI;
      not: string | null;
    }
  | { durum: "mesaj"; mesaj: string };

export function destekKarti(okuma: DestekOkumasi): DestekKartiModeli {
  switch (okuma.durum) {
    case "yetkisiz":
      return { durum: "mesaj", mesaj: DESTEK_METINLERI.yetkisiz };
    case "gorunum_yok":
      return { durum: "mesaj", mesaj: DESTEK_METINLERI.veriYok };
    case "hata":
      return { durum: "mesaj", mesaj: DESTEK_METINLERI.hata };
    case "tamam": {
      const ozet = talepYanitOzeti(okuma.talepler);
      if (ozet.gelen === 0) {
        return { durum: "mesaj", mesaj: DESTEK_METINLERI.talepYok };
      }
      return {
        durum: "deger",
        deger: yanitSuresiMetni(ozet.ortalamaYanitMs),
        etiket: DESTEK_ETIKETI,
        not: ozet.yanitlanan === 0 ? DESTEK_METINLERI.yanitYok : null,
      };
    }
  }
}

/**
 * Destek okumasının kart durumuna katkısı (E8-T06). Okuma hata verirse kart
 * ortak hata görünümünü gösterir (Günlük'e ulaşılamıyor, son başarılı
 * güncelleme, "Tekrar dene"). Okuma başarılıysa içerik gösterilir; talep
 * yoksa E8-T04'ün kendi metni kalır. Yetki ya da görünüm yoksa katkı yok:
 * durum import_log'dan çıkar, içerik kendi mesajını yazar.
 */
export function destekKartOkumasi(okuma: DestekOkumasi): {
  destek?: KartOkumasi;
} {
  switch (okuma.durum) {
    case "hata":
      return { destek: { durum: "hata" } };
    case "tamam":
      return { destek: { durum: "var" } };
    default:
      return {};
  }
}
