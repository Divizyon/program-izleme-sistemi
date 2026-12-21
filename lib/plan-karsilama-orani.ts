// Plan karşılama oranı · T-42.2
//
// US-42: Direktör, seçtiği tarihe kadar teslim edilmesi gereken epic'lerden
// ne kadarının teslim edildiğini görür (AC-42.3).
// Kuralın yazılı hali docs/kurallar/plan-karsilama-orani.md'de.
//
// Özet:
//   Payda: sprint başlangıç planında (T-41.1) ilk teslim tarihi seçilen gün
//     ya da daha önce olan epic'ler. Hedef günü gelmemiş epic, erken kapansa
//     da orana girmez. Teslim tarihi olmayan epic sayılmaz (T-41.2 gibi).
//   Pay: bunlardan şu an CLOSED olanlar (T-53.0). Kapanış günü
//     (clickup_closed_at, Türkiye günü) seçilen günden sonraysa o gün için
//     henüz kapanmamış sayılır.
//   Metin: "%75 (3/4)". Plan kaydı yoksa ya da payda 0 ise "Teslim hedefi yok".

import { istanbulGunu, oranHesapla, type Gun } from "./devam";
import { tamamlandiMi } from "./is-sayim";
import { planGorunumu } from "./sprint-baslangic-plani";
import type { EpicGuncelDurumu } from "./teslim-etiketi";

export const TESLIM_HEDEFI_YOK_METNI = "Teslim hedefi yok";

const oranBicimi = new Intl.NumberFormat("tr-TR", {
  style: "percent",
  maximumFractionDigits: 1,
});

export type PlanKarsilamaOrani =
  | { durum: "hedef_yok"; metin: string }
  | {
      durum: "var";
      /** Seçilen güne kadar planlanan epic sayısı. */
      planlanan: number;
      /** Bunlardan seçilen gün itibarıyla kapalı olanlar. */
      kapanan: number;
      /** 0–100. */
      oran: number;
      /** "%75 (3/4)" */
      metin: string;
    };

export interface PlanKarsilamaGirdisi {
  /** Veritabanından okunan plan kaydı; yoksa null. planGorunumu() ile doğrulanır. */
  kayit: unknown;
  /** Epic kimliğine göre bugünkü hal (izleme.tasks). */
  guncelDurumlar: ReadonlyMap<string, EpicGuncelDurumu>;
}

/**
 * Epic seçilen gün itibarıyla kapalı mı? Şu an CLOSED ve kapanış günü
 * (Türkiye) seçilen gün ya da önce. Plan / gerçekleşme özeti (T-40.1) de
 * aynı kuralı kullanır.
 */
export function kapandiMi(
  guncel: EpicGuncelDurumu | undefined,
  gun: Gun,
): boolean {
  if (guncel === undefined || !tamamlandiMi(guncel.durum)) return false;
  // Kapanış tarihi boşsa yalnızca durum bilinir: kapalı sayılır.
  if (guncel.kapanisZamani === null) return true;
  return istanbulGunu(new Date(guncel.kapanisZamani)) <= gun;
}

/** Seçilen güne kadar planlanan epic'lerin kapanma oranı. */
export function planKarsilamaOrani(
  girdi: PlanKarsilamaGirdisi,
  secilenGun: Gun,
): PlanKarsilamaOrani {
  const gorunum = planGorunumu(girdi.kayit);
  if (gorunum.durum === "veri_yok") {
    return { durum: "hedef_yok", metin: TESLIM_HEDEFI_YOK_METNI };
  }

  const planlananlar = gorunum.kayit.epicler.filter(
    (epic) =>
      epic.ilkTeslimTarihi !== null && epic.ilkTeslimTarihi <= secilenGun,
  );
  const kapanan = planlananlar.filter((epic) =>
    kapandiMi(girdi.guncelDurumlar.get(epic.id), secilenGun),
  ).length;
  const oran = oranHesapla(kapanan, planlananlar.length);
  if (oran === null) {
    return { durum: "hedef_yok", metin: TESLIM_HEDEFI_YOK_METNI };
  }

  return {
    durum: "var",
    planlanan: planlananlar.length,
    kapanan,
    oran,
    metin: `${oranBicimi.format(oran / 100)} (${kapanan}/${planlananlar.length})`,
  };
}
