// Sprint başlangıç planı · T-41.1
//
// US-41: Direktör, sprint başında hangi epic'ler için hangi teslim
// tarihlerinin belirlendiğini görmek ister; seçtiği haftada ekipten hangi
// teslimlerin beklendiğini anlar (AC-41.1).
// Kuralın yazılı hali docs/kurallar/sprint-baslangic-plani.md'de.
//
// Özet:
//   Sprint başladığında, o an sprintte teslimi planlanan epic'ler kimlik, ad,
//   sorumlu ekip ve ilk teslim tarihiyle bir kez saklanır. Kayıt sonradan
//   değişmez: epic'in teslim tarihi ClickUp'ta değişse de kayıttaki ilk
//   teslim tarihi aynı kalır. Geriye dönük oluşturulamaz: ClickUp eski
//   tarihleri vermez (docs/spike/clickup-gecmis-ve-engel.md).
//   Yalnızca alt görevi sprintte olan epic kayda girmez: epic kartın kendisi
//   sprintte olmalı. Alt görevler ayrı iş sayılmaz (ortak iş sayım kuralı,
//   T-53.0).
//   Kayıt yoksa ekranda "Başlangıç planı kaydı bulunmuyor" yazar.
//
// Kapanış kaydıyla (T-45.1, lib/sprint-kapanis.ts) aynı düzendedir: o sprint
// sonunda, bu sprint başında alınır.

import { z } from "zod";

export const PLAN_VERISI_YOK_METNI = "Başlangıç planı kaydı bulunmuyor";

/**
 * Kayıt anında sprint listesindeki bir görev (izleme.tasks satırı).
 * Çağıran taraf yalnızca bu sprintin listesindeki görevleri verir.
 */
export interface PlanGoreviGirdisi {
  /** ClickUp görev kimliği (source_record_id). */
  id: string;
  ad: string;
  /** Üst görev (parent_task_id); üst görevi yoksa null. */
  ustGorevId: string | null;
  /** Sorumlu ekip (tasks.team, ortak.squads.app_id); eşleşmemişse null. */
  ekip: string | null;
  /** Görevin bitiş günü (tasks.due_date, Türkiye saati); yoksa null. */
  bitisTarihi: string | null;
  /** ClickUp'ta silinen ya da arşivlenen görev (is_active = false) alınmaz. */
  aktif: boolean;
}

/** Kayıtta saklanan epic. Saklandıktan sonra değişmez. */
export interface PlanEpigi {
  id: string;
  ad: string;
  ekip: string | null;
  /** Kayıt anındaki teslim tarihi ("YYYY-AA-GG"); yoksa null. */
  ilkTeslimTarihi: string | null;
}

export interface SprintBaslangicPlani {
  /** ortak.sprints.id */
  sprintId: number;
  /** Kaydın alındığı an (ISO 8601, UTC). */
  kayitZamani: string;
  /** Sprintte teslimi planlanan epic'ler, her biri bir kez. */
  epicler: readonly PlanEpigi[];
}

export interface PlanKaydiGirdisi {
  /** ortak.sprints.id */
  sprintId: number;
  /** Sprint listesindeki görevler; sprint başladıktan sonra okunmuş olmalı. */
  gorevler: readonly PlanGoreviGirdisi[];
  /** Kaydın alındığı an. Testlerde sabit bir an vermek içindir. */
  kayitZamani?: Date | string | number;
}

/**
 * Epic nedir? Şimdilik: üst görevi olmayan kart (US kartı). Alt görevler
 * kendi kartına dahildir (T-53.0). Tanım değişirse (ör. `pi-epic-N` etiketi)
 * yalnızca bu fonksiyon değişir.
 */
export function epicMi(gorev: Pick<PlanGoreviGirdisi, "ustGorevId">): boolean {
  return gorev.ustGorevId === null;
}

const GUN = /^\d{4}-\d{2}-\d{2}$/;

const epicSemasi = z.strictObject({
  id: z.string().trim().min(1),
  ad: z.string().trim().min(1),
  ekip: z.string().trim().min(1).nullable(),
  ilkTeslimTarihi: z.string().regex(GUN).nullable(),
});

/**
 * Saklanan kaydın şeması. Veritabanından okunan kayıt ekrana bununla
 * doğrulanarak gelir; şemada olmayan alan hatadır.
 */
export const planKaydiSemasi = z.strictObject({
  sprintId: z.number().int().positive(),
  kayitZamani: z.iso.datetime({ offset: true }),
  epicler: z.array(epicSemasi),
});

function zamanaCevir(zaman: Date | string | number): string {
  const tarih = zaman instanceof Date ? zaman : new Date(zaman);
  if (Number.isNaN(tarih.getTime())) {
    throw new RangeError(`Geçersiz kayıt zamanı: ${String(zaman)}`);
  }
  return tarih.toISOString();
}

function dondur(kayit: SprintBaslangicPlani): SprintBaslangicPlani {
  for (const epic of kayit.epicler) Object.freeze(epic);
  Object.freeze(kayit.epicler);
  return Object.freeze(kayit);
}

/**
 * Başlangıç planını oluşturur. Girdi kopyalanır ve sonuç dondurulur: ClickUp'ta
 * teslim tarihi sonradan değişse de kayıt alındığı andaki gibi kalır.
 *
 * Kapsam: sprint listesindeki aktif epic'ler. Aynı kimlik birden çok gelirse
 * bir kez, son gelen haliyle alınır. Alt görevler alınmaz; yalnızca alt görevi
 * sprintte olan epic de bu yüzden kayda girmez.
 */
