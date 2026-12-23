import "server-only";

import { istanbulGunu } from "@/lib/devam";
import { gunlukKatiliminiOku } from "@/lib/supabase/gunluk-katilim-deposu";
import {
  PROGRAM_EKIBI_KOLONLARI,
  programEkipleri,
  programUyelikleri,
} from "@/lib/program-ekipleri";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { devamla } from "@/lib/devam-sayilari";
import { haftalikDevam } from "@/lib/haftalik-devam";
import { sprintBazliDevam, type SprintDevamGirdisi } from "@/lib/sprint-devam";

import { grafikGirdisiniKur, UYE_ROLU } from "./donusum";

// Haftalık devam grafiğinin verisi (T-30.1).
//
// Ortak Veri kullanıcının oturumuyla (RLS) okunur: program dönemi
// (ortak.iterations), program takvimi (ortak.events), sprint takvimi
// (ortak.sprints, T-34.1), program ekipleri (ortak.squads) ve katılımcı
// üyelikleri (ortak.squad_members). Katılım Dijital Günlük'ten gunlukKatiliminiOku() ile
// okunur (T-1.1, K4). Görünüm dev'de yokken (divizyon-veri#135), izin yoksa
// ya da okuma başarısızsa veri yok sayılır (null); ekran bunu söyler.
// Grafiğe yalnızca haftalık toplam oranlar gider.

/** Veri okunamazsa null. */
export async function grafikVerisiniOku(): Promise<SprintDevamGirdisi | null> {
  const bugun = istanbulGunu(new Date());
  const ortak = (await sunucuIstemcisi()).schema("ortak");

  const [programlar, olaylar, sprintler, ekipler, uyelikler, katilim] =
    await Promise.all([
      ortak.from("iterations").select("id, starts_on, ends_on"),
      ortak.from("events").select("id, iteration_id, starts_at"),
      ortak
        .from("sprints")
        .select("id, name, iteration_id, starts_on, ends_on"),
      ortak.from("squads").select(PROGRAM_EKIBI_KOLONLARI),
      ortak
        .from("squad_members")
        .select("squad_id, user_id, member_role, joined_on, left_on")
        .eq("member_role", UYE_ROLU),
      gunlukKatiliminiOku(),
    ]);
  if (
    programlar.error ||
    olaylar.error ||
    sprintler.error ||
    ekipler.error ||
    uyelikler.error ||
    katilim.durum !== "tamam"
  ) {
    return null;
  }

  const girdi = grafikGirdisiniKur(
    {
      programlar: programlar.data,
      olaylar: olaylar.data,
      sprintler: sprintler.data,
      // Program ekibinde olmayan kişi (ör. test ekipleri) orana girmez.
      uyelikler: programUyelikleri(
        uyelikler.data,
        programEkipleri(ekipler.data),
      ),
    },
    {
      etkinlikler: katilim.etkinlikler,
      kayitlar: [],
      sayilar: katilim.sayilar,
    },
    bugun,
  );
  // Ekranların iki görünümünün sayıları tek okumada (lib/devam-sayilari.ts).
  if (girdi)
    await devamla(girdi, () => [haftalikDevam(girdi), sprintBazliDevam(girdi)]);
  return girdi;
}
