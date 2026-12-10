import "server-only";

import type { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import type { EpicGuncelDurumu } from "@/lib/teslim-etiketi";

// Plan kaydındaki kartların bugünkü etiketleri ve durumu. Başlangıç planı
// (T-41.2 · T-42.1) ve plan / gerçekleşme özeti (T-40.1) ekranları kullanır.
// Kullanıcının oturumuyla, RLS altında okunur; service_role kullanılmaz:
//   - etiketler: izleme.task_tags (epic, T-42.3)
//   - durum, kapanış ve bugünkü bitiş günü: izleme.tasks
// Yalnızca aktif görevler: ClickUp'ta silinen kartın durumu ve etiketi
// dönmez (kapalı sayılmaz). Kişisel veri yok.

type Istemci = Awaited<ReturnType<typeof sunucuIstemcisi>>;

/** Bir istekte sorulan kart kimliği sayısı; URL kısa kalsın. */
const PARCA = 100;

export interface PlanKartBilgileri {
  etiketler: Map<string, string[]>;
  guncelDurumlar: Map<string, EpicGuncelDurumu>;
  /** Aktif kartların bugünkü bitiş günü (tasks.due_date); yoksa null (T-44.1). */
  guncelTarihler: Map<string, string | null>;
}

/** Okuma hatasında null. */
export async function planKartBilgileriniOku(
  supabase: Istemci,
  kimlikler: readonly string[],
): Promise<PlanKartBilgileri | null> {
  const etiketler = new Map<string, string[]>();
  const guncelDurumlar = new Map<string, EpicGuncelDurumu>();
  const guncelTarihler = new Map<string, string | null>();
  for (let i = 0; i < kimlikler.length; i += PARCA) {
    const parca = kimlikler.slice(i, i + PARCA);
    const izleme = supabase.schema("izleme");
    const [gorevler, etiketSatirlari] = await Promise.all([
      izleme
        .from("tasks")
        .select("source_record_id, status_name, clickup_closed_at, due_date")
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
      guncelTarihler.set(g.source_record_id, g.due_date);
    }
    // Pasif görevlerin etiket satırları tabloda kalıyor; yalnızca aktifler.
    for (const { clickup_task_id, tag } of etiketSatirlari.data) {
      if (!aktif.has(clickup_task_id)) continue;
      const liste = etiketler.get(clickup_task_id) ?? [];
      liste.push(tag);
      etiketler.set(clickup_task_id, liste);
    }
  }
  return { etiketler, guncelDurumlar, guncelTarihler };
}
