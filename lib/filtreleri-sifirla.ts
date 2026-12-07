import {
  ORTAK_FILTRE_VARSAYILAN,
  ortakFiltreSorgusu,
  type OrtakFiltre,
} from "./ortak-filtre";

// 'Filtreleri Sıfırla' · T-38.1 (US-38, AC-38.1, AC-38.2)
//
// Ekip, tarih ve devam filtresini varsayılana döndürür: Ekip = Tümü,
// Tarih = Tüm Program, Devam filtresi = Kapalı. Varsayılanlar ortak filtreden
// (lib/ortak-filtre.ts, T-35.0) gelir; burada yeniden yazılmaz. Sıralama bir
// filtre değildir, sıfırlamada korunur. Kuralın yazılı hali
// docs/kurallar/filtreleri-sifirla.md'de.

/** Ekip, tarih ve devam filtresi varsayılana döner; sıralama korunur. */
export function filtreleriSifirla<A extends string>(
  filtre: OrtakFiltre<A>,
): OrtakFiltre<A> {
  return {
    ...filtre,
    ekipler: ORTAK_FILTRE_VARSAYILAN.ekipler,
    tarih: ORTAK_FILTRE_VARSAYILAN.tarih,
    devamFiltresi: ORTAK_FILTRE_VARSAYILAN.devamFiltresi,
  };
}

/**
 * Buton görünsün mü? Ekip, tarih ya da devam filtresinden biri varsayılandan
 * farklıysa evet. Varsayılan durumda (ilk açılış) buton görünmez.
 */
export function sifirlaGorunurMu(filtre: OrtakFiltre): boolean {
  return (
    ortakFiltreSorgusu(filtreleriSifirla(filtre)) !== ortakFiltreSorgusu(filtre)
  );
}

/** Butonun gideceği adres sorgusu (başında "?" olmadan). */
export function sifirlamaSorgusu(filtre: OrtakFiltre): string {
  return ortakFiltreSorgusu(filtreleriSifirla(filtre));
}
