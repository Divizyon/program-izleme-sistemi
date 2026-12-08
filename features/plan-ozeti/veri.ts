import "server-only";

import { istanbulGunu, type Gun } from "@/lib/devam";
import { planKartBilgileriniOku } from "@/lib/plan-kartlari-oku";
import {
  guncelProgram,
  programinSprintleri,
  type Program,
  type Sprint,
} from "@/lib/program-secimi";
import { planGorunumu } from "@/lib/sprint-baslangic-plani";
import {
  sprintBaslangicPlaniniOku,
  type PlanOkumaSonucu,
} from "@/lib/sprint-baslangic-plani-oku";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import type { EpicGuncelDurumu } from "@/lib/teslim-etiketi";

import { degerlendirmeGunuOku } from "./gorunum";

// Sprint plan / gerçekleşme özetinin verisi (T-40.1). Hepsi kullanıcının
// oturumuyla, RLS altında okunur; service_role kullanılmaz:
//   - program, sprintler ve proje (ekip) adları: ortak.iterations,
//     ortak.sprints, ortak.squads
//   - her aktif sprintin plan kaydı: izleme.sprint_start_plans + _tasks
//     (T-41.1)
//   - kartların bugünkü etiketi, durumu ve kapanışı: izleme.task_tags,
//     izleme.tasks
// Kişisel veri yok.

export interface AktifSprintPlani {
  sprint: Sprint;
  plan: PlanOkumaSonucu;
}

export type PlanOzetiVerisi =
  | { durum: "hata" }
  | {
      durum: "tamam";
      bugun: Gun;
      /** Değerlendirme günü (T-40.2); varsayılan bugün. */
      secilenGun: Gun;
      program: Program | null;
      /** Seçilen günü kapsayan sprintler (başlangıca göre) ve plan kayıtları. */
      aktifSprintler: AktifSprintPlani[];
      /** Ekip anahtarı (app_id) → proje adı. */
      ekipAdlari: Map<string, string>;
      etiketler: Map<string, string[]>;
      guncelDurumlar: Map<string, EpicGuncelDurumu>;
    };

/** Plan kaydındaki kart kimlikleri; kayıt yok ya da bozuksa boş. */
function kayittakiKimlikler(plan: PlanOkumaSonucu): string[] {
  if (plan.durum !== "tamam") return [];
  try {
    const gorunum = planGorunumu(plan.kayit);
    return gorunum.durum === "var"
      ? gorunum.kayit.epicler.map((e) => e.id)
      : [];
  } catch {
    return []; // ekran "plan okunamadı" der (gorunum.ts)
  }
}

export async function planOzetiVerisiniOku(
  tarihParametresi?: string | string[],
): Promise<PlanOzetiVerisi> {
  const bugun = istanbulGunu(new Date());
  const secilenGun = degerlendirmeGunuOku(tarihParametresi, bugun);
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
    secilenGun,
  );
  const aktifler = program
    ? programinSprintleri(
        sprintSatirlari.data.map((s) => ({
          id: s.id,
          programId: s.iteration_id,
          ad: s.name,
          baslangic: s.starts_on,
          bitis: s.ends_on,
        })),
        program.id,
      ).filter((s) => s.baslangic <= secilenGun && secilenGun <= s.bitis)
    : [];

  const aktifSprintler = await Promise.all(
    aktifler.map(async (sprint) => ({
      sprint,
      plan: await sprintBaslangicPlaniniOku(sprint.id),
    })),
  );
  const bilgiler = await planKartBilgileriniOku(supabase, [
    ...new Set(aktifSprintler.flatMap((a) => kayittakiKimlikler(a.plan))),
  ]);
  if (bilgiler === null) return { durum: "hata" };

  return {
    durum: "tamam",
    bugun,
    secilenGun,
    program,
    aktifSprintler,
    ekipAdlari: new Map(
      squadlar.data.flatMap((q) =>
        q.app_id === null ? [] : [[q.app_id, q.name] as const],
      ),
    ),
    ...bilgiler,
  };
}
