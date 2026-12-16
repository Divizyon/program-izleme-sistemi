import "server-only";

import type {
  OlgunlukGecisi,
  OlgunlukOkumaSonucu,
} from "@/lib/marketplace-olgunluk-gecmisi";
import type { MarketplaceOkumaSonucu } from "@/lib/marketplace-urunleri";
import { marketplaceUrunleriniGetir } from "@/lib/supabase/marketplace-deposu";
import { marketplaceOlgunlukGecmisiniGetir } from "@/lib/supabase/marketplace-olgunluk-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { istanbulGunu } from "@/lib/devam";

import { sprintCiktisi, type SprintCiktisiSatiri } from "./sprint-ciktisi";
import {
  olgunlukAdi,
  urunSatiri,
  type SprintBilgisi,
  type UrunSatiri,
} from "./urunler";

// Üretim görünümü ürün listesinin ve sprint bazında ürün çıktısının verisi
// (E4-T04, E4-T05).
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
      /** Sprint bazında ürün çıktısı (E4-T05); kişi verisi taşımaz. */
      sprintCiktisi: SprintCiktisiSatiri[];
      /**
       * Ekrana adı giden, ortak listede eşleşmiş üyeler (kişi düzeyi; tarayıcıya
       * gitmez). Erişim kaydı bunlar için yazılır.
       */
      gosterilenUyeler: string[];
      /**
       * Erişim kaydı yazıldı mı (Performans 7). Kayıt adlarla aynı anda
       * yazılır; false ise ekran ürünleri göstermez (503).
       */
      erisimKaydiYazildi: boolean;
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
  // Parçalar birbirini beklemez (Performans 4).
  const parcalar: string[][] = [];
  for (let i = 0; i < kimlikler.length; i += PARCA)
    parcalar.push(kimlikler.slice(i, i + PARCA));
  const sonuclar = await Promise.all(
    parcalar.map((parca) =>
      ortak.from("users").select("id, name, surname").in("id", parca),
    ),
  );
  for (const { data, error } of sonuclar) {
    if (error) {
      console.error(`ortak.users okunamadı: ${error.message}`);
      return null;
    }
    for (const k of data) adlar.set(k.id, `${k.name} ${k.surname}`.trim());
  }
  return adlar;
}

/**
 * Ürünler. Erişim kaydı (Kural 5) üye kimlikleri belli olunca, sprint ve ad
 * okumalarıyla aynı anda yazılır (Performans 7); sonuç `erisimKaydiYazildi`.
 * Kimlikler Marketplace okumasından önce belli olmadığı için kayıt o okumayı
 * bekler.
 */
export async function uretimUrunleriniOku(
  erisimKaydiYaz: (kimlikler: readonly string[]) => Promise<boolean>,
): Promise<UretimUrunleriVerisi> {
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
  const [sprintler, adlar, erisimKaydiYazildi] = await Promise.all([
    sprintleriOku(),
    adlariOku(kimlikler),
    erisimKaydiYaz(kimlikler),
  ]);
  if (sprintler === null || adlar === null) return { durum: "hata" };

  const harita = new Map(sprintler.map((s) => [s.id, s]));
  return {
    durum: "tamam",
    urunler: sonuc.urunler.map((u) => urunSatiri(u, harita, adlar)),
    sprintler,
    sprintCiktisi: sprintCiktisi(
      sonuc.urunler,
      sprintler,
      istanbulGunu(new Date()),
    ),
    gosterilenUyeler: kimlikler,
    erisimKaydiYazildi,
  };
}

/* ------------------------------------------------------ Ürün detayı (E4-T06) */

export interface UrunDetayi {
  id: string;
  ad: string;
  baglanti: string | null;
  olgunlukAdi: string;
}

export type UrunDetayiVerisi =
  | { durum: "yetkisiz" }
  | { durum: "gorunum_yok" }
  | { durum: "hata" }
  | { durum: "bulunamadi" }
  | {
      durum: "tamam";
      urun: UrunDetayi;
      /** Ürünün geçişleri (T-4.5 okuması); geçmiş okunamadıysa null. */
      gecmis:
        | { durum: "tamam"; gecisler: OlgunlukGecisi[] }
        | { durum: "gorunum_yok" }
        | { durum: "hata" };
    };

/**
 * Ürün detayının verisi: ürün T-4.3 okumasından, olgunluk geçmişi T-4.5
 * okumasından (ikisi de izin kontrolü ve service_role ile, K4). Detayda kişi
 * gösterilmez: ekip üyeleri ve değişikliği yapan kişi okunmaz.
 */
export async function urunDetayiniOku(
  urunId: string,
): Promise<UrunDetayiVerisi> {
  let urunler: MarketplaceOkumaSonucu;
  let gecmis: OlgunlukOkumaSonucu;
  try {
    [urunler, gecmis] = await Promise.all([
      marketplaceUrunleriniGetir(),
      marketplaceOlgunlukGecmisiniGetir(),
    ]);
  } catch (hata) {
    console.error(hata);
    return { durum: "hata" };
  }
  if (urunler.durum === "yetkisiz" || gecmis.durum === "yetkisiz") {
    return { durum: "yetkisiz" };
  }
  if (urunler.durum === "gorunum_yok") return { durum: "gorunum_yok" };
  if (urunler.durum === "hata") return { durum: "hata" };

  const u = urunler.urunler.find((x) => x.id === urunId);
  if (!u) return { durum: "bulunamadi" };

  return {
    durum: "tamam",
    urun: {
      id: u.id,
      ad: u.ad,
      baglanti: u.baglanti,
      olgunlukAdi: olgunlukAdi(u.olgunluk),
    },
    gecmis:
      gecmis.durum === "tamam"
        ? {
            durum: "tamam",
            gecisler:
              gecmis.gecmisler.find((g) => g.urunId === urunId)?.gecisler ?? [],
          }
        : { durum: gecmis.durum },
  };
}
