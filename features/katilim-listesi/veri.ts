import "server-only";

import { istanbulGunu } from "@/lib/devam";
import { okumaHatasiniKaydet } from "@/lib/gunluk-katilim";
import { kritikEsigiOku } from "@/lib/kritik-esik-oku";
import { gunlukKatiliminiOku } from "@/lib/supabase/gunluk-katilim-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import {
  listeGirdisiniKur,
  MENTOR_ROLU,
  UYE_ROLU,
  type GunlukKatilimi,
} from "./donusum";
import type { ListeVerisi } from "./liste";

// Katılımcı devam listesinin verisi (T-21.1).
//
// Ortak Veri kullanıcının oturumuyla (RLS) okunur:
//   - program: ortak.iterations (bugünü kapsayan dönem)
//   - program takvimi: ortak.events (program günleri ve sayılan etkinlikler)
//   - sprintler: ortak.sprints (Aktif Sprint kısayolu, T-37.1)
//   - ekipler ve üyelikler: ortak.squads, ortak.squad_members (rol, joined_on);
//     katılımcılar "uye", mentor sütunu için "mentor" rolündekiler (T-27.1)
//   - kritik eşik: izleme.critical_thresholds (kritikEsigiOku, T-25.1)
//   - ad ve hesap durumu: ortak.users
//
// Katılım Program İzleme'de tutulmaz (PO, 6 Aralık): Dijital Günlük'ün
// gunluk.pizle_gunluk_katilim_v1 görünümünden, tek giriş noktası
// gunlukKatiliminiOku() ile okunur (T-1.1, K4: izin kontrolü, service_role,
// doğrulama, eşleştirme, aktarım log'u orada).
//
// Sonuç durumları ekranda ayrı görünür (ListeVerisi, liste.ts): görünüm yoksa
// katılımcılar oranları "—" ile listelenir (ekip özetiyle aynı), izin yoksa
// erişim mesajı, okuma hatasında "okunamadı", program yoksa boş durum mesajı.
// Okuma hataları sunucu log'una yazılır; anahtar ya da kişisel veri yazılmaz.

/** Bir istekte sorulan kimlik sayısı. */
const PARCA = 100;

/** Görünüm yokken kullanılan boş katılım: oranlar "—" görünür. */
const BOS_KATILIM: GunlukKatilimi = { etkinlikler: [], kayitlar: [] };

function hata(asama: string, sebep: unknown): ListeVerisi {
  okumaHatasiniKaydet(`katilimci-listesi/${asama}`, sebep);
  return { durum: "hata" };
}

export async function listeVerisiniOku(): Promise<ListeVerisi> {
  const bugun = istanbulGunu(new Date());
  const ortak = (await sunucuIstemcisi()).schema("ortak");

  const [programlar, sprintler, olaylar, squadlar, uyelikler, katilim, esik] =
    await Promise.all([
      ortak.from("iterations").select("id, name, starts_on, ends_on"),
      ortak.from("sprints").select("iteration_id, starts_on, ends_on"),
      ortak.from("events").select("id, iteration_id, starts_at"),
      ortak.from("squads").select("id, name"),
      ortak
        .from("squad_members")
        .select("squad_id, user_id, member_role, joined_on, left_on")
        .in("member_role", [UYE_ROLU, MENTOR_ROLU]),
      gunlukKatiliminiOku(),
      kritikEsigiOku(),
    ]);
  if (
    programlar.error ||
    sprintler.error ||
    olaylar.error ||
    squadlar.error ||
    uyelikler.error
  ) {
    return hata(
      "ortak",
      programlar.error ??
        sprintler.error ??
        olaylar.error ??
        squadlar.error ??
        uyelikler.error,
    );
  }

  // Günlük okumasının hatası gunlukKatiliminiOku içinde log'a yazıldı.
  if (katilim.durum === "hata") return { durum: "hata" };
  if (katilim.durum === "yetkisiz") return { durum: "yetkisiz" };
  const gunluk: GunlukKatilimi =
    katilim.durum === "tamam"
      ? { etkinlikler: katilim.etkinlikler, kayitlar: katilim.kayitlar }
      : BOS_KATILIM;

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
    if (error) return hata("kullanicilar", error);
    kullanicilar.push(...data);
  }

  const girdi = listeGirdisiniKur(
    {
      programlar: programlar.data,
      sprintler: sprintler.data,
      olaylar: olaylar.data,
      squadlar: squadlar.data,
      uyelikler: uyelikler.data,
      kullanicilar,
    },
    gunluk,
    bugun,
  );
  if (girdi === null) return { durum: "program_yok" };
  return {
    durum: katilim.durum === "tamam" ? "tamam" : "gorunum_yok",
    girdi: { ...girdi, esik },
  };
}
