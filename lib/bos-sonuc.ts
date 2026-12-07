import type { Gun } from "./devam";
import { sifirlaGorunurMu } from "./filtreleri-sifirla";
import type { OrtakFiltre } from "./ortak-filtre";

// Boş ve eşleşmeyen filtre sonuçları · T-39.1 (US-39, AC-39.1–39.4)
//
// Seçili ekip ve tarih aralığında gösterilecek veri yoksa ekran tablo yerine
// iki mesajdan birini gösterir. Sıra:
//   1. Aralıkta program günü yok → PROGRAM_GUNU_YOK
//   2. Program günü var ama seçili ekiplerin o günlerde hiç katılım kaydı
//      yok → KAYIT_YOK (+ 'Filtreleri Sıfırla', T-38.1)
// İkisi birden geçerliyse ilk mesaj gösterilir. Kuralın yazılı hali
// docs/kurallar/bos-sonuc.md'de.
//
// "Katılım kaydı", seçimde görünen bir katılımcıyla eşleşmiş ve seçili
// aralığın bir program gününe ait kayıttır (Katıldı, Online, Katılmadı ya da
// Mazeretli). Kaynağın senkronu olsa bile kayıt yoksa mesaj çıkar.

export type BosSonuc = "program_gunu_yok" | "kayit_yok";

export const BOS_SONUC_MESAJLARI: Record<BosSonuc, string> = {
  program_gunu_yok: "Bu tarih aralığında planlı program günü bulunmamaktadır",
  kayit_yok: "Seçili ekip ve tarih aralığı için katılım kaydı bulunamadı",
};

export interface BosSonucGirdisi {
  /** Tarih filtresiyle süzülmüş program günleri (programGunleriniSuz). */
  programGunleri: readonly Gun[];
  /** Seçimdeki katılımcıların bu günlerde en az bir eşleşmiş kaydı var mı. */
  kayitVar: boolean;
}

/** Gösterilecek boş sonuç mesajı; veri varsa null. */
export function bosSonucDurumu(girdi: BosSonucGirdisi): BosSonuc | null {
  if (girdi.programGunleri.length === 0) return "program_gunu_yok";
  if (!girdi.kayitVar) return "kayit_yok";
  return null;
}

/**
 * 'Filtreleri Sıfırla' görünsün mü? Normalde yalnızca bir filtre
 * varsayılandan farklıysa (T-38.1). "Kayıt bulunamadı" mesajında filtre
 * varsayılanda olsa bile görünür (T-39.1).
 */
export function sifirlaGosterilsinMi(
  filtre: OrtakFiltre,
  bosSonuc: BosSonuc | null,
): boolean {
  return bosSonuc === "kayit_yok" || sifirlaGorunurMu(filtre);
}
