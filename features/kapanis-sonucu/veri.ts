import "server-only";

import { istanbulGunu, type Gun } from "@/lib/devam";
import {
  guncelProgram,
  kapanmisSprintSec,
  programinSprintleri,
  sonrakiSprint,
  type Program,
  type Sprint,
} from "@/lib/program-secimi";
import {
  sprintBaslangicPlaniniOku,
  type PlanOkumaSonucu,
} from "@/lib/sprint-baslangic-plani-oku";
import {
  sprintKapanisKaydiniOku,
  type KapanisOkumaSonucu,
} from "@/lib/sprint-kapanis-oku";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Kapanmış sprint sonucu ekranının verisi (T-45.2). Hepsi kullanıcının
// oturumuyla, RLS altında okunur; service_role yok, kişisel veri yok:
//   - program, sprintler ve ekip adları: ortak.iterations, ortak.sprints,
//     ortak.squads
//   - seçili sprintin başlangıç planı (T-41.1) ve kapanış kaydı (T-45.1)
//   - sonraki sprintin plan ve kapanış kaydı (devir için)
//   - kartların etiketleri: izleme.task_tags (epic, T-42.3). Geçmiş sprint
//     olduğu için pasif görevlerin etiketleri de okunur.

type Parametre = string | string[] | undefined;

/** Bir istekte sorulan kart kimliği sayısı; URL kısa kalsın. */
const PARCA = 100;

export type KapanisEkraniVerisi =
  | { durum: "hata" }
  | {
      durum: "tamam";
      program: Program | null;
      kapanmislar: Sprint[];
      sprint: Sprint | null;
      sonraki: Sprint | null;
      ekipAdlari: Map<string, string>;
      /** Sprint seçilmediyse null. */
      kapanis: KapanisOkumaSonucu | null;
      plan: PlanOkumaSonucu | null;
      sonrakiPlan: PlanOkumaSonucu | null;
      sonrakiKapanis: KapanisOkumaSonucu | null;
      etiketler: Map<string, string[]>;
    };

type Istemci = Awaited<ReturnType<typeof sunucuIstemcisi>>;

/** Kayıtlardaki kart kimlikleri (kayıt şekli doğrulanmadan, güvenli okuma). */
function kimlikleriTopla(...kayitlar: unknown[]): string[] {
  const kimlikler = new Set<string>();
  for (const kayit of kayitlar) {
    if (typeof kayit !== "object" || kayit === null) continue;
    const liste =
      (kayit as { epicler?: unknown }).epicler ??
      (kayit as { gorevler?: unknown }).gorevler;
    if (!Array.isArray(liste)) continue;
    for (const k of liste) {
      const id = (k as { id?: unknown }).id;
      if (typeof id === "string") kimlikler.add(id);
    }
  }
  return [...kimlikler];
}

async function etiketleriOku(
  supabase: Istemci,
  kimlikler: readonly string[],
): Promise<Map<string, string[]> | null> {
  const etiketler = new Map<string, string[]>();
  for (let i = 0; i < kimlikler.length; i += PARCA) {
    const { data, error } = await supabase
      .schema("izleme")
      .from("task_tags")
      .select("clickup_task_id, tag")
      .in("clickup_task_id", kimlikler.slice(i, i + PARCA));
    if (error) return null;
    for (const { clickup_task_id, tag } of data) {
      const liste = etiketler.get(clickup_task_id) ?? [];
      liste.push(tag);
      etiketler.set(clickup_task_id, liste);
    }
  }
  return etiketler;
}

const kayit = (s: PlanOkumaSonucu | KapanisOkumaSonucu | null) =>
  s?.durum === "tamam" ? s.kayit : null;

export async function kapanisEkraniVerisiniOku(
  sprintParametresi: Parametre,
): Promise<KapanisEkraniVerisi> {
  const bugun: Gun = istanbulGunu(new Date());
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
  const { kapanmislar, secili } = kapanmisSprintSec(
    sprintler,
    sprintParametresi,
    bugun,
  );
  const sonraki = secili ? sonrakiSprint(sprintler, secili) : null;
  const temel = {
    durum: "tamam" as const,
    program,
    kapanmislar,
    sprint: secili,
    sonraki,
    ekipAdlari: new Map(
      squadlar.data.flatMap((q) =>
        q.app_id === null ? [] : [[q.app_id, q.name] as const],
      ),
    ),
  };
  if (secili === null) {
    return {
      ...temel,
      kapanis: null,
      plan: null,
      sonrakiPlan: null,
      sonrakiKapanis: null,
      etiketler: new Map(),
    };
  }

  const [kapanis, plan, sonrakiPlan, sonrakiKapanis] = await Promise.all([
    sprintKapanisKaydiniOku(secili.id),
    sprintBaslangicPlaniniOku(secili.id),
    sonraki ? sprintBaslangicPlaniniOku(sonraki.id) : Promise.resolve(null),
    sonraki ? sprintKapanisKaydiniOku(sonraki.id) : Promise.resolve(null),
  ]);
  const etiketler = await etiketleriOku(
    supabase,
    kimlikleriTopla(kayit(kapanis), kayit(plan)),
  );
  if (etiketler === null) return { durum: "hata" };
  return { ...temel, kapanis, plan, sonrakiPlan, sonrakiKapanis, etiketler };
}
