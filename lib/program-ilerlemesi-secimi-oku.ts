import "server-only";

import { istanbulGunu } from "@/lib/devam";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import type { ProgramIlerlemesiGirdisi } from "@/lib/program-ilerlemesi-secimi";

// Program İlerlemesi'nin verisi (E6-T01). Hepsi Ortak Veri'den, kullanıcının
// oturumuyla (RLS) okunur; service_role kullanılmaz:
//   - program dönemleri: ortak.iterations
//   - sprintler: ortak.sprints
//   - ekipler: ortak.squads
//   - katılımcı üyelikleri: ortak.squad_members ("uye" rolü; mentor sayılmaz)
// Ekrana yalnızca ekip adları gider; üyelikler sunucuda kalır.

/** Ekip üyeliğinde katılımcıyı gösteren rol (ortak.squad_members.member_role). */
const UYE_ROLU = "uye";

/** Veri okunamazsa null; ekran bunu söyler. */
export async function programIlerlemesiVerisiniOku(): Promise<ProgramIlerlemesiGirdisi | null> {
  const bugun = istanbulGunu(new Date());
  const ortak = (await sunucuIstemcisi()).schema("ortak");

  const [programlar, sprintler, ekipler, uyelikler] = await Promise.all([
    ortak.from("iterations").select("id, name, starts_on, ends_on"),
    ortak.from("sprints").select("id, iteration_id, name, starts_on, ends_on"),
    ortak.from("squads").select("id, app_id, name"),
    ortak
      .from("squad_members")
      .select("squad_id, joined_on, left_on")
      .eq("member_role", UYE_ROLU),
  ]);
  if (programlar.error || sprintler.error || ekipler.error || uyelikler.error) {
    return null;
  }

  return {
    programlar: programlar.data,
    sprintler: sprintler.data.map((s) => ({
      id: s.id,
      programId: s.iteration_id,
      ad: s.name,
      baslangic: s.starts_on,
      bitis: s.ends_on,
    })),
    ekipler: ekipler.data.map((e) => ({
      id: e.id,
      uygulama: e.app_id,
      ad: e.name,
    })),
    uyelikler: uyelikler.data.map((u) => ({
      ekipId: u.squad_id,
      giris: u.joined_on,
      cikis: u.left_on,
    })),
    bugun,
  };
}
