import "server-only";

import { istanbulGunu } from "@/lib/devam";
import type { GirdiSayisi } from "@/lib/gunluk-aktiflik";
import { okumaHatasiniKaydet } from "@/lib/gunluk-katilim";
import {
  gunlukAktiflikBagimliliklari,
  gunlukAktifliginiGetir,
  kisiGirdileriniOku,
} from "@/lib/supabase/gunluk-aktiflik-deposu";
import {
  gunlukKatiliminiOku,
  kisiKatilimlariniOku,
} from "@/lib/supabase/gunluk-katilim-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import {
  etkinlikDetayiniKur,
  type DetayKatilimi,
  type DetayVerisi,
} from "./etkinlikler";

// Katılımcının etkinlik bazlı katılım detayının verisi (T-22.1).
//
// Ortak Veri kullanıcının oturumuyla (RLS) okunur: ortak.iterations,
// ortak.events (ad ve zamanla), bu katılımcının ortak.squad_members
// üyelikleri, ortak.squads, ortak.users. Katılım Dijital Günlük'ten,
// tek giriş noktası gunlukKatiliminiOku() ile okunur (T-1.1, K4: izin
// kontrolü, service_role, doğrulama, eşleştirme ve aktarım log'u orada).
// Ekrana yalnızca bu katılımcının satırları gider.

/** Ekip üyeliğinde katılımcıyı gösteren rol (katılım listesiyle aynı). */
const UYE_ROLU = "uye";

/** Görünüm yokken: gerçekleşmiş etkinlik yok, gelecek etkinlikler görünür. */
const BOS_KATILIM: DetayKatilimi = { etkinlikler: [], kayitlar: [] };

function hata(asama: string, sebep: unknown): DetayVerisi {
  okumaHatasiniKaydet(`katilimci-detayi/${asama}`, sebep);
  return { durum: "hata" };
}

export async function detayVerisiniOku(
  katilimciId: string,
): Promise<DetayVerisi> {
  const bugun = istanbulGunu(new Date());
  const ortak = (await sunucuIstemcisi()).schema("ortak");

  const [programlar, olaylar, squadlar, uyelikler, kullanici, katilim] =
    await Promise.all([
      ortak.from("iterations").select("id, name, starts_on, ends_on"),
      ortak.from("events").select("id, iteration_id, starts_at, title"),
      ortak.from("squads").select("id, name"),
      ortak
        .from("squad_members")
        .select("squad_id, joined_on, left_on")
        .eq("user_id", katilimciId)
        .eq("member_role", UYE_ROLU),
      ortak
        .from("users")
        .select("name, surname, is_active")
        .eq("id", katilimciId)
        .maybeSingle(),
      gunlukKatiliminiOku(),
    ]);
  if (
    programlar.error ||
    olaylar.error ||
    squadlar.error ||
    uyelikler.error ||
    kullanici.error
  ) {
    return hata(
      "ortak",
      programlar.error ??
        olaylar.error ??
        squadlar.error ??
        uyelikler.error ??
        kullanici.error,
    );
  }

  // Günlük okumasının hatası gunlukKatiliminiOku içinde log'a yazıldı.
  if (katilim.durum === "hata") return { durum: "hata" };
  if (katilim.durum === "yetkisiz") return { durum: "yetkisiz" };
  // Kişinin kendi kayıtları; izin gunlukKatiliminiOku'da denetlendi.
  let gunluk: DetayKatilimi = BOS_KATILIM;
  if (katilim.durum === "tamam") {
    try {
      gunluk = {
        etkinlikler: katilim.etkinlikler,
        kayitlar: await kisiKatilimlariniOku(katilimciId),
      };
    } catch (e) {
      return hata("gunluk", e);
    }
  }

  const sonuc = etkinlikDetayiniKur(
    katilimciId,
    {
      programlar: programlar.data,
      olaylar: olaylar.data,
      squadlar: squadlar.data,
      uyelikler: uyelikler.data,
      kullanici: kullanici.data,
    },
    gunluk,
    bugun,
  );
  if (sonuc.durum !== "tamam") return { durum: sonuc.durum };
  return {
    durum: katilim.durum === "tamam" ? "tamam" : "gorunum_yok",
    detay: sonuc.detay,
  };
}

/**
 * Katılımcının Dijital Günlük girdi sayıları (E4-T02). T-2.2/T-2.4
 * okumasından gelir (izin, service_role ile görünüm, log orada); ekrana
 * yalnızca bu katılımcının gün ve girdi sayıları gider, saat ve içerik yok.
 */
export type AktiflikDetayVerisi =
  | {
      durum: "tamam";
      programGunleri: string[];
      bugun: string;
      girdiler: GirdiSayisi[];
    }
  | { durum: "yetkisiz" }
  | { durum: "gorunum_yok" }
  | { durum: "hata" };

export async function aktiflikDetayiniOku(
  katilimciId: string,
): Promise<AktiflikDetayVerisi> {
  const sonuc = await gunlukAktifliginiGetir();
  if (sonuc.durum !== "tamam") return { durum: sonuc.durum };
  // Kişi düzeyi: yetkisiz rolde aktiflik kişileri boştur, girdi de okunmaz.
  let girdiler: GirdiSayisi[] = [];
  if (await gunlukAktiflikBagimliliklari.kisiGorebilir()) {
    try {
      girdiler = await kisiGirdileriniOku(
        katilimciId,
        sonuc.programGunleri,
        sonuc.bugun,
      );
    } catch (e) {
      okumaHatasiniKaydet("katilimci-detayi/girdiler", e);
      return { durum: "hata" };
    }
  }
  return {
    durum: "tamam",
    programGunleri: sonuc.programGunleri,
    bugun: sonuc.bugun,
    girdiler,
  };
}
