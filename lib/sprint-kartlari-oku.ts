import "server-only";

import type { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Bir sprintin bugünkü epic kartları (T-44.2): ilk planla karşılaştırıp
// sonradan eklenen ve kapsamdan çıkarılan kartı bulmak için.
// Sprint üyeliği plan kaydıyla (T-41.1) aynı kuraldır, böylece iki küme aynı
// ölçüyle karşılaştırılır:
//   - kart aktif (izleme.tasks.is_active),
//   - üst görevi yok (epicMi, T-53.0),
//   - kartın sprint listesi bu sprinte eşli
//     (izleme.tasks.sprint_list_id → izleme.clickup_lists.sprint_id, T-16.2).
// tasks.sprint_id kullanılmaz: T-0.8'de liste yoksa teslim tarihinden
// türetiliyor; tarihi sprinte kayan kart "sonradan eklendi" görünürdü.
// Kullanıcının oturumuyla, RLS altında okunur; service_role kullanılmaz.
// Kişisel veri yok.

type Istemci = Awaited<ReturnType<typeof sunucuIstemcisi>>;

/** Bir sayfada okunan satır sayısı. */
const SAYFA = 1000;
/** Bir istekte sorulan kart kimliği sayısı; URL kısa kalsın. */
const PARCA = 100;

export interface SprintKarti {
  id: string;
  ad: string;
  ekip: string | null;
  /** Bugünkü bitiş günü (tasks.due_date); yoksa null. */
  guncelTarih: string | null;
}

export interface SprintKartlari {
  kartlar: SprintKarti[];
  /** Kart → bugünkü etiketler (izleme.task_tags). */
  etiketler: Map<string, string[]>;
}

/** Okuma hatasında null. */
export async function sprintKartlariniOku(
  supabase: Istemci,
  sprintId: number,
): Promise<SprintKartlari | null> {
  const izleme = supabase.schema("izleme");

  const listeler = await izleme
    .from("clickup_lists")
    .select("list_id")
    .eq("sprint_id", sprintId);
  if (listeler.error) return null;
  const listeIdleri = listeler.data.map((l) => l.list_id);
  if (listeIdleri.length === 0) return { kartlar: [], etiketler: new Map() };

  const kartlar: SprintKarti[] = [];
  for (let bas = 0; ; bas += SAYFA) {
    const sayfa = await izleme
      .from("tasks")
      .select("source_record_id, name, team, due_date")
      .eq("is_active", true)
      .is("parent_task_id", null)
      .in("sprint_list_id", listeIdleri)
      .order("source_record_id")
      .range(bas, bas + SAYFA - 1);
    if (sayfa.error) return null;
    for (const k of sayfa.data) {
      kartlar.push({
        id: k.source_record_id,
        ad: k.name,
        ekip: k.team,
        guncelTarih: k.due_date,
      });
    }
    if (sayfa.data.length < SAYFA) break;
  }

  const etiketler = new Map<string, string[]>();
  const kimlikler = kartlar.map((k) => k.id);
  for (let i = 0; i < kimlikler.length; i += PARCA) {
    const satirlar = await izleme
      .from("task_tags")
      .select("clickup_task_id, tag")
      .in("clickup_task_id", kimlikler.slice(i, i + PARCA));
    if (satirlar.error) return null;
    for (const { clickup_task_id, tag } of satirlar.data) {
      const liste = etiketler.get(clickup_task_id) ?? [];
      liste.push(tag);
      etiketler.set(clickup_task_id, liste);
    }
  }

  return { kartlar, etiketler };
}
