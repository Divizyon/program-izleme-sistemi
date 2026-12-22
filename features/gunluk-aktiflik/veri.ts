import "server-only";

import {
  PROGRAM_EKIBI_KOLONLARI,
  programEkipleri,
  programUyelikleri,
} from "@/lib/program-ekipleri";

import type { OranKatilimcisi } from "@/lib/gunluk-aktiflik-orani";
import { gunlukAktifliginiGetir } from "@/lib/supabase/gunluk-aktiflik-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import type { GorunumGirdisi } from "./gorunum";

// Günlük aktiflik ekranının verisi (E4-T01).
//
// - Kişi ve gün bazındaki aktiflik, program günleri ve bugün T-2.2'nin
//   okumasından gelir (gunlukAktifliginiGetir): izin, service_role ile görünüm,
//   doğrulama, eşleşmeyen kayıt ve log orada. Kayıt içeriği hiç okunmaz.
// - Katılımcılar, ekipler ve üyelikler Ortak Veri'den, kullanıcının oturumuyla
//   (RLS): ortak.users (is_active), ortak.squads, ortak.squad_members ("uye").
// Ekrana yalnızca gün ve ekip sayıları gider; kişi düzeyi veri sunucuda kalır.

/** Ekip üyeliğinde katılımcıyı gösteren rol (ortak.squad_members.member_role). */
const UYE_ROLU = "uye";

export type GunlukAktiflikVerisi =
  | { durum: "tamam"; girdi: GorunumGirdisi }
  | { durum: "yetkisiz" }
  | { durum: "gorunum_yok" }
  | { durum: "hata" };

export async function gunlukAktiflikVerisiniOku(): Promise<GunlukAktiflikVerisi> {
  const ortak = (await sunucuIstemcisi()).schema("ortak");
  const [aktiflik, ekipler, uyelikler, kullanicilar] = await Promise.all([
    gunlukAktifliginiGetir(),
    ortak.from("squads").select(PROGRAM_EKIBI_KOLONLARI),
    ortak
      .from("squad_members")
      .select("squad_id, user_id, member_role, joined_on, left_on")
      .eq("member_role", UYE_ROLU),
    ortak.from("users").select("id, is_active"),
  ]);

  if (aktiflik.durum !== "tamam") {
    return aktiflik.durum === "hata"
      ? { durum: "hata" }
      : { durum: aktiflik.durum };
  }
  if (ekipler.error || uyelikler.error || kullanicilar.error) {
    return { durum: "hata" };
  }

  const katilimcilar = new Map<string, OranKatilimcisi>();
  const etkin = new Map(kullanicilar.data.map((k) => [k.id, k.is_active]));
  const programEkipleriListesi = programEkipleri(ekipler.data);
  for (const u of programUyelikleri(uyelikler.data, programEkipleriListesi)) {
    if (!etkin.has(u.user_id)) continue;
    const k = katilimcilar.get(u.user_id) ?? {
      id: u.user_id,
      etkin: etkin.get(u.user_id)!,
      uyelikler: [],
    };
    katilimcilar.set(u.user_id, {
      ...k,
      uyelikler: [
        ...k.uyelikler,
        { ekipId: String(u.squad_id), giris: u.joined_on, cikis: u.left_on },
      ],
    });
  }

  return {
    durum: "tamam",
    girdi: {
      programGunleri: aktiflik.programGunleri,
      bugun: aktiflik.bugun,
      kisiler: aktiflik.kisiler,
      katilimcilar: [...katilimcilar.values()],
      ekipler: programEkipleriListesi.map((e) => ({
        id: String(e.id),
        ad: e.name,
      })),
    },
  };
}
