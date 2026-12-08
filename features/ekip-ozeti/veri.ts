import "server-only";

import { istanbulGunu, type EtkinlikDevamGirdisi } from "@/lib/devam";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import { girdiyiKur, MENTOR_ROLU } from "./donusum";
import type { EkipOzetiGirdisi } from "./ozet";

// Ekip özet tablosunun verisi.
//
// Ekipler, mentorlar ve katılımcılar Ortak Veri'den, kullanıcının oturumuyla
// (RLS) okunur; ayrı bir ekip tablosu tutulmaz:
//   - ekipler: ortak.squads
//   - üyelikler (rol, başlangıç, ayrılış): ortak.squad_members
//   - mentor adları: ortak.users
//
// Katılım Program İzleme'de tutulmaz, Dijital Günlük'ten etkinlik bazında
// okunur (PO kararı, 6 Aralık; pizle_gunluk_v1). AGENTS.md'ye göre görünüm
// yalnızca service_role'e açık; sunucuda, server-only bir dosyada okunur ve
// önce rol getUser() + ortak.has_permission ile kontrol edilir. Görünüm dev'de
// henüz yok; bağlama T-1.1 ("Dijital Günlük'ten katılım durumunu oku") ile
// yapılacak. O zamana kadar etkinlik listesi boştur ve oranlar "—" görünür.

async function etkinlikleriOku(bugun: string): Promise<EtkinlikDevamGirdisi> {
  return { etkinlikler: [], kayitlar: [], bugun };
}

/** Veri okunamazsa null; ekran bunu söyler. */
export async function ekipOzetiVerisiniOku(): Promise<EkipOzetiGirdisi | null> {
  const bugun = istanbulGunu(new Date());
  const ortak = (await sunucuIstemcisi()).schema("ortak");

  const [squadlar, uyelikler, devam] = await Promise.all([
    ortak.from("squads").select("id, name"),
    ortak
      .from("squad_members")
      .select("squad_id, user_id, member_role, joined_on, left_on"),
    etkinlikleriOku(bugun),
  ]);
  if (squadlar.error || uyelikler.error) return null;

  const mentorIdleri = [
    ...new Set(
      uyelikler.data
        .filter((u) => u.member_role === MENTOR_ROLU)
        .map((u) => u.user_id),
    ),
  ];
  const kullanicilar =
    mentorIdleri.length > 0
      ? await ortak
          .from("users")
          .select("id, name, surname")
          .in("id", mentorIdleri)
      : { data: [], error: null };
  if (kullanicilar.error) return null;

  return girdiyiKur(
    {
      squadlar: squadlar.data,
      uyelikler: uyelikler.data,
      kullanicilar: kullanicilar.data,
    },
    devam,
  );
}
