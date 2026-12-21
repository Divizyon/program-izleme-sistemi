// Ekip durumu: beş durumdan yalnızca biri · T-48.1
//
// Her ekip Geride, Planında, Veri eksik, Sprintte kart yok ya da Aktif sprint
// yok durumlarından yalnızca birinde sayılır (US-48, AC-48.1–48.3); kuralın
// yazılı hali docs/kurallar/ekip-durumu.md'de.
//
// Geride / Planında kararı ekip plan durumu kuralından (T-47.1), kapsam ortak
// iş sayım kuralından (T-53.0), gecikme ortak gecikme kuralından (T-47.0)
// gelir; burada yeniden tanımlanmaz.
//
// Sıra:
//   Aktif sprint yoksa                      → Aktif sprint yok
//   Aktif sprintin kapsamında kart yoksa    → Sprintte kart yok
//   En az bir gecikmiş kart varsa           → Geride
//   Bütün açık kartların tarihi varsa       → Planında
//   Diğer durumda (tarihi eksik açık kart)  → Veri eksik

import { gecikme, type TarihGirdisi } from "./gecikme";
import { kapsamdakiKartlar, planDurumu, type PlanKarti } from "./plan-durumu";

export type EkipDurumuTuru =
  | "geride"
  | "planinda"
  | "veri_eksik"
  | "sprintte_kart_yok"
  | "aktif_sprint_yok";

export type EkipDurumu =
  | {
      durum: "geride";
      /** Gecikmiş kartların kimlikleri. */
      gecikmisKartlar: string[];
      /** Hedef tarihi eksik açık kartların kimlikleri; ayrı grup olarak sayılır. */
      tarihiEksikKartlar: string[];
    }
  | { durum: "planinda" }
  | {
      durum: "veri_eksik";
      /** Hedef tarihi eksik açık kartların kimlikleri. */
      tarihiEksikKartlar: string[];
    }
  | { durum: "sprintte_kart_yok" }
  | { durum: "aktif_sprint_yok" };

export interface EkipDurumuGirdisi {
  /** Bugünü kapsayan bir ortak.sprints satırı var mı? */
  aktifSprintVar: boolean;
  /** Ekibin aktif sprintteki kartları (alt görev ve silinenler dahil gelebilir). */
  kartlar: readonly PlanKarti[];
}

/** Ekranda her zaman yazılı gösterilir; renk tek başına anlam taşımaz. */
export const EKIP_DURUMU_METINLERI: Record<EkipDurumuTuru, string> = {
  geride: "Geride",
  planinda: "Planında",
  veri_eksik: "Veri eksik",
  sprintte_kart_yok: "Sprintte kart yok",
  aktif_sprint_yok: "Aktif sprint yok",
};

/** Sayım ve gösterim sırası. */
export const EKIP_DURUMU_SIRASI: readonly EkipDurumuTuru[] = [
  "geride",
  "veri_eksik",
  "planinda",
  "sprintte_kart_yok",
  "aktif_sprint_yok",
];

/**
 * Ekibin durumu; her ekip için tam olarak bir değer döner.
 * `simdi` testlerde sabit bir an vermek içindir.
 */
export function ekipDurumu(
  girdi: EkipDurumuGirdisi,
  simdi: TarihGirdisi = new Date(),
): EkipDurumu {
  if (!girdi.aktifSprintVar) return { durum: "aktif_sprint_yok" };

  const kapsam = kapsamdakiKartlar(girdi.kartlar);
  if (kapsam.length === 0) return { durum: "sprintte_kart_yok" };

  const gecikmisKartlar: string[] = [];
  const tarihiEksikKartlar: string[] = [];
  for (const kart of kapsam) {
    const sonuc = gecikme(kart, simdi);
    if (sonuc.durum === "gecikmis") gecikmisKartlar.push(kart.id);
    else if (sonuc.durum === "tarih_yok") tarihiEksikKartlar.push(kart.id);
  }

  // Geride / Planında kararı T-47.1'in kuralından; burada yalnızca gruplar toplanır.
  const plan = planDurumu(kapsam, simdi);
  if (plan === "geride") {
    return { durum: "geride", gecikmisKartlar, tarihiEksikKartlar };
  }
  if (plan === "planinda") return { durum: "planinda" };
  return { durum: "veri_eksik", tarihiEksikKartlar };
}

export function ekipDurumuMetni(durum: EkipDurumu): string {
  return EKIP_DURUMU_METINLERI[durum.durum];
}

/**
 * Her durumdaki ekip sayısı. Her ekip tam olarak bir durumda sayıldığı için
 * sayıların toplamı ekip sayısına eşittir (AC-48).
 */
export function durumSayilari(
  durumlar: readonly EkipDurumu[],
): Record<EkipDurumuTuru, number> {
  const sayilar: Record<EkipDurumuTuru, number> = {
    geride: 0,
    planinda: 0,
    veri_eksik: 0,
    sprintte_kart_yok: 0,
    aktif_sprint_yok: 0,
  };
  for (const d of durumlar) sayilar[d.durum]++;
  return sayilar;
}
