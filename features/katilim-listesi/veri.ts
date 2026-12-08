import "server-only";

import { istanbulGunu } from "@/lib/devam";
import { gunlukKatiliminiOku } from "@/lib/supabase/gunluk-katilim-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import { listeGirdisiniKur, UYE_ROLU } from "./donusum";
import type { ListeGirdisi } from "./liste";

// Katılımcı devam listesinin verisi (T-21.1).
//
// Ortak Veri kullanıcının oturumuyla (RLS) okunur:
//   - program: ortak.iterations (bugünü kapsayan dönem)
//   - program takvimi: ortak.events (program günleri ve sayılan etkinlikler)
//   - sprintler: ortak.sprints (Aktif Sprint kısayolu, T-37.1)
//   - ekipler ve üyelikler: ortak.squads, ortak.squad_members (rol, joined_on)
//   - ad ve hesap durumu: ortak.users
//
// Katılım Program İzleme'de tutulmaz (PO, 6 Aralık): Dijital Günlük'ün
// gunluk.pizle_gunluk_katilim_v1 görünümünden, tek giriş noktası
// gunlukKatiliminiOku() ile okunur (T-1.1, K4: izin kontrolü, service_role,
// doğrulama, eşleştirme, aktarım log'u orada). Görünüm dev'de yokken
// (divizyon-veri#135), izin yoksa ya da okuma başarısızsa veri yok sayılır
// (null); ekran bunu söyler ve erişim kaydı yazılmaz.

/** Bir istekte sorulan kimlik sayısı. */
const PARCA = 100;

/** Veri okunamazsa null. */
export async function listeVerisiniOku(): Promise<ListeGirdisi | null> {
  const bugun = istanbulGunu(new Date());
  const ortak = (await sunucuIstemcisi()).schema("ortak");

  const [programlar, sprintler, olaylar, squadlar, uyelikler, katilim] =
    await Promise.all([
      ortak.from("iterations").select("id, name, starts_on, ends_on"),
      ortak.from("sprints").select("iteration_id, starts_on, ends_on"),
      ortak.from("events").select("id, iteration_id, starts_at"),
      ortak.from("squads").select("id, name"),
      ortak
        .from("squad_members")
        .select("squad_id, user_id, member_role, joined_on, left_on")
        .eq("member_role", UYE_ROLU),
      gunlukKatiliminiOku(),
    ]);
  if (
    programlar.error ||
    sprintler.error ||
    olaylar.error ||
    squadlar.error ||
    uyelikler.error ||
    katilim.durum !== "tamam"
  ) {
    return null;
  }

  // Kimlikler parça parça sorulur; URL kısa kalsın.
  const kimlikler = [...new Set(uyelikler.data.map((u) => u.user_id))];
  const kullanicilar: {
    id: string;
    name: string;
    surname: string;
    is_active: boolean;
  }[] = [];
  for (let i = 0; i < kimlikler.length; i += PARCA) {
    const { data, error } = await ortak
      .from("users")
      .select("id, name, surname, is_active")
      .in("id", kimlikler.slice(i, i + PARCA));
    if (error) return null;
    kullanicilar.push(...data);
  }

  return listeGirdisiniKur(
    {
      programlar: programlar.data,
      sprintler: sprintler.data,
      olaylar: olaylar.data,
      squadlar: squadlar.data,
      uyelikler: uyelikler.data,
      kullanicilar,
    },
    { etkinlikler: katilim.etkinlikler, kayitlar: katilim.kayitlar },
    bugun,
  );
}
