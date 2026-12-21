import "server-only";

import { istanbulGunu } from "@/lib/devam";
import { planKartBilgileriniOku } from "@/lib/plan-kartlari-oku";
import {
  guncelProgram,
  programinSprintleri,
  sprintSec,
  type Program,
  type Sprint,
} from "@/lib/program-secimi";
import { planGorunumu } from "@/lib/sprint-baslangic-plani";
import {
  sprintBaslangicPlaniniOku,
  type PlanOkumaSonucu,
} from "@/lib/sprint-baslangic-plani-oku";
import {
  sprintKartlariniOku,
  type SprintKarti,
} from "@/lib/sprint-kartlari-oku";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// İlk ve güncel plan ekranının verisi (T-44.1). Hepsi kullanıcının
// oturumuyla, RLS altında okunur; service_role kullanılmaz:
//   - program, sprintler ve ekip adları: ortak.iterations, ortak.sprints,
//     ortak.squads
//   - ilk plan: izleme.sprint_start_plans + _tasks (T-41.1)
//   - güncel plan tarihi ve etiketler: izleme.tasks.due_date, izleme.task_tags
//   - sprintin bugünkü epic kartları (T-44.2): izleme.clickup_lists,
//     izleme.tasks (lib/sprint-kartlari-oku.ts)
// Görev geçmişi (task_snapshots / task_changes) okunmaz. Kişisel veri yok.

type Parametre = string | string[] | undefined;

export type IlkGuncelPlanVerisi =
  | { durum: "hata" }
  | {
      durum: "tamam";
      program: Program | null;
      sprintler: Sprint[];
      sprint: Sprint | null;
      /** Ekip anahtarı (app_id) → ad. */
      ekipAdlari: Map<string, string>;
      /** Sprint seçilmediyse null. */
      plan: PlanOkumaSonucu | null;
      etiketler: Map<string, string[]>;
      guncelTarihler: Map<string, string | null>;
      /** Sprintin bugünkü epic kartları; plan yoksa null (T-44.2). */
      guncelKartlar: SprintKarti[] | null;
    };

export async function ilkGuncelPlanVerisiniOku(
  sprintParametresi: Parametre,
): Promise<IlkGuncelPlanVerisi> {
  const bugun = istanbulGunu(new Date());
  const supabase = await sunucuIstemcisi();
  const ortak = supabase.schema("ortak");

  const [iterasyonlar, sprintSatirlari, squadlar] = await Promise.all([
    ortak.from("iterations").select("id, name, starts_on, ends_on"),
    ortak.from("sprints").select("id, iteration_id, name, starts_on, ends_on"),
    ortak.from("squads").select("app_id, name"),
  ]);
  if (iterasyonlar.error || sprintSatirlari.error || squadlar.error) {
    return { durum: "hata" };
  }

  const program = guncelProgram(
    iterasyonlar.data.map((i) => ({
      id: i.id,
      ad: i.name,
      baslangic: i.starts_on,
      bitis: i.ends_on,
    })),
    bugun,
  );
  const sprintler = program
    ? programinSprintleri(
        sprintSatirlari.data.map((s) => ({
          id: s.id,
          programId: s.iteration_id,
          ad: s.name,
          baslangic: s.starts_on,
          bitis: s.ends_on,
        })),
        program.id,
      )
    : [];
  const sprint = sprintSec(sprintler, sprintParametresi, bugun);
  const ortakAlanlar = {
    durum: "tamam" as const,
    program,
    sprintler,
    sprint,
    ekipAdlari: new Map(
      squadlar.data.flatMap((q) =>
        q.app_id === null ? [] : [[q.app_id, q.name] as const],
      ),
    ),
    etiketler: new Map<string, string[]>(),
    guncelTarihler: new Map<string, string | null>(),
    guncelKartlar: null,
  };
  if (sprint === null) return { ...ortakAlanlar, plan: null };

  const plan = await sprintBaslangicPlaniniOku(sprint.id);
  if (plan.durum !== "tamam") return { ...ortakAlanlar, plan };

  let kimlikler: string[] = [];
  try {
    const gorunum = planGorunumu(plan.kayit);
    if (gorunum.durum === "var")
      kimlikler = gorunum.kayit.epicler.map((e) => e.id);
  } catch {
    // Kayıt bozuksa ekran bunu söyler; kart bilgisi okunmaz.
    return { ...ortakAlanlar, plan };
  }
  const [bilgiler, bugunku] = await Promise.all([
    planKartBilgileriniOku(supabase, kimlikler),
    sprintKartlariniOku(supabase, sprint.id),
  ]);
  if (bilgiler === null || bugunku === null) return { durum: "hata" };

  // Sonradan eklenen kart da epic'ine bağlansın diye iki küme birleşir.
  const etiketler = new Map(bilgiler.etiketler);
  for (const [id, liste] of bugunku.etiketler) {
    if (!etiketler.has(id)) etiketler.set(id, liste);
  }
  return {
    ...ortakAlanlar,
    plan,
    etiketler,
    guncelTarihler: bilgiler.guncelTarihler,
    guncelKartlar: bugunku.kartlar,
  };
}
