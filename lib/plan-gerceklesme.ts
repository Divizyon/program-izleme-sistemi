import type { Gun } from "./devam";
import { kapandiMi } from "./plan-karsilama-orani";
import type { PlanEpigi, SprintBaslangicPlani } from "./sprint-baslangic-plani";
import type { EpicGuncelDurumu } from "./teslim-etiketi";

// Sprint plan / gerçekleşme özeti · T-40.1 (US-40, AC-40.1, AC-40.2)
//
// Direktör, aktif sprintlerde bugün itibarıyla kaç epic'in teslim edilmesinin
// planlandığını ve kaçının tamamlandığını görür. Kuralın yazılı hali
// docs/kurallar/plan-gerceklesme-ozeti.md'de.
//
// Özet:
//   "Epic" US kartıdır (PO, 8 Aralık: atamalarda epic kartı kullanılmıyor,
//   metindeki "epic" US olarak okunur). Kartlar sprint başlangıç planından
//   (T-41.1) gelir; ekran planı başlangıç planı ekranıyla aynı süzer (yalnızca
//   epic etiketli kartlar, lib/plan-epicleri.ts). Her kart bir kez sayılır.
//   Başlangıçta toplam: plandaki bütün kartlar.
//   Bugüne kadar planlanan: ilk teslim tarihi bugün ya da önce olanlar.
//   Tamamlanan: bunlardan bugün itibarıyla kapalı olanlar (T-42.2 ile aynı
//     kural: CLOSED ve kapanış günü bugün ya da önce).
//   Açık: planlanan − tamamlanan. Böylece Tamamlanan + Açık = Planlanan.
//   Her sayının arkasında kart listesi durur; listedeki kart sayısı sayıyla
//   aynıdır (sayı listenin uzunluğudur).
// Görev geçmişi okunmaz (PO kararı, 6 Aralık).

export const SAYI_TURLERI = [
  "baslangic",
  "planlanan",
  "tamamlanan",
  "acik",
] as const;
export type SayiTuru = (typeof SAYI_TURLERI)[number];

export const SAYI_ADLARI: Record<SayiTuru, string> = {
  baslangic: "Başlangıçta toplam",
  planlanan: "Bugüne kadar planlanan",
  tamamlanan: "Tamamlanan",
  acik: "Açık",
};

/** Her sayının kartları; sayı, listenin uzunluğudur. */
export type PlanGerceklesmesi = Record<SayiTuru, PlanEpigi[]>;

export interface ProjeGerceklesmesi {
  /** Kartın sorumlu ekibi (ortak.squads.app_id, proje); eşleşmemişse null. */
  ekip: string | null;
  kartlar: PlanGerceklesmesi;
}

const tr = (a: string, b: string) => a.localeCompare(b, "tr");

/** İlk teslim tarihine, sonra ada göre; tarihi olmayan sonda. */
function sirala(kartlar: PlanEpigi[]): PlanEpigi[] {
  return kartlar.sort(
    (a, b) =>
      (a.ilkTeslimTarihi ?? "9999").localeCompare(
        b.ilkTeslimTarihi ?? "9999",
      ) || tr(a.ad, b.ad),
  );
}

/** Aynı kart iki kez gelirse bir kez sayılır (ilk gelen). */
function tekil(kartlar: readonly PlanEpigi[]): PlanEpigi[] {
  const gorulen = new Set<string>();
  return kartlar.filter((k) => !gorulen.has(k.id) && gorulen.add(k.id));
}

/**
 * Bir kart kümesinin dört sayısı. `gun` bugündür (Türkiye); T-40.2 geçmiş bir
 * gün verdiğinde aynı kural o gün için çalışır.
 */
export function planGerceklesmesi(
  kartlar: readonly PlanEpigi[],
  guncelDurumlar: ReadonlyMap<string, EpicGuncelDurumu>,
  gun: Gun,
): PlanGerceklesmesi {
  const baslangic = tekil(kartlar);
  const planlanan = baslangic.filter(
    (k) => k.ilkTeslimTarihi !== null && k.ilkTeslimTarihi <= gun,
  );
  const tamamlanan = planlanan.filter((k) =>
    kapandiMi(guncelDurumlar.get(k.id), gun),
  );
  const kapali = new Set(tamamlanan.map((k) => k.id));
  const acik = planlanan.filter((k) => !kapali.has(k.id));
  return {
    baslangic: sirala([...baslangic]),
    planlanan: sirala([...planlanan]),
    tamamlanan: sirala([...tamamlanan]),
    acik: sirala([...acik]),
  };
}

/**
 * Planın projelere (ekiplere) göre dört sayısı: her proje bir satır. Ekibi
 * eşleşmemiş kartlar ayrı satırda (ekip null). Satırlar ekip anahtarına göre
 * sıralı, eşleşmemiş satır sonda.
 */
export function projeyeGorePlanGerceklesmesi(
  plan: SprintBaslangicPlani,
  guncelDurumlar: ReadonlyMap<string, EpicGuncelDurumu>,
  gun: Gun,
): ProjeGerceklesmesi[] {
  const gruplar = new Map<string | null, PlanEpigi[]>();
  for (const kart of tekil(plan.epicler)) {
    const liste = gruplar.get(kart.ekip) ?? [];
    liste.push(kart);
    gruplar.set(kart.ekip, liste);
  }
  return [...gruplar.entries()]
    .sort(([a], [b]) =>
      a === null ? 1 : b === null ? -1 : a.localeCompare(b, "tr"),
    )
    .map(([ekip, kartlar]) => ({
      ekip,
      kartlar: planGerceklesmesi(kartlar, guncelDurumlar, gun),
    }));
}
