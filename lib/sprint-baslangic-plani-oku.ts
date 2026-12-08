import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { sayfaliOku } from "@/lib/sayfali-oku";
import {
  planSatirlarindanKayit,
  type PlanGorevSatiri,
  type PlanSatiri,
} from "@/lib/sprint-baslangic-plani";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Sprint başlangıç planı kaydının okunması (T-41.1 · T-41.2 · T-42.1).
//
// Kayıt divizyon-veri'de iki tabloda: izleme.sprint_start_plans (sprint başına
// bir satır) ve izleme.sprint_start_plan_tasks (kayıttaki epic'ler). İkisi de
// kullanıcının oturumuyla okunur; yetkiyi RLS verir (has_permission, direktor
// read). service_role gerekmez. Kişisel veri yok.
//
// Dönen kayıt doğrulanmamıştır: ekran planGorunumu() / planOzeti() ile
// doğrular (bozuk kayıt sessizce gösterilmez).

/** Tablo henüz yoksa PostgREST'in döndüğü kodlar. */
const TABLO_YOK_KODLARI = new Set(["PGRST205", "PGRST106", "42P01"]);

export type PlanOkumaSonucu =
  | { durum: "tamam"; kayit: unknown }
  | { durum: "tablo_yok" }
  | { durum: "hata"; mesaj: string };

// Tablolar dev'e gelip database.types.ts yeniden üretilene kadar tipsiz
// okunur; satırlar planGorunumu() ile doğrulanır.
async function izleme(): Promise<ReturnType<SupabaseClient["schema"]>> {
  const supabase = await sunucuIstemcisi();
  return (supabase as unknown as SupabaseClient).schema("izleme");
}

/** Bir sprintin başlangıç planı kaydı. Kayıt yoksa kayit null. */
export async function sprintBaslangicPlaniniOku(
  sprintId: number,
): Promise<PlanOkumaSonucu> {
  const sema = await izleme();

  const plan = await sema
    .from("sprint_start_plans")
    .select("sprint_id, recorded_at")
    .eq("sprint_id", sprintId)
    .maybeSingle();
  if (plan.error) {
    if (TABLO_YOK_KODLARI.has(plan.error.code)) return { durum: "tablo_yok" };
    return { durum: "hata", mesaj: plan.error.message };
  }
  if (plan.data === null) return { durum: "tamam", kayit: null };

  const gorevler = await sayfaliOku((bas, son) =>
    sema
      .from("sprint_start_plan_tasks")
      .select("sprint_id, clickup_task_id, name, team, first_due_date")
      .eq("sprint_id", sprintId)
      .order("clickup_task_id", { ascending: true })
      .range(bas, son),
  );
  if (gorevler.hata) {
    if (TABLO_YOK_KODLARI.has(gorevler.hata.code))
      return { durum: "tablo_yok" };
    return { durum: "hata", mesaj: gorevler.hata.message };
  }

  return {
    durum: "tamam",
    kayit: planSatirlarindanKayit(
      plan.data as PlanSatiri,
      gorevler.satirlar as PlanGorevSatiri[],
    ),
  };
}
