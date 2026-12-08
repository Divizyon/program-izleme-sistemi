import "server-only";

import { sayfaliOku } from "@/lib/sayfali-oku";
import { kapanisSatirlarindanKayit } from "@/lib/sprint-kapanis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Sprint kapanış kaydının okunması (T-45.1 · T-45.2).
//
// Kayıt divizyon-veri'de iki tabloda: izleme.sprint_closures (sprint başına
// bir satır) ve izleme.sprint_closure_tasks (kapanış anındaki görevler). İkisi
// de kullanıcının oturumuyla okunur; yetkiyi RLS verir (direktor read).
// service_role gerekmez. Kişisel veri yok.
//
// Dönen kayıt doğrulanmamıştır: ekran kapanisGorunumu() ile doğrular (bozuk
// kayıt sessizce gösterilmez).

/** Tablo henüz yoksa PostgREST'in döndüğü kodlar. */
const TABLO_YOK_KODLARI = new Set(["PGRST205", "PGRST106", "42P01"]);

export type KapanisOkumaSonucu =
  | { durum: "tamam"; kayit: unknown }
  | { durum: "tablo_yok" }
  | { durum: "hata"; mesaj: string };

/** Bir sprintin kapanış kaydı. Kayıt yoksa kayit null. */
export async function sprintKapanisKaydiniOku(
  sprintId: number,
): Promise<KapanisOkumaSonucu> {
  const sema = (await sunucuIstemcisi()).schema("izleme");

  const kapanis = await sema
    .from("sprint_closures")
    .select("sprint_id, sprint_starts_on, sprint_ends_on, closed_at")
    .eq("sprint_id", sprintId)
    .maybeSingle();
  if (kapanis.error) {
    if (TABLO_YOK_KODLARI.has(kapanis.error.code))
      return { durum: "tablo_yok" };
    return { durum: "hata", mesaj: kapanis.error.message };
  }
  if (kapanis.data === null) return { durum: "tamam", kayit: null };

  const gorevler = await sayfaliOku((bas, son) =>
    sema
      .from("sprint_closure_tasks")
      .select(
        "sprint_id, clickup_task_id, name, list_id, team, status, start_at, due_at",
      )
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
    kayit: kapanisSatirlarindanKayit(kapanis.data, gorevler.satirlar),
  };
}
