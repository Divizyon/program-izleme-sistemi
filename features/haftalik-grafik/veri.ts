import "server-only";

import { istanbulGunu } from "@/lib/devam";
import type { HaftalikDevamGirdisi } from "@/lib/haftalik-devam";
import { gunlukKatiliminiOku } from "@/lib/supabase/gunluk-katilim-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import { grafikGirdisiniKur, UYE_ROLU } from "./donusum";

// Haftalık devam grafiğinin verisi (T-30.1).
//
// Ortak Veri kullanıcının oturumuyla (RLS) okunur: program dönemi
// (ortak.iterations), program takvimi (ortak.events) ve katılımcı üyelikleri
// (ortak.squad_members). Katılım Dijital Günlük'ten gunlukKatiliminiOku() ile
// okunur (T-1.1, K4). Görünüm dev'de yokken (divizyon-veri#135), izin yoksa
// ya da okuma başarısızsa veri yok sayılır (null); ekran bunu söyler.
// Grafiğe yalnızca haftalık toplam oranlar gider.

/** Veri okunamazsa null. */
export async function grafikVerisiniOku(): Promise<HaftalikDevamGirdisi | null> {
  const bugun = istanbulGunu(new Date());
  const ortak = (await sunucuIstemcisi()).schema("ortak");

  const [programlar, olaylar, uyelikler, katilim] = await Promise.all([
    ortak.from("iterations").select("id, starts_on, ends_on"),
    ortak.from("events").select("id, iteration_id, starts_at"),
    ortak
      .from("squad_members")
      .select("user_id, member_role, joined_on, left_on")
      .eq("member_role", UYE_ROLU),
    gunlukKatiliminiOku(),
  ]);
  if (
    programlar.error ||
    olaylar.error ||
    uyelikler.error ||
    katilim.durum !== "tamam"
  ) {
    return null;
  }

  return grafikGirdisiniKur(
    {
      programlar: programlar.data,
      olaylar: olaylar.data,
      uyelikler: uyelikler.data,
    },
    { etkinlikler: katilim.etkinlikler, kayitlar: katilim.kayitlar },
    bugun,
  );
}
