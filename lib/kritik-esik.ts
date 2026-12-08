// Kritik eşik · T-25.1
//
// Direktörlüğün belirlediği "devamı düşük" sınırı: 0–100 arası tam sayı (yüzde).
// Kritik / Sınırda / Normal sınıflandırması (T-26.0) ve eşik değişince yeniden
// hesaplama (T-25.2) bu değeri buradan okur.
// Kuralın yazılı hali docs/kurallar/kritik-esik.md'de.

import { z } from "zod";

import type { Rol } from "./yetki";

export const KRITIK_ESIK_EN_AZ = 0;
export const KRITIK_ESIK_EN_COK = 100;

/**
 * Hiç kayıt yokken kullanılan değer.
 *
 * GEÇİCİ: AC-25.2'ye göre varsayılanı Direktörlük belirler; değer henüz
 * gelmedi. 80, T-26.0'daki örnekten alındı. Direktörlüğün cevabıyla yalnızca
 * bu satır değişir (izleme.critical_thresholds'ta kolon varsayılanı yok;
 * hiç satır yoksa bu değer kullanılır).
 */
export const VARSAYILAN_KRITIK_ESIK = 80;

export const KRITIK_ESIK_UYARISI = `Kritik eşik ${KRITIK_ESIK_EN_AZ} ile ${KRITIK_ESIK_EN_COK} arasında bir tam sayı olmalıdır.`;

/** Veritabanında ya da kodda tutulan eşik değeri. */
export const kritikEsikSemasi = z
  .number({ error: KRITIK_ESIK_UYARISI })
  .int({ error: KRITIK_ESIK_UYARISI })
  .min(KRITIK_ESIK_EN_AZ, { error: KRITIK_ESIK_UYARISI })
  .max(KRITIK_ESIK_EN_COK, { error: KRITIK_ESIK_UYARISI });

export type KritikEsik = z.infer<typeof kritikEsikSemasi>;

/**
 * Formdan gelen metin. Yalnızca rakamlardan oluşan değer kabul edilir:
 * "85,5", "85.5", "-1", "1e2", "%80" ve boş değer reddedilir.
 * Baştaki ve sondaki boşluklar yok sayılır.
 */
export const kritikEsikFormSemasi = z
  .string({ error: KRITIK_ESIK_UYARISI })
  .trim()
  .regex(/^\d{1,3}$/, { error: KRITIK_ESIK_UYARISI })
  .transform(Number)
  .pipe(kritikEsikSemasi);

export type EsikSonucu =
  { basarili: true; deger: KritikEsik } | { basarili: false; uyari: string };

/** Formdaki değeri doğrular; hatada ekranda gösterilecek uyarıyı döner. */
export function kritikEsikDogrula(girdi: unknown): EsikSonucu {
  const sonuc = kritikEsikFormSemasi.safeParse(girdi);
  return sonuc.success
    ? { basarili: true, deger: sonuc.data }
    : { basarili: false, uyari: KRITIK_ESIK_UYARISI };
}

/**
 * Ekranda ve hesaplarda kullanılacak eşik. Kayıt yoksa (ilk açılış) ya da
 * kayıt bozuksa varsayılan döner; böylece hesaplar hiçbir zaman eşiksiz kalmaz.
 */
export function gecerliKritikEsik(kayitliDeger: unknown): KritikEsik {
  const sonuc = kritikEsikSemasi.safeParse(kayitliDeger);
  return sonuc.success ? sonuc.data : VARSAYILAN_KRITIK_ESIK;
}

/** Eşiği yalnızca Direktörlük (`direktor`, tek rol) değiştirir. */
export function kritikEsigiDuzenleyebilir(rol: Rol | null): boolean {
  return rol === "direktor";
}
