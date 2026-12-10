import "server-only";

import type { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Bir sprintin bugünkü epic kartları (T-44.2): ilk planla karşılaştırıp
// sonradan eklenen ve kapsamdan çıkarılan kartı bulmak için.
// Sprint üyeliği plan kaydıyla (T-41.1) aynı kuraldır, böylece iki küme aynı
// ölçüyle karşılaştırılır:
//   - kart aktif (izleme.tasks.is_active),
//   - üst görevi yok (epicMi, T-53.0),
//   - kartın ortak sprinti bu sprint (izleme.tasks.sprint_id, T-0.8).
// Plan kaydı (divizyon-veri 20261211045200) kartları
// coalesce(clickup_lists.sprint_id, tasks.sprint_id) ile seçer; tasks.sprint_id
// zaten önce eşli sprint listesinden, yoksa teslim tarihinden çözülür. Yalnız
// sprint listesine bakmak dev'de neredeyse her plan kartını "kapsamdan
// çıkarıldı" gösterirdi (eşli sprint listesi olan kart çok az).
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
  /** ClickUp durumu (tasks.status_name); "Ek kapsamdan teslim" için. */
  durum: string | null;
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

  const kartlar: SprintKarti[] = [];
  for (let bas = 0; ; bas += SAYFA) {
    const sayfa = await izleme
      .from("tasks")
      .select("source_record_id, name, team, due_date, status_name")
      .eq("is_active", true)
      .is("parent_task_id", null)
      .eq("sprint_id", sprintId)
      .order("source_record_id")
      .range(bas, bas + SAYFA - 1);
    if (sayfa.error) return null;
    for (const k of sayfa.data) {
      kartlar.push({
        id: k.source_record_id,
        ad: k.name,
        ekip: k.team,
        guncelTarih: k.due_date,
        durum: k.status_name,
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
