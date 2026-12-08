import type { EkipDurumu } from "@/lib/ekip-durumu";

// Geride göstergesi ve filtresi · T-49.1 (US-49, AC-49.1–49.3)
//
// Ekip listesinde (/program) kaç ekibin "Geride" olduğunu sayar ve
// ?durum=geride ile yalnızca geride ekipleri süzer. "Veri eksik" ekipler
// geride sayısına girmez; geride ekip yoksa sayaç 0 döner.

export const DURUM_PARAMETRESI = "durum";
export const GERIDE_FILTRE_DEGERI = "geride";
export const GERIDE_EKIP_YOK_METNI = "Geride kalan ekip yok.";

/** Adresteki ?durum=geride filtresi açık mı? */
export function yalnizcaGerideOku(
  parametre: string | string[] | undefined,
): boolean {
  const deger = Array.isArray(parametre) ? parametre[0] : parametre;
  return deger === GERIDE_FILTRE_DEGERI;
}

/**
 * Geride durumundaki ekip sayısı. "Veri eksik" ve diğer durumlar sayılmaz;
 * geride ekip yoksa 0 döner (AC-49.1).
 */
export function gerideEkipSayisi(
  satirlar: readonly { durum: EkipDurumu | null }[],
): number {
  let sayi = 0;
  for (const s of satirlar) {
    if (s.durum?.durum === "geride") sayi++;
  }
  return sayi;
}

/**
 * Yalnızca geride filtresi açıksa sadece "Geride" durumundaki ekipleri döndürür;
 * kapalıysa tüm satırları korur (AC-49.3).
 */
export function gerideFiltrele<T extends { durum: EkipDurumu | null }>(
  satirlar: readonly T[],
  yalnizcaGeride: boolean,
): T[] {
  if (!yalnizcaGeride) return [...satirlar];
  return satirlar.filter((s) => s.durum?.durum === "geride");
}
