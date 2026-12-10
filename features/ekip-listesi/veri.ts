import "server-only";

import { istanbulGunu } from "@/lib/devam";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import { girdiyiKur, type HamVeri } from "./donusum";
import type { EkipListesiGirdisi } from "./liste";

// Ekip listesinin verisi (divizyon-veri). Hepsi kullanıcının oturumuyla, RLS
// altında okunur; service_role kullanılmaz:
//   - programlar: ortak.iterations
//   - ekipler: ortak.squads
//   - sprintler: ortak.sprints
//   - ekibin işi olan sprintler ve kartları: izleme.tasks. Görevin sprinti
//     önce tasks.sprint_id'den (T-0.8: ClickUp sprint listesi, yoksa teslim
//     tarihi), yoksa izleme.clickup_lists.sprint_id'den (sprint_list_id) alınır. Kartların durumu ve bitiş günü
//     ilerleme (Geride / Planında, T-47.1) için kullanılır.
// Okuma izni direktor'de (izleme okuma politikaları).

const SAYFA = 1000;

async function aktifGorevler(
  supabase: Awaited<ReturnType<typeof sunucuIstemcisi>>,
): Promise<HamVeri["gorevler"] | null> {
  const gorevler: HamVeri["gorevler"][number][] = [];
  for (let bas = 0; ; bas += SAYFA) {
    const { data, error } = await supabase
      .schema("izleme")
      .from("tasks")
      .select(
        "source_record_id, name, parent_task_id, status_name, due_date, clickup_closed_at, team, sprint_list_id, sprint_id",
      )
      .eq("is_active", true)
      .not("team", "is", null)
      .or("sprint_id.not.is.null,sprint_list_id.not.is.null")
      .order("source_record_id")
      .range(bas, bas + SAYFA - 1);
    if (error) return null;
    gorevler.push(...data);
    if (data.length < SAYFA) return gorevler;
  }
}

/** Veri okunamazsa null; ekran bunu söyler. */
export async function ekipListesiVerisiniOku(): Promise<EkipListesiGirdisi | null> {
  const simdi = new Date();
  const supabase = await sunucuIstemcisi();
  const ortak = supabase.schema("ortak");

  const [iterasyonlar, squadlar, sprintler, sprintListeleri, gorevler] =
    await Promise.all([
      ortak.from("iterations").select("id, name, starts_on, ends_on"),
      ortak.from("squads").select("app_id, name"),
      ortak
        .from("sprints")
        .select("id, iteration_id, name, starts_on, ends_on"),
      supabase
        .schema("izleme")
        .from("clickup_lists")
        .select("list_id, sprint_id")
        .not("sprint_id", "is", null),
      aktifGorevler(supabase),
    ]);

  if (
    iterasyonlar.error ||
    squadlar.error ||
    sprintler.error ||
    sprintListeleri.error ||
    gorevler === null
  ) {
    return null;
  }

  return girdiyiKur(
    {
      iterasyonlar: iterasyonlar.data,
      squadlar: squadlar.data,
      sprintler: sprintler.data,
      sprintListeleri: sprintListeleri.data,
      gorevler,
    },
    istanbulGunu(simdi),
    simdi,
  );
}

/**
 * Kart detayında gösterilen açıklama (T-54.2): izleme.tasks.description_markdown,
 * yalnızca o kart için ve kullanıcının oturumuyla (RLS). Okunamazsa "hata",
 * açıklama yoksa null.
 */
export async function kartAciklamasiniOku(
  kartId: string,
): Promise<string | null | "hata"> {
  const { data, error } = await (
    await sunucuIstemcisi()
  )
    .schema("izleme")
    .from("tasks")
    .select("description_markdown")
    .eq("source_record_id", kartId)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();
  if (error) return "hata";
  return data?.description_markdown ?? null;
}
