// Raporlar · indirme düğmesinin saf kuralları · E9-T05 (US-9.1.3, US-9.2.3)
//
//   - Biçim (Excel ya da PDF) seçilmeden indirme başlamaz; düğme biçimi
//     sorar.
//   - Dosya hazırlanırken düğme pasif ve "Hazırlanıyor"; art arda tıklama
//     ikinci istek açmaz (tek rapor).
//   - Dosya oluşturulamazsa hata mesajı görünür.

import type { DosyaBicimi } from "@/lib/rapor-dosyasi";

export const BICIM_SECIN = "Önce dosya biçimini seçin.";
export const HAZIRLANIYOR = "Hazırlanıyor";
export const DOSYA_OLUSTURULAMADI =
  "Dosya oluşturulamadı. Lütfen yeniden deneyin.";

/**
 * Rapor arşive kaydedilemedi (E9-T06, US-9.3.1 AC-5): dosya indirilmez;
 * arşivde olmayan rapor elde kalmaz.
 */
export const ARSIVLENEMEDI =
  "Rapor arşive kaydedilemediği için indirilmedi. Lütfen yeniden deneyin.";

export const BICIM_SECENEKLERI: ReadonlyArray<{
  deger: DosyaBicimi;
  etiket: string;
}> = [
  { deger: "xlsx", etiket: "Excel (.xlsx)" },
  { deger: "pdf", etiket: "PDF (.pdf)" },
];

export function dosyaBicimiMi(deger: string): deger is DosyaBicimi {
  return deger === "xlsx" || deger === "pdf";
}

/**
 * Cevabın Content-Disposition başlığındaki dosya adı; yoksa ya da güvenli
 * değilse yedek ad. Sunucu adı yalnız a-z, 0-9, "-" ve "." ile yazar.
 */
export function indirilenDosyaAdi(
  baslik: string | null,
  yedek: string,
): string {
  const ad = /filename="([^"]+)"/.exec(baslik ?? "")?.[1];
  return ad && /^[a-z0-9][a-z0-9.-]*$/.test(ad) ? ad : yedek;
}

/** Hata cevabının mesajı; okunamazsa genel mesaj. */
export function hataMesaji(govde: unknown): string {
  if (
    typeof govde === "object" &&
    govde !== null &&
    "mesaj" in govde &&
    typeof govde.mesaj === "string" &&
    govde.mesaj.trim()
  ) {
    return govde.mesaj;
  }
  return DOSYA_OLUSTURULAMADI;
}
