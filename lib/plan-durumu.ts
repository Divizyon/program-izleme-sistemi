// Ekip plan durumu: Geride / Planında · T-47.1
//
// Her ekip aynı kurala göre değerlendirilir (US-47, AC-47.3);
// kuralın yazılı hali docs/kurallar/plan-durumu.md'de.
//
// Kapsam ortak iş sayım kuralından (T-53.0), gecikme tanımı ortak gecikme
// kuralından (T-47.0) gelir; burada ikisi yeniden tanımlanmaz.
//
// Özet:
//   Aktif sprintin güncel kapsamındaki US kartlarına bakılır.
//   En az bir gecikmiş kart varsa       → Geride
//   Gecikmiş kart yoksa ve bütün açık
//   kartların hedef tarihi varsa         → Planında
//   Diğer durumlarda bu kural karar vermez (null);
//   "Veri eksik", "Sprintte kart yok" ve "Aktif sprint yok" T-48.1'de.

import { gecikme, type GecikmeKarti } from "./gecikme";
import type { IsKarti } from "./is-sayim";

export type PlanDurumu = "geride" | "planinda";

export interface PlanKarti extends IsKarti, GecikmeKarti {}

export interface PlanDurumuEtiketi {
  durum: PlanDurumu;
  /** Ekranda her zaman yazılı gösterilir; renk tek başına anlam taşımaz. */
  metin: string;
}

export const PLAN_DURUMU_ETIKETLERI: Record<PlanDurumu, PlanDurumuEtiketi> = {
  geride: { durum: "geride", metin: "Geride" },
  planinda: { durum: "planinda", metin: "Planında" },
};

/**
 * Ortak iş sayım kuralının kapsamı: yalnızca US kartları, her kart bir kez
 * (son gelen haliyle), silinenler hariç. Alt görevler sayılmaz.
 */
export function kapsamdakiKartlar(kartlar: readonly PlanKarti[]): PlanKarti[] {
  const tekil = new Map<string, PlanKarti>();
  for (const kart of kartlar) {
    if (kart.tur !== "us") continue;
    tekil.set(kart.id, kart);
  }
  return [...tekil.values()].filter((kart) => !kart.silindi);
}

/**
 * Ekibin aktif sprintindeki kartlara göre plan durumu.
 * Geride ya da Planında denemiyorsa null döner (T-48.1 karar verir).
 * `simdi` testlerde sabit bir an vermek içindir.
 */
export function planDurumu(
  kartlar: readonly PlanKarti[],
  simdi: Date | string | number = new Date(),
): PlanDurumu | null {
  const kapsam = kapsamdakiKartlar(kartlar);
  if (kapsam.length === 0) return null;

  let tarihiEksikAcikKartVar = false;
  for (const kart of kapsam) {
    const sonuc = gecikme(kart, simdi);
    if (sonuc.durum === "gecikmis") return "geride";
    if (sonuc.durum === "tarih_yok") tarihiEksikAcikKartVar = true;
  }

  return tarihiEksikAcikKartVar ? null : "planinda";
}

/** Durumun etiketi; durum yoksa null. */
export function planDurumuEtiketi(
  durum: PlanDurumu | null,
): PlanDurumuEtiketi | null {
  return durum === null ? null : PLAN_DURUMU_ETIKETLERI[durum];
}
