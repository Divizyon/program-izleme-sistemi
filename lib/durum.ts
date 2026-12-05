// Ortak durum sınıflandırma kuralı · T-26.0
//
// US-26, 27, 28 ve 29 ekibin devam durumunu buradan alır;
// kuralın yazılı hali docs/kurallar/durum-siniflandirma.md'de.
//
// Oran < eşik → Kritik; oran = eşik → Sınırda; oran > eşik → Normal.
// AC-26.2 netleşene kadar oran tam sayıya yuvarlanıp karşılaştırılır.
// Oran ortak devam kuralından gelir (0–100 arası ya da null),
// eşik T-25.1'deki kritik eşiktir (0–100 arası tam sayı).

export type Durum = "kritik" | "sinirda" | "normal";

export interface DurumEtiketi {
  durum: Durum;
  /** Ekranda her zaman gösterilen metin; renk tek başına anlam taşımaz (AC-26.4). */
  metin: string;
  /** Metnin yanında gösterilen ikon. Her durumun şekli farklıdır. */
  ikon: string;
  /** DESIGN.md'deki durum rengi token'ı. */
  renk: "destructive" | "warning" | "success";
}

export const DURUM_ETIKETLERI: Record<Durum, DurumEtiketi> = {
  kritik: { durum: "kritik", metin: "Kritik", ikon: "▼", renk: "destructive" },
  sinirda: { durum: "sinirda", metin: "Sınırda", ikon: "●", renk: "warning" },
  normal: { durum: "normal", metin: "Normal", ikon: "✓", renk: "success" },
};

/**
 * Oranı karşılaştırma için tam sayıya yuvarlar.
 * Önce ekranda gösterildiği gibi bir ondalığa, sonra tam sayıya yuvarlanır;
 * böylece ekranda %79,5 görünen ekip %80 sayılır. ,5 yukarı yuvarlanır.
 */
export function karsilastirmaOrani(oran: number): number {
  return Math.round(Math.round(oran * 10) / 10);
}

/**
 * Ekibin durumu. Oran yoksa (program günü yok ya da payda 0) null döner
 * ve etiket gösterilmez; ekip Kritik sayılmaz.
 */
export function durumSiniflandir(
  oran: number | null,
  esik: number,
): Durum | null {
  if (oran === null) return null;

  const yuvarlanmis = karsilastirmaOrani(oran);
  if (yuvarlanmis < esik) return "kritik";
  if (yuvarlanmis === esik) return "sinirda";
  return "normal";
}

/** Durumun etiketi; durum yoksa null. */
export function durumEtiketi(durum: Durum | null): DurumEtiketi | null {
  return durum === null ? null : DURUM_ETIKETLERI[durum];
}
