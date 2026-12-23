import "server-only";

import { istanbulGunu, type Gun } from "@/lib/devam";
import { planKartBilgileriniOku } from "@/lib/plan-kartlari-oku";
import {
  PROGRAM_EKIBI_KOLONLARI,
  programEkipleri,
} from "@/lib/program-ekipleri";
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
  programKapsami,
  sprintSec,
  type Program,
  type Sprint,
} from "@/lib/program-secimi";

import { iterasyonAdiyla } from "./gorunum";

// Başlangıç planı ekranının verisi (T-41.2 · T-42.1). Hepsi kullanıcının
// oturumuyla, RLS altında okunur; service_role kullanılmaz:
//   - program, sprintler ve ekip adları: ortak.iterations, ortak.sprints,
//     ortak.squads
//   - plan kaydı: izleme.sprint_start_plans + _tasks (T-41.1)
//   - kartların bugünkü etiketleri: izleme.task_tags (epic, T-42.3)
//   - kartların bugünkü durumu ve kapanışı: izleme.tasks (teslim etiketi)
// Kişisel veri yok.

type Parametre = string | string[] | undefined;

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
      /** Program ekipleri (squad şeritleri), kimlik sırasıyla. */
      ekipler: { id: number; ad: string }[];
      /** Sprint seçilmediyse null. */
      plan: PlanOkumaSonucu | null;
      etiketler: Map<string, string[]>;
      guncelDurumlar: Map<string, EpicGuncelDurumu>;
    };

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
    ortak.from("squads").select(PROGRAM_EKIBI_KOLONLARI).order("id"),
  ]);
  if (iterasyonlar.error || sprintSatirlari.error || squadlar.error) {
    return { durum: "hata" };
  }

  const programlar = iterasyonlar.data.map((i) => ({
    id: i.id,
    ad: i.name,
    baslangic: i.starts_on,
    bitis: i.ends_on,
  }));
  const program = guncelProgram(programlar, bugun);
  // Programın bütün sprintleri (bitişik dönem zinciri; Sprint ilerlemesiyle
  // aynı kural): şeritler ve sprint seçimi yalnız güncel iterasyonla sınırlı kalmaz.
  const kapsam = programKapsami(programlar, bugun);
  const sprintler = kapsam
    ? iterasyonAdiyla(
        sprintSatirlari.data
          .filter(
            (s) =>
              s.iteration_id !== null && kapsam.kimlikler.has(s.iteration_id),
          )
          .map((s) => ({
            id: s.id,
            programId: s.iteration_id,
            ad: s.name,
            baslangic: s.starts_on,
            bitis: s.ends_on,
          }))
          .sort(
            (a, b) => a.baslangic.localeCompare(b.baslangic) || a.id - b.id,
          ),
        programlar,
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
    ekipler: programEkipleri(squadlar.data).map((q) => ({
      id: q.id,
      ad: q.name,
    })),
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
  const bilgiler = await planKartBilgileriniOku(supabase, kimlikler);
  if (bilgiler === null) return { durum: "hata" };
  return { ...ortakAlanlar, plan, ...bilgiler };
}
