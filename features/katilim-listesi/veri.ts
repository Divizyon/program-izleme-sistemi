import "server-only";

import {
  PROGRAM_EKIBI_KOLONLARI,
  programEkipleri,
  programUyelikleri,
} from "@/lib/program-ekipleri";

import { AVATAR_BUCKET, AVATAR_IMZA_SURESI_SN } from "@/lib/avatar";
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

/**
 * Profil fotoğraflarının imzalı adresleri (kullanıcının oturumuyla; "avatars:
 * oturum açan okur"). Adres alınamazsa o kişide baş harfler görünür; ekran
 * açılır.
 */
async function fotografAdresleri(
  kullanicilar: readonly { id: string; avatar_url: string | null }[],
): Promise<Record<string, string>> {
  const yollar = kullanicilar.flatMap((k) =>
    k.avatar_url ? [{ id: k.id, yol: k.avatar_url }] : [],
  );
  if (yollar.length === 0) return {};
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .createSignedUrls(
      yollar.map((y) => y.yol),
      AVATAR_IMZA_SURESI_SN,
    );
  if (error || !data) return {};
  const sonuc: Record<string, string> = {};
  for (const [i, imza] of data.entries()) {
    if (imza.signedUrl) sonuc[yollar[i].id] = imza.signedUrl;
  }
  return sonuc;
}

export async function listeVerisiniOku(): Promise<ListeVerisi> {
  const bugun = istanbulGunu(new Date());
  const ortak = (await sunucuIstemcisi()).schema("ortak");

  /** Kişi adları; kimlikler parça parça ve paralel sorulur, URL kısa kalsın. */
  const kullanicilariOku = async (tumKimlikler: readonly string[]) => {
    const kimlikler = [...new Set(tumKimlikler)];
    const parcalar: string[][] = [];
    for (let i = 0; i < kimlikler.length; i += PARCA)
      parcalar.push(kimlikler.slice(i, i + PARCA));
    const sonuclar = await Promise.all(
      parcalar.map((parca) =>
        ortak
          .from("users")
          .select("id, name, surname, is_active, avatar_url")
          .in("id", parca),
      ),
    );
    const kullanicilar: {
      id: string;
      name: string;
      surname: string;
      is_active: boolean;
      avatar_url: string | null;
    }[] = [];
    for (const { data, error } of sonuclar) {
      if (error) return { hata: error as unknown };
      kullanicilar.push(...data);
    }
    return { kullanicilar };
  };

  // Üyelikler gelince kişi adları Günlük okumasını beklemeden okunur
  // (Performans 4): ortak.users, Günlük zincirine eklenen bir dalga olmaz.
  // Promise.resolve sorguyu bir kez çalıştırır; iki yer aynı sonucu bekler.
  const uyelikSozu = Promise.resolve(
    ortak
      .from("squad_members")
      .select("squad_id, user_id, member_role, joined_on, left_on")
      .in("member_role", [UYE_ROLU, MENTOR_ROLU]),
  );
  const kullaniciSozu = uyelikSozu.then((u) =>
    u.error ? null : kullanicilariOku(u.data.map((x) => x.user_id)),
  );

  const [
    programlar,
    olaylar,
    squadlar,
    uyelikler,
    katilim,
    esik,
    kullaniciOkumasi,
    sprintler,
  ] = await Promise.all([
    ortak.from("iterations").select("id, name, starts_on, ends_on"),
    ortak.from("events").select("id, iteration_id, starts_at"),
    ortak.from("squads").select(PROGRAM_EKIBI_KOLONLARI),
    uyelikSozu,
    gunlukKatiliminiOku(),
    kritikEsigiOku(),
    kullaniciSozu,
    // Sprint okunamazsa ekran açılır; sprint katılımı ve sprint trendi boş kalır.
    ortak.from("sprints").select("id, name, iteration_id, starts_on, ends_on"),
  ]);
  if (programlar.error || olaylar.error || squadlar.error || uyelikler.error) {
    return hata(
      "ortak",
      programlar.error ?? olaylar.error ?? squadlar.error ?? uyelikler.error,
    );
  }

  // Günlük okumasının hatası gunlukKatiliminiOku içinde log'a yazıldı.
  if (katilim.durum === "hata") return { durum: "hata" };
  if (katilim.durum === "yetkisiz") return { durum: "yetkisiz" };
  const gunluk: GunlukKatilimi =
    katilim.durum === "tamam"
      ? {
          etkinlikler: katilim.etkinlikler,
          kayitlar: [],
          sayilar: katilim.sayilar,
        }
      : BOS_KATILIM;

  if (kullaniciOkumasi === null) {
    return hata("kullanicilar", new Error("Kişiler okunamadı"));
  }
  if ("hata" in kullaniciOkumasi)
    return hata("kullanicilar", kullaniciOkumasi.hata);
  const { kullanicilar } = kullaniciOkumasi;

  const ekipler = programEkipleri(squadlar.data);
  const uyeler = programUyelikleri(uyelikler.data, ekipler);
  const uyeKimlikleri = new Set(uyeler.map((u) => u.user_id));
  const programKisileri = kullanicilar.filter((k) => uyeKimlikleri.has(k.id));
  const fotograflar = await fotografAdresleri(programKisileri);
  const girdi = listeGirdisiniKur(
    {
      programlar: programlar.data,
      olaylar: olaylar.data,
      squadlar: ekipler,
      uyelikler: uyeler,
      kullanicilar: programKisileri,
      sprintler: sprintler.error ? [] : sprintler.data,
    },
    gunluk,
    bugun,
    fotograflar,
  );
  if (girdi === null) return { durum: "program_yok" };
  return {
    durum: katilim.durum === "tamam" ? "tamam" : "gorunum_yok",
    girdi: { ...girdi, esik },
  };
}
