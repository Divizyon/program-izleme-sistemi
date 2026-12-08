import "server-only";

import { istanbulGunu, type Gun } from "@/lib/devam";
import { planGorunumu } from "@/lib/sprint-baslangic-plani";
import {
  sprintBaslangicPlaniniOku,
  type PlanOkumaSonucu,
} from "@/lib/sprint-baslangic-plani-oku";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import type { EpicGuncelDurumu } from "@/lib/teslim-etiketi";

import {
  guncelProgram,
  haftaGunu,
  programinSprintleri,
  sprintSec,
  type Program,
  type Sprint,
} from "@/lib/program-secimi";

// Başlangıç planı ekranının verisi (T-41.2 · T-42.1). Hepsi kullanıcının
// oturumuyla, RLS altında okunur; service_role kullanılmaz:
//   - program, sprintler ve ekip adları: ortak.iterations, ortak.sprints,
//     ortak.squads
//   - plan kaydı: izleme.sprint_start_plans + _tasks (T-41.1)
//   - kartların bugünkü etiketleri: izleme.task_tags (epic, T-42.3)
//   - kartların bugünkü durumu ve kapanışı: izleme.tasks (teslim etiketi)
// Kişisel veri yok.

type Parametre = string | string[] | undefined;

/** Bir istekte sorulan kart kimliği sayısı; URL kısa kalsın. */
const PARCA = 100;

export type PlanEkraniVerisi =
  | { durum: "hata" }
  | {
      durum: "tamam";
      bugun: Gun;
      haftaGunu: Gun;
      program: Program | null;
      sprintler: Sprint[];
      sprint: Sprint | null;
      /** Ekip anahtarı (app_id) → ad. */
      ekipAdlari: Map<string, string>;
      /** Sprint seçilmediyse null. */
      plan: PlanOkumaSonucu | null;
      etiketler: Map<string, string[]>;
      guncelDurumlar: Map<string, EpicGuncelDurumu>;
    };

type Istemci = Awaited<ReturnType<typeof sunucuIstemcisi>>;

async function kartBilgileri(
  supabase: Istemci,
  kimlikler: readonly string[],
): Promise<{
  etiketler: Map<string, string[]>;
  guncelDurumlar: Map<string, EpicGuncelDurumu>;
} | null> {
  const etiketler = new Map<string, string[]>();
  const guncelDurumlar = new Map<string, EpicGuncelDurumu>();
  for (let i = 0; i < kimlikler.length; i += PARCA) {
    const parca = kimlikler.slice(i, i + PARCA);
    const izleme = supabase.schema("izleme");
    const [gorevler, etiketSatirlari] = await Promise.all([
      izleme
        .from("tasks")
        .select("source_record_id, status_name, clickup_closed_at")
        .eq("is_active", true)
        .in("source_record_id", parca),
      izleme
        .from("task_tags")
        .select("clickup_task_id, tag")
        .in("clickup_task_id", parca),
    ]);
    if (gorevler.error || etiketSatirlari.error) return null;
    const aktif = new Set<string>();
    for (const g of gorevler.data) {
      aktif.add(g.source_record_id);
      guncelDurumlar.set(g.source_record_id, {
        durum: g.status_name ?? "",
        kapanisZamani: g.clickup_closed_at,
      });
    }
    // Pasif görevlerin etiket satırları tabloda kalıyor; yalnızca aktifler.
    for (const { clickup_task_id, tag } of etiketSatirlari.data) {
      if (!aktif.has(clickup_task_id)) continue;
      const liste = etiketler.get(clickup_task_id) ?? [];
      liste.push(tag);
      etiketler.set(clickup_task_id, liste);
    }
  }
  return { etiketler, guncelDurumlar };
}

export async function planEkraniVerisiniOku(parametreler: {
  sprint: Parametre;
  hafta: Parametre;
}): Promise<PlanEkraniVerisi> {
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
  const sprint = sprintSec(sprintler, parametreler.sprint, bugun);
  const ortakAlanlar = {
    durum: "tamam" as const,
    bugun,
    haftaGunu: haftaGunu(parametreler.hafta, bugun),
    program,
    sprintler,
    sprint,
    ekipAdlari: new Map(
      squadlar.data.flatMap((q) =>
        q.app_id === null ? [] : [[q.app_id, q.name] as const],
      ),
    ),
  };
  if (sprint === null) {
    return {
      ...ortakAlanlar,
      plan: null,
      etiketler: new Map(),
      guncelDurumlar: new Map(),
    };
  }

  const plan = await sprintBaslangicPlaniniOku(sprint.id);
  if (plan.durum !== "tamam") {
    return {
      ...ortakAlanlar,
      plan,
      etiketler: new Map(),
      guncelDurumlar: new Map(),
    };
  }
  // Kayıt bozuksa ekran bunu söyler; kart bilgisi okunmaz.
  let kimlikler: string[] = [];
  try {
    const gorunum = planGorunumu(plan.kayit);
    if (gorunum.durum === "var")
      kimlikler = gorunum.kayit.epicler.map((e) => e.id);
  } catch {
    return {
      ...ortakAlanlar,
      plan: { durum: "hata", mesaj: "bozuk kayıt" },
      etiketler: new Map(),
      guncelDurumlar: new Map(),
    };
  }
  const bilgiler = await kartBilgileri(supabase, kimlikler);
  if (bilgiler === null) return { durum: "hata" };
  return { ...ortakAlanlar, plan, ...bilgiler };
}