export function planKaydiAl(girdi: PlanKaydiGirdisi): SprintBaslangicPlani {
  const { sprintId } = girdi;
  if (!Number.isInteger(sprintId) || sprintId <= 0)
    throw new Error("Sprint başlangıç planı: sprint kimliği geçersiz.");

  const tekil = new Map<string, PlanGoreviGirdisi>();
  for (const gorev of girdi.gorevler) tekil.set(gorev.id, gorev);

  const epicler = [...tekil.values()]
    .filter((gorev) => gorev.aktif && epicMi(gorev))
    .map((gorev): PlanEpigi => ({
      id: gorev.id,
      ad: gorev.ad,
      ekip: gorev.ekip,
      ilkTeslimTarihi: gorev.bitisTarihi,
    }));

  const kayit = planKaydiSemasi.parse({
    sprintId,
    kayitZamani: zamanaCevir(girdi.kayitZamani ?? new Date()),
    epicler,
  });

  return dondur(kayit);
}

/**
 * Plan kaydı şimdi alınmalı mı? Yalnızca sprintin başlangıç gününde (Türkiye
 * saati) ve bu sprint için kayıt yoksa evet. Sprint ortasında ya da bittikten
 * sonra alınmaz: geriye dönük oluşturulamaz.
 */
export function planKaydiAlinmali(
  sprint: { id: number; baslangic: string },
  bugun: string,
  mevcut: readonly Pick<SprintBaslangicPlani, "sprintId">[],
): boolean {
  if (mevcut.some((kayit) => kayit.sprintId === sprint.id)) return false;
  // Yalnızca sprintin başlangıç günü: sonraki günlerde tarihler ertelenmiş
  // olabilir, o zaman alınan kayıt "başlangıç planı" olmaz.
  return bugun === sprint.baslangic;
}

/**
 * Bir sprint için yalnızca bir başlangıç planı olur ve kayıt üzerine
 * yazılmaz. Aynı sprintin kaydı zaten varsa hata fırlatır.
 */
export function planKaydiEkle(
  mevcut: readonly SprintBaslangicPlani[],
  yeni: SprintBaslangicPlani,
): SprintBaslangicPlani[] {
  if (mevcut.some((kayit) => kayit.sprintId === yeni.sprintId)) {
    throw new Error(
      `Sprint başlangıç planı: "${yeni.sprintId}" için kayıt zaten var; kayıt değiştirilemez.`,
    );
  }
  return [...mevcut, yeni];
}

export type PlanGorunumu =
  | { durum: "veri_yok"; metin: string }
  | { durum: "var"; kayit: SprintBaslangicPlani };

/**
 * Ekranın kullanacağı görünüm (T-41.2). Kayıt yoksa "Başlangıç planı
 * bulunmuyor" döner. Kayıt varsa şemayla doğrulanır; uymuyorsa hata fırlatır
 * (bozuk kayıt sessizce gösterilmez).
 */
export function planGorunumu(kayit: unknown): PlanGorunumu {
  if (kayit === null || kayit === undefined) {
    return { durum: "veri_yok", metin: PLAN_VERISI_YOK_METNI };
  }
  return { durum: "var", kayit: dondur(planKaydiSemasi.parse(kayit)) };
}

// ── Saklanan kaydın okunması (divizyon-veri: izleme.sprint_start_plans ve
// izleme.sprint_start_plan_tasks) ─────────────────────────────────────────

/** izleme.sprint_start_plans satırı (sprint başına bir kayıt). */
export interface PlanSatiri {
  sprint_id: number;
  /** Kaydın alındığı an (timestamptz). */
  recorded_at: string;
}

/** izleme.sprint_start_plan_tasks satırı (kayıttaki bir epic). */
export interface PlanGorevSatiri {
  sprint_id: number;
  clickup_task_id: string;
  name: string;
  team: string | null;
  /** Kayıt anındaki teslim günü ("YYYY-AA-GG", date); yoksa null. */
  first_due_date: string | null;
}

/**
 * İki tablonun satırlarını kayda çevirir. Kayıt satırı yoksa null (ekranda
 * "Başlangıç planı kaydı bulunmuyor"). Sonuç planGorunumu() / planOzeti() ile
 * doğrulanır; burada şema kontrolü yapılmaz. Başka sprintin görev satırı
 * alınmaz; epic'ler kimliğe göre sıralanır.
 */
export function planSatirlarindanKayit(
  plan: PlanSatiri | null,
  gorevler: readonly PlanGorevSatiri[],
): unknown {
  if (plan === null) return null;
  const zaman = new Date(plan.recorded_at);
  return {
    sprintId: plan.sprint_id,
    kayitZamani: Number.isNaN(zaman.getTime())
      ? plan.recorded_at
      : zaman.toISOString(),
    epicler: gorevler
      .filter((g) => g.sprint_id === plan.sprint_id)
      .map((g) => ({
        id: g.clickup_task_id,
        ad: g.name,
        ekip: g.team,
        ilkTeslimTarihi: g.first_due_date,
      }))
      .sort((a, b) => a.id.localeCompare(b.id)),
  };
}
