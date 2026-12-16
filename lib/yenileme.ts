// Ortak yenileme ve hata davranışı · T-52.2 (US-52, AC-52.3, AC-58.4)
//
// Ekranın tamamı için tek yenileme davranışı; US-58 de bunu kullanır.
//   - Ekranda son başarılı güncellemenin tarih ve saati görünür. Kısmi
//     başarılı (partial) da sayılır; yanında "Bazı kayıtlar alınamadı."
//     uyarısı görünür (Selçuk, 10 Aralık).
//     (izleme.import_log; ClickUp için yalnızca saatlik ve gece tam senkronu,
//     webhook satırları sayılmaz: lib/kaynak-durumu.ts · SAYILAN_MODLAR).
//   - Veri alınamazsa hata mesajı ve "Tekrar dene" çıkar; önceki veri ekranda
//     kalır.
//   - İlk yükleme hatasında (önceki veri yoksa) sayılar "—" görünür.
// Bileşen: components/OrtakYenileme.tsx. Kural belgesi:
// docs/kurallar/ortak-yenileme.md.
// Günlük, Marketplace ve 360° okumalarının uyarı metinleri: lib/kaynak-uyarisi.ts
// (E4-T07).

import {
  KAYNAK_ULASILAMIYOR,
  type OkunanKaynak,
  VERI_YOK,
} from "@/lib/kaynak-uyarisi";

export const YENILEME_METINLERI = {
  sonBasarili: "Son başarılı güncelleme",
  yenile: "Yenile",
  tekrarDene: "Tekrar dene",
  yenileniyor: "Yenileniyor…",
  hata: "Veri alınamadı.",
  oncekiGosteriliyor: "Önceki veri gösteriliyor.",
  ilkYuklemeHatasi: "Sayılar gösterilemiyor.",
  kismi: "Bazı kayıtlar alınamadı.",
} as const;

/** İlk yükleme hatasında sayıların yerine yazılan değer. */
export const SAYI_YOK = "—";

export interface YenilemeGorunumu {
  /** Ekranda ne gösterilir: güncel veri, önceki veri ya da "—" ile boş hali. */
  icerik: "guncel" | "onceki" | "bos";
  /** Hata satırının metni; hata yoksa null. */
  uyari: string | null;
}

/**
 * Okumanın sonucuna göre ekranın görünümü.
 * hata: son okuma başarısız; oncekiVar: daha önce başarıyla okunmuş veri var.
 */
export function yenilemeGorunumu(
  hata: boolean,
  oncekiVar: boolean,
  /**
   * Okunan kaynak (T-13.1, E4-T07); verilirse uyarı kaynağı söyler:
   * "Dijital Günlük'e şu an ulaşılamıyor." Hiç başarılı okuma yoksa
   * "Veri yok." eklenir.
   */
  kaynak?: OkunanKaynak,
): YenilemeGorunumu {
  if (!hata) return { icerik: "guncel", uyari: null };
  const hataMetni = kaynak
    ? KAYNAK_ULASILAMIYOR[kaynak]
    : YENILEME_METINLERI.hata;
  if (oncekiVar) {
    return {
      icerik: "onceki",
      uyari: `${hataMetni} ${YENILEME_METINLERI.oncekiGosteriliyor}`,
    };
  }
  return {
    icerik: "bos",
    uyari: `${hataMetni} ${
      kaynak ? `${VERI_YOK}.` : YENILEME_METINLERI.ilkYuklemeHatasi
    }`,
  };
}

/**
 * Korunacak içerik: yeni okuma başarılıysa (null değil) yeni içerik, değilse
 * önceki. Böylece başarısız yenilemede önceki veri ekranda kalır.
 */
export function korunanIcerik<T>(onceki: T | null, yeni: T | null): T | null {
  return yeni ?? onceki;
}
