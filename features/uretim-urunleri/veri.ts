import "server-only";

import { istanbulGunu } from "@/lib/devam";
import { iterasyondanProgram, programKapsami } from "@/lib/program-secimi";
import { olgunlukKodu } from "@/lib/urun-kurallari";
import type { EkipUyeligi } from "@/lib/ekip-devam-girdisi";
import { guncelEkipler, urunEkibi } from "@/lib/gerceklesen-urun-sayimi";
import type {
  OlgunlukGecisi,
  OlgunlukOkumaSonucu,
} from "@/lib/marketplace-olgunluk-gecmisi";
import {
  kisiVerisiniSuz,
  marketplaceUrunleriniOku,
  type MarketplaceOkumaSonucu,
} from "@/lib/marketplace-urunleri";
import {
  marketplaceBagimliliklari,
  urunDalDonemleriniOku,
  urunGorselleriniImzala,
} from "@/lib/supabase/marketplace-deposu";
import { marketplaceOlgunlukGecmisiniGetir } from "@/lib/supabase/marketplace-olgunluk-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import {
  olgunlukGecmisiSatirlari,
  type OlgunlukGecmisiSatiri,
} from "./olgunluk-gecmisi";
import { programUrunleri, type ProgramUrunu } from "./program-urunleri";
import { sprintCiktisi, type SprintCiktisiSatiri } from "./sprint-ciktisi";
import { sprintUrunleri, type SprintUrunu } from "./sprint-urunleri";
import {
  ekipAdiMetni,
  urunSatiri,
  type SprintBilgisi,
  type UrunSatiri,
} from "./urunler";

// Üretim görünümü ürün listesinin, sprint bazında ürün çıktısının (E4-T04,
// E4-T05) ve ürün kartı ile detayının (E4-T09) verisi.
//
// Ürünler T-4.3/T-4.4/T-4.6'nın okumasından (marketplaceUrunleriniOku: izin,
// doğrulama, eşleştirme, import_log). Ekip adı ürün üyelerinin güncel ekibine
// göre hesaplandığı için okuma kişi verisi süzülmeden yapılır; üye kimlikleri
// yalnızca sunucuda kullanılır, ekrana gitmeden önce rol matrisine göre
// süzülür (lib/hedef-gerceklesen-oku.ts ile aynı yol). Sprint adları, ekip
// üyelerinin adları, üyelikler ve ekip adları Ortak Veri'den kullanıcının
// oturumuyla (RLS). Görseller kopyalanmaz: depo anahtarları sunucuda süreli
// bağlantıya çevrilir. Tarayıcıya üye kimlikleri gitmez; yalnızca adlar,
// "Eşleşmedi" ve ekip adı gider.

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
       * Sprint ürünleri V8 (dönem, dal, tür, aşama); kişi verisi taşımaz.
       * Dal ve dönem okunamazsa "Veri yok" / "Dönemsiz".
       */
      sprintUrunleri: SprintUrunu[];
      /**
       * Ürünler · program, kategori ve olgunluk (tuval, 21 Ara). Ad, bağlantı
       * ve alt yazı (üye adları rol matrisine göre süzülmüş + ekip adı).
       */
      programUrunleri: ProgramUrunu[];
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

async function okuVeyaNull<T>(
  ad: string,
  is: () => PromiseLike<{ data: T | null; error: { message: string } | null }>,
): Promise<T | null> {
  const { data, error } = await is();
  if (error) {
    console.error(`${ad} okunamadı: ${error.message}`);
    return null;
  }
  return data;
}

