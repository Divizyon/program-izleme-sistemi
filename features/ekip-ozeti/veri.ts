import "server-only";

import { istanbulGunu } from "@/lib/devam";
import {
  iterasyondanProgram,
  programEtkinlikleri,
  programKapsami,
} from "@/lib/program-secimi";
import {
  PROGRAM_EKIBI_KOLONLARI,
  programEkipleri,
  programUyelikleri,
} from "@/lib/program-ekipleri";
import { gunlukKatiliminiOku } from "@/lib/supabase/gunluk-katilim-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import { devamGirdisiniKur, girdiyiKur, MENTOR_ROLU } from "./donusum";
import type { EkipOzetiGirdisi } from "./ozet";

// Ekip özet tablosunun verisi.
//
// Ekipler, mentorlar ve katılımcılar Ortak Veri'den, kullanıcının oturumuyla
// (RLS) okunur; ayrı bir ekip tablosu tutulmaz:
//   - ekipler: ortak.squads, yalnız program ekipleri (lib/program-ekipleri.ts)
//   - üyelikler (rol, başlangıç, ayrılış): ortak.squad_members
//   - mentor adları: ortak.users
//   - program kapsamı: ortak.iterations ve ortak.events; oranlar programın
//     tamamındaki etkinliklerden (bitişik iterasyon zinciri, T-1.1)
//
// Katılım Program İzleme'de tutulmaz, Dijital Günlük'ten etkinlik bazında
// okunur (PO kararı, 6 Aralık): gunluk.pizle_gunluk_katilim_v1
// (divizyon-veri#135). Görünüm yalnızca service_role'e açık olduğu için bu
// dosya görünümü kendisi okumaz; tek giriş noktası
// lib/supabase/gunluk-katilim-deposu.ts · gunlukKatiliminiOku()'dur (T-1.1,
// K4). Rol kontrolü (getClaims + ortak.has_permission) ve service_role okuması
// orada yapılır. Görünüm henüz yoksa ya da izin yoksa oranlar "—" görünür;
// okuma hata verirse ekran bunu söyler (donusum.ts · devamGirdisiniKur).

/** Veri okunamazsa null; ekran bunu söyler. */
export async function ekipOzetiVerisiniOku(): Promise<EkipOzetiGirdisi | null> {
  const bugun = istanbulGunu(new Date());
  const ortak = (await sunucuIstemcisi()).schema("ortak");

  const [squadlar, uyelikler, programlar, olaylar, katilim] = await Promise.all(
    [
      ortak.from("squads").select(PROGRAM_EKIBI_KOLONLARI),
      ortak
        .from("squad_members")
        .select("squad_id, user_id, member_role, joined_on, left_on"),
      ortak.from("iterations").select("id, name, starts_on, ends_on"),
      ortak.from("events").select("id, iteration_id"),
      gunlukKatiliminiOku(),
    ],
  );
  if (squadlar.error || uyelikler.error || programlar.error || olaylar.error) {
    return null;
  }

  const kapsam = programKapsami(
    programlar.data.map(iterasyondanProgram),
    bugun,
  );
  const devam = devamGirdisiniKur(
    katilim,
    bugun,
    programEtkinlikleri(kapsam, olaylar.data),
  );
  if (devam === null) return null;

  const ekipler = programEkipleri(squadlar.data);
  const ekipUyelikleri = programUyelikleri(uyelikler.data, ekipler);
  const mentorIdleri = [
    ...new Set(
      ekipUyelikleri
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
      squadlar: ekipler,
      uyelikler: ekipUyelikleri,
      kullanicilar: kullanicilar.data,
    },
    devam,
  );
}
