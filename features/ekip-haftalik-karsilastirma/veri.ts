import "server-only";

import {
  PROGRAM_EKIBI_KOLONLARI,
  programEkipleri,
  programUyelikleri,
} from "@/lib/program-ekipleri";

import { istanbulGunu } from "@/lib/devam";
import { devamla } from "@/lib/devam-sayilari";
import {
  ekipHaftalikDevam,
  type EkipHaftalikGirdisi,
} from "@/lib/ekip-haftalik-devam";
import { gunlukKatiliminiOku } from "@/lib/supabase/gunluk-katilim-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import { karsilastirmaGirdisiniKur, UYE_ROLU } from "./donusum";

// Ekiplerin haftalık devam karşılaştırmasının verisi (T-32.1).
//
// Ortak Veri kullanıcının oturumuyla (RLS) okunur: program dönemi
// (ortak.iterations), program takvimi (ortak.events), ekipler (ortak.squads)
// ve katılımcı üyelikleri (ortak.squad_members). Katılım Dijital Günlük'ten
// gunlukKatiliminiOku() ile okunur (T-1.1, K4). İzin yoksa ya da okuma
// başarısızsa veri yok sayılır (null); ekran bunu söyler. Ekrana yalnızca
// ekiplerin haftalık oranları gider; kişi düzeyindeki veri sunucuda kalır.

/** Veri okunamazsa null. */
export async function karsilastirmaVerisiniOku(): Promise<EkipHaftalikGirdisi | null> {
  const bugun = istanbulGunu(new Date());
  const ortak = (await sunucuIstemcisi()).schema("ortak");

  const [programlar, olaylar, ekipler, uyelikler, katilim, sprintler] =
    await Promise.all([
      ortak.from("iterations").select("id, name, starts_on, ends_on"),
      ortak.from("events").select("id, iteration_id, starts_at"),
      ortak.from("squads").select(PROGRAM_EKIBI_KOLONLARI),
      ortak
        .from("squad_members")
        .select("squad_id, user_id, member_role, joined_on, left_on")
        .eq("member_role", UYE_ROLU),
      gunlukKatiliminiOku(),
      ortak.from("sprints").select("name, iteration_id, starts_on, ends_on"),
    ]);
  if (
    programlar.error ||
    olaylar.error ||
    ekipler.error ||
    uyelikler.error ||
    katilim.durum !== "tamam"
  ) {
    return null;
  }

  const girdi = karsilastirmaGirdisiniKur(
    {
      programlar: programlar.data,
      olaylar: olaylar.data,
      ekipler: programEkipleri(ekipler.data),
      // Sprint okunamazsa sprint görünümü boş kalır, haftalık çalışır.
      sprintler: sprintler.error ? [] : sprintler.data,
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
  // Ekranların sayıları tek okumada (lib/devam-sayilari.ts).
  if (girdi) await devamla(girdi, () => ekipHaftalikDevam(girdi));
  return girdi;
}