async function sprintleriOku(): Promise<{
  hepsi: SprintBilgisi[];
  /** Programın sprintleri (iterasyon zinciri; Demo ve Seed sprintleri yok). */
  program: SprintBilgisi[];
} | null> {
  const ortak = (await sunucuIstemcisi()).schema("ortak");
  const [data, iterasyonlar] = await Promise.all([
    okuVeyaNull("ortak.sprints", () =>
      ortak
        .from("sprints")
        .select("id, name, iteration_id, starts_on, ends_on"),
    ),
    okuVeyaNull("ortak.iterations", () =>
      ortak.from("iterations").select("id, name, starts_on, ends_on"),
    ),
  ]);
  if (data === null || iterasyonlar === null) return null;
  const kapsam = programKapsami(
    iterasyonlar.map(iterasyondanProgram),
    istanbulGunu(new Date()),
  );
  const hepsi = data.map((s) => ({
    id: String(s.id),
    ad: s.name,
    baslangic: s.starts_on,
    bitis: s.ends_on,
  }));
  const programda = new Set(
    data
      .filter(
        (s) => s.iteration_id !== null && kapsam?.kimlikler.has(s.iteration_id),
      )
      .map((s) => String(s.id)),
  );
  return { hepsi, program: hepsi.filter((s) => programda.has(s.id)) };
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

async function uyelikleriOku(): Promise<EkipUyeligi[] | null> {
  const ortak = (await sunucuIstemcisi()).schema("ortak");
  return okuVeyaNull<EkipUyeligi[]>("ortak.squad_members", () =>
    ortak
      .from("squad_members")
      .select("squad_id, user_id, member_role, joined_on, left_on"),
  );
}

async function ekipAdlariniOku(): Promise<Map<number, string> | null> {
  const ortak = (await sunucuIstemcisi()).schema("ortak");
  const data = await okuVeyaNull("ortak.squads", () =>
    ortak.from("squads").select("id, name"),
  );
  return data ? new Map(data.map((e) => [e.id, e.name])) : null;
}

/**
 * Ürünler. Erişim kaydı (Kural 5) üye kimlikleri belli olunca; sprint, ad,
 * üyelik, ekip ve görsel okumalarıyla aynı anda yazılır (Performans 7); sonuç
 * `erisimKaydiYazildi`. Kimlikler Marketplace okumasından önce belli olmadığı
 * için kayıt o okumayı bekler. `urunId` verilirse yalnızca o ürün işlenir
 * (detay): erişim kaydı ve görseller yalnızca onun için.
 */
export async function uretimUrunleriniOku(
  erisimKaydiYaz: (kimlikler: readonly string[]) => Promise<boolean>,
  urunId?: string,
): Promise<UretimUrunleriVerisi> {
  let sonuc: MarketplaceOkumaSonucu;
  let kisiGorebilir: boolean;
  try {
    [sonuc, kisiGorebilir] = await Promise.all([
      marketplaceUrunleriniOku({
        ...marketplaceBagimliliklari,
        // Ekip adı için üye kimlikleri gerekli; aşağıda süzülür, tarayıcıya gitmez.
        kisiGorebilir: async () => true,
      }),
      marketplaceBagimliliklari.kisiGorebilir(),
    ]);
  } catch (hata) {
    console.error(hata);
    return { durum: "hata" };
  }
  if (sonuc.durum === "yetkisiz") return { durum: "yetkisiz" };
  if (sonuc.durum === "gorunum_yok") return { durum: "gorunum_yok" };
  if (sonuc.durum === "hata") return { durum: "hata" };

  const hepsi =
    urunId === undefined
      ? sonuc.urunler
      : sonuc.urunler.filter((u) => u.id === urunId);
  const urunler = kisiVerisiniSuz(hepsi, kisiGorebilir);
  const kimlikler = [...new Set(urunler.flatMap((u) => u.uyeKimlikleri))];
  const [
    sprintBilgisi,
    adlar,
    erisimKaydiYazildi,
    uyelikler,
    ekipAdlari,
    gorsel,
    dalDonem,
  ] = await Promise.all([
    sprintleriOku(),
    adlariOku(kimlikler),
    erisimKaydiYaz(kimlikler),
    uyelikleriOku(),
    ekipAdlariniOku(),
    // Görsel bağlantısı üretilemezse ekran boş görsel alanı gösterir.
    urunGorselleriniImzala(hepsi.flatMap((u) => u.gorselAnahtarlari)).catch(
      (hata: unknown) => {
        console.error(hata);
        return new Map<string, string>();
      },
    ),
    // Yalnız liste sayfası (detayda gerekmez).
    urunId === undefined ? urunDalDonemleriniOku() : null,
  ]);
  const sprintler = sprintBilgisi?.hepsi ?? null;
  if (
    sprintler === null ||
    adlar === null ||
    uyelikler === null ||
    ekipAdlari === null
  ) {
    return { durum: "hata" };
  }

  const bugun = istanbulGunu(new Date());
  const ekipleri = guncelEkipler(uyelikler, bugun);
  // Ekip, süzülmemiş üyelerden (hepsi) hesaplanır; ekrana yalnızca adı gider.
  const ekipAdi = new Map(
    hepsi.map((u) => [u.id, ekipAdiMetni(urunEkibi(u, ekipleri), ekipAdlari)]),
  );
  const harita = new Map(sprintler.map((s) => [s.id, s]));
  const satirlar = urunler.map((u) =>
    urunSatiri(u, harita, adlar, {
      ekipAdi: ekipAdi.get(u.id) ?? "",
      gorselBaglantilari: gorsel,
    }),
  );
  return {
    durum: "tamam",
    urunler: satirlar,
    sprintler,
    // Selçuk, 20 Ara: liste yalnız programın sprintleri (Sprint 1–5).
    sprintCiktisi: sprintCiktisi(urunler, sprintBilgisi?.program ?? [], bugun),
    sprintUrunleri: sprintUrunleri(
      urunler.map((u) => ({
        id: u.id,
        kategori: u.kategori,
        olgunluk: olgunlukKodu(u.olgunluk),
      })),
      dalDonem ?? new Map(),
    ),
    programUrunleri: programUrunleri(satirlar, dalDonem ?? new Map()),
    gosterilenUyeler: kimlikler,
    erisimKaydiYazildi,
  };
}

/* ------------------------------------------------- Ürün detayı (E4-T06, E4-T09) */

export type UrunDetayiVerisi =
  | { durum: "yetkisiz" }
  | { durum: "gorunum_yok" }
  | { durum: "hata" }
  | { durum: "bulunamadi" }
  /** Erişim kaydı yazılamadı; ekip üyeleri gösterilmez (503). */
  | { durum: "kayit_yazilamadi" }
  | {
      durum: "tamam";
      urun: UrunSatiri;
      /** Ürünün geçişleri (T-4.5 okuması); geçmiş okunamadıysa null. */
      gecmis:
        | { durum: "tamam"; gecisler: OlgunlukGecisi[] }
        | { durum: "gorunum_yok" }
        | { durum: "hata" };
    };

/**
 * Ürün detayının verisi: ürün, listeyle aynı okumadan yalnızca bu ürün için
 * (kategori, platform, etiket, görseller, ekip üyeleri, sprint, olgunluk,
 * ilk yayın; E4-T09), olgunluk geçmişi T-4.5 okumasından. İkisi aynı anda
 * okunur. Ekip üyeleri gösterildiği için erişim kaydı yazılır (Kural 5).
 */
export async function urunDetayiniOku(
  urunId: string,
  erisimKaydiYaz: (kimlikler: readonly string[]) => Promise<boolean>,
): Promise<UrunDetayiVerisi> {
  let urunler: UretimUrunleriVerisi;
  let gecmis: OlgunlukOkumaSonucu;
  try {
    [urunler, gecmis] = await Promise.all([
      uretimUrunleriniOku(erisimKaydiYaz, urunId),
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
  if (!urunler.erisimKaydiYazildi) return { durum: "kayit_yazilamadi" };

  const urun = urunler.urunler[0];
  if (!urun) return { durum: "bulunamadi" };

  return {
    durum: "tamam",
    urun,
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

/** Vitrin penceresindeki olgunluk geçmişleri, ürün kimliğine göre. */
export type VitrinGecmisleri =
  | { durum: "tamam"; satirlar: Record<string, OlgunlukGecmisiSatiri[]> }
  | { durum: "yetkisiz" | "gorunum_yok" | "hata" };

/**
 * Bütün ürünlerin olgunluk geçmişi (T-4.5 okuması; detaydakiyle aynı).
 * Ürün listesiyle aynı anda okunur; vitrin penceresi buradan gösterir.
 */
export async function olgunlukGecmisleriniOku(): Promise<VitrinGecmisleri> {
  try {
    const g = await marketplaceOlgunlukGecmisiniGetir();
    if (g.durum !== "tamam") return { durum: g.durum };
    return {
      durum: "tamam",
      satirlar: Object.fromEntries(
        g.gecmisler.map((u) => [
          u.urunId,
          olgunlukGecmisiSatirlari(u.gecisler),
        ]),
      ),
    };
  } catch (hata) {
    console.error(hata);
    return { durum: "hata" };
  }
}
