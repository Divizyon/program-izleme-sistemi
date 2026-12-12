import "server-only";

import type { MarketplaceOkumaSonucu } from "@/lib/marketplace-urunleri";
import { marketplaceUrunleriniGetir } from "@/lib/supabase/marketplace-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import { urunSatiri, type SprintBilgisi, type UrunSatiri } from "./urunler";

// Üretim görünümü ürün listesinin verisi (E4-T04).
//
// Ürünler T-4.3/T-4.4/T-4.6'nın tek giriş noktasından
// (marketplaceUrunleriniGetir: izin, doğrulama, eşleştirme, kişi verisi
// süzme, import_log). Sprint adları ve ekip üyelerinin adları Ortak Veri'den
// (ortak.sprints, ortak.users) kullanıcının oturumuyla (RLS). Tarayıcıya
// üye kimlikleri gitmez; yalnızca adlar ve "Eşleşmedi" gider.

/** Bir istekte sorulan kimlik sayısı; URL kısa kalsın. */
const PARCA = 100;

export type UretimUrunleriVerisi =
  | { durum: "yetkisiz" }
  | { durum: "gorunum_yok" }
  | { durum: "hata" }
  | {
      durum: "tamam";
      urunler: UrunSatiri[];
      sprintler: SprintBilgisi[];
      /**
       * Ekrana adı giden, ortak listede eşleşmiş üyeler (kişi düzeyi; tarayıcıya
       * gitmez). Erişim kaydı bunlar için yazılır.
       */
      gosterilenUyeler: string[];
    };

async function sprintleriOku(): Promise<SprintBilgisi[] | null> {
  const { data, error } = await (
    await sunucuIstemcisi()
  )
    .schema("ortak")
    .from("sprints")
    .select("id, name, starts_on, ends_on");
  if (error) {
    console.error(`ortak.sprints okunamadı: ${error.message}`);
    return null;
  }
  return data.map((s) => ({
    id: String(s.id),
    ad: s.name,
    baslangic: s.starts_on,
    bitis: s.ends_on,
  }));
}

async function adlariOku(
  kimlikler: readonly string[],
): Promise<Map<string, string> | null> {
  const ortak = (await sunucuIstemcisi()).schema("ortak");
  const adlar = new Map<string, string>();
  for (let i = 0; i < kimlikler.length; i += PARCA) {
    const { data, error } = await ortak
      .from("users")
      .select("id, name, surname")
      .in("id", kimlikler.slice(i, i + PARCA));
    if (error) {
      console.error(`ortak.users okunamadı: ${error.message}`);
      return null;
    }
    for (const k of data) adlar.set(k.id, `${k.name} ${k.surname}`.trim());
  }
  return adlar;
}

export async function uretimUrunleriniOku(): Promise<UretimUrunleriVerisi> {
  let sonuc: MarketplaceOkumaSonucu;
  try {
    sonuc = await marketplaceUrunleriniGetir();
  } catch (hata) {
    console.error(hata);
    return { durum: "hata" };
  }
  if (sonuc.durum === "yetkisiz") return { durum: "yetkisiz" };
  if (sonuc.durum === "gorunum_yok") return { durum: "gorunum_yok" };
  if (sonuc.durum === "hata") return { durum: "hata" };

  const kimlikler = [...new Set(sonuc.urunler.flatMap((u) => u.uyeKimlikleri))];
  const [sprintler, adlar] = await Promise.all([
    sprintleriOku(),
    adlariOku(kimlikler),
  ]);
  if (sprintler === null || adlar === null) return { durum: "hata" };

  const harita = new Map(sprintler.map((s) => [s.id, s]));
  return {
    durum: "tamam",
    urunler: sonuc.urunler.map((u) => urunSatiri(u, harita, adlar)),
    sprintler,
    gosterilenUyeler: kimlikler,
  };
}
