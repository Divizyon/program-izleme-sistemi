import { istanbulGunu, type Gun } from "@/lib/devam";
import {
  GECMIS_DONEM_ETIKETI,
  urunDurumAdi,
  type MarketplaceUrunu,
  type UrunDurumu,
} from "@/lib/marketplace-urunleri";
import {
  GERCEKLESEN_METINLERI,
  type UrunEkibi,
} from "@/lib/gerceklesen-urun-sayimi";
import { formatGun } from "@/lib/tarih";
import {
  BELIRTILMEMIS,
  OLGUNLUK_SEVIYELERI,
  olgunlukAdi,
  olgunlukKodu,
  urunSprinti,
  type OlgunlukSeviyesi,
} from "@/lib/urun-kurallari";

// Olgunluk sözlüğü ve sprint kuralı lib/urun-kurallari.ts'e taşındı (Epic 6
// aynı kuralı kullanır); buradan dışa aktarılır, içe aktaranlar değişmez.
export { OLGUNLUK_SEVIYELERI, olgunlukAdi, type OlgunlukSeviyesi };

// Üretim görünümü: ürün listesi ve olgunluk dağılımı · E4-T04
// (US-6: AC-06.1–06.9, US-7: AC-07.1–07.4)
//
// Saf fonksiyonlar. Ürünler T-4.3 okumasından, sprint ve üye eşlemesi
// T-4.4'ten, bağlantı, ilk yayın tarihi ve geçmiş dönem T-4.6'dan gelir
// (lib/marketplace-urunleri.ts). Liste ve dağılım aynı süzülmüş listeden
// hesaplanır; geçmiş dönem ürünleri listede görünür, sayılara girmez.

export const URETIM_METINLERI = {
  eslesmedi: "Eşleşmedi",
  belirtilmemis: BELIRTILMEMIS,
  gecmisDonem: GECMIS_DONEM_ETIKETI,
  henuzYok: "Henüz ürün yok",
  filtreyeUyanYok: "Bu filtreye uyan ürün yok",
  veriYok: "Ürün verisi henüz bağlı değil.",
  uyeYok: "Üye yok",
} as const;

/* ------------------------------------------------------------- Sözlükler */

/** Ürün kaynakları (marketplace.sources, dv sözlük verisi). */
const KAYNAK_ADLARI: Readonly<Record<string, string>> = {
  sprint_case: "Sprint case",
  team_project: "Ekip projesi",
  partner_project: "Partner projesi",
};

function kaynakAdi(deger: string | null): string {
  if (!deger) return URETIM_METINLERI.belirtilmemis;
  return KAYNAK_ADLARI[deger] ?? deger;
}

/* ---------------------------------------------------------- Ekran modeli */

export interface SprintBilgisi {
  id: string;
  ad: string;
  baslangic: Gun;
  bitis: Gun;
}

/** "Sprint 3 · 08.12.2026 – 21.12.2026" */
export function sprintEtiketi(s: SprintBilgisi): string {
  return `${s.ad} · ${formatGun(s.baslangic)} – ${formatGun(s.bitis)}`;
}

export type SprintHucresi =
  | { durum: "eslesti"; id: string; ad: string }
  /** Ortak listede yok (ya da Sprint case ürününde sprint boş): "Eşleşmedi". */
  | { durum: "eslesmedi" }
  /** Kaynağı Sprint case olmayan ürün: alan boş, eşleşmedi sayılmaz. */
  | { durum: "yok" };

export interface UrunSatiri {
  id: string;
  ad: string;
  /** Marketplace sayfası; yoksa ad bağlantısız gösterilir. */
  baglanti: string | null;
  /** Ekip üyelerinin adları; ortak listede olmayan üye "Eşleşmedi". */
  uyeler: string[];
  sprint: SprintHucresi;
  olgunluk: OlgunlukSeviyesi | null;
  olgunlukAdi: string;
  kaynakAdi: string;
  /** İlk yayın günü (Türkiye saati); yoksa null. Sıralama anahtarı. */
  ilkYayinAni: string | null;
  /** "12.12.2026" ya da "Belirtilmemiş" */
  ilkYayinMetni: string;
  durum: UrunDurumu;
  durumAdi: string;
  gecmisDonem: boolean;
  /** Kategori adı; boşsa null ve kartta hiçbir şey yazmaz (E4-T09). */
  kategori: string | null;
  /** "Bireysel", ekip adı ya da kuralın kenar durum metni (E4-T09). */
  ekipAdi: string;
  platformlar: readonly string[];
  teknolojiler: readonly string[];
  /** Süreli görsel bağlantıları: önce kapak, sonra galeri. İmzalanamayan görsel yoktur. */
  gorseller: readonly string[];
}

/** Ürünün ekip adı (Epic 4 kuralı: lib/gerceklesen-urun-sayimi.ts · urunEkibi). */
export function ekipAdiMetni(
  ekip: UrunEkibi,
  ekipAdlari: ReadonlyMap<number, string>,
): string {
  if (ekip.tur === "bireysel") return GERCEKLESEN_METINLERI.bireysel;
  if (ekip.tur === "birdenFazlaEkip")
    return GERCEKLESEN_METINLERI.birdenFazlaEkip;
  if (ekip.tur === "ekibiBelirlenemeyen")
    return GERCEKLESEN_METINLERI.ekibiBelirlenemeyen;
  return (
    ekipAdlari.get(ekip.ekipId) ?? GERCEKLESEN_METINLERI.ekibiBelirlenemeyen
  );
}

/** Kartın alt satırı: "kategori · ekip adı"; kategori boşsa yalnızca ekip adı. */
export function kartAltYazisi(
  u: Pick<UrunSatiri, "kategori" | "ekipAdi">,
): string {
  return u.kategori ? `${u.kategori} · ${u.ekipAdi}` : u.ekipAdi;
}

/** Kart ve detay için ek bilgiler (E4-T09); sunucuda hesaplanır. */
export interface UrunKartBilgisi {
  ekipAdi: string;
  /** Depo anahtarı → süreli bağlantı. */
  gorselBaglantilari: ReadonlyMap<string, string>;
}

/** Ekip ve görsel bilgisi gerekmeyen çağrılar (ör. olgunluk kartı) için. */
const KART_BILGISI_YOK: UrunKartBilgisi = {
  ekipAdi: GERCEKLESEN_METINLERI.ekibiBelirlenemeyen,
  gorselBaglantilari: new Map(),
};

/**
 * Okuma modelini ekran satırına çevirir. Görüntülenme bilgisi bu modelde
 * yoktur (AC-06.9). Üye adları sunucuda ortak.users'tan eklenir.
 */
export function urunSatiri(
  u: MarketplaceUrunu,
  sprintler: ReadonlyMap<string, SprintBilgisi>,
  adlar: ReadonlyMap<string, string>,
  kart: UrunKartBilgisi = KART_BILGISI_YOK,
): UrunSatiri {
  const hucre = urunSprinti(u);
  let sprint: SprintHucresi;
  if (hucre.durum === "eslesti") {
    const s = sprintler.get(hucre.id);
    sprint = s
      ? { durum: "eslesti", id: s.id, ad: s.ad }
      : { durum: "eslesti", id: hucre.id, ad: `Sprint ${hucre.id}` };
  } else {
    sprint = { durum: hucre.durum };
  }

  let ilkYayinMetni: string = URETIM_METINLERI.belirtilmemis;
  if (u.ilkYayinTarihi) {
    try {
      ilkYayinMetni = formatGun(istanbulGunu(new Date(u.ilkYayinTarihi)));
    } catch {
      ilkYayinMetni = URETIM_METINLERI.belirtilmemis;
    }
  }

  return {
    id: u.id,
    ad: u.ad,
    baglanti: u.baglanti,
    uyeler: u.uyeler.map((uye) =>
      uye.eslesti && uye.katilimciId
        ? (adlar.get(uye.katilimciId) ?? URETIM_METINLERI.belirtilmemis)
        : URETIM_METINLERI.eslesmedi,
    ),
    sprint,
    olgunluk: olgunlukKodu(u.olgunluk),
    olgunlukAdi: olgunlukAdi(u.olgunluk),
    kaynakAdi: kaynakAdi(u.kaynak),
    ilkYayinAni: u.ilkYayinTarihi,
    ilkYayinMetni,
    durum: u.durum,
    durumAdi: urunDurumAdi(u.durum),
    gecmisDonem: u.gecmisDonem,
    kategori: u.kategori,
    ekipAdi: kart.ekipAdi,
    platformlar: u.platformlar,
    teknolojiler: u.teknolojiler,
    gorseller: u.gorselAnahtarlari.flatMap((a) => {
      const adres = kart.gorselBaglantilari.get(a);
      return adres ? [adres] : [];
    }),
  };
}

/* --------------------------------------------------------------- Filtre */

export interface UrunFiltresi {
  /** Seçili yayın durumları; açılışta yalnızca Yayımlandı (AC-06.2). */
  durumlar: readonly UrunDurumu[];
  /** Seçili sprint kimliği; null ise hepsi. */
  sprintId: string | null;
  /** Seçili olgunluk seviyesi; null ise hepsi. */
  olgunluk: OlgunlukSeviyesi | null;
}

export const VARSAYILAN_FILTRE: UrunFiltresi = {
  durumlar: ["published"],
  sprintId: null,
  olgunluk: null,
};

/** Varsayılan sıra: ilk yayın tarihi yeniden eskiye, tarihsizler sonda; sonra ad. */
export function urunSirasi(a: UrunSatiri, b: UrunSatiri): number {
  const x = a.ilkYayinAni ? new Date(a.ilkYayinAni).getTime() : NaN;
  const y = b.ilkYayinAni ? new Date(b.ilkYayinAni).getTime() : NaN;
  const xVar = !Number.isNaN(x);
  const yVar = !Number.isNaN(y);
  if (xVar && yVar && x !== y) return y - x;
  if (xVar !== yVar) return xVar ? -1 : 1;
  return a.ad.localeCompare(b.ad, "tr") || a.id.localeCompare(b.id);
}

export function filtrele(
  urunler: readonly UrunSatiri[],
  f: UrunFiltresi,
): UrunSatiri[] {
  return urunler
    .filter(
      (u) =>
        f.durumlar.includes(u.durum) &&
        (f.sprintId === null ||
          (u.sprint.durum === "eslesti" && u.sprint.id === f.sprintId)) &&
        (f.olgunluk === null || u.olgunluk === f.olgunluk),
    )
    .sort(urunSirasi);
}

/* -------------------------------------------------------------- Dağılım */

export interface OlgunlukDagilimi {
  /** Dört seviye, sözlük sırasıyla. */
  seviyeler: { kod: OlgunlukSeviyesi; ad: string; sayi: number }[];
  /** Listede sayılan ürün sayısı (geçmiş dönem hariç). */
  sayilan: number;
  /**
   * Seviyesi boş ya da bilinmeyen sayılan ürün (görünüm boş verebilir);
   * 0 değilse ekranda ayrıca yazılır. Dört seviye + bu = sayılan.
   */
  seviyesiz: number;
}

/**
 * Süzülmüş listeden olgunluk dağılımı (US-7). Geçmiş dönem ürünleri girmez;
 * dört seviyenin toplamı + seviyesiz = sayılan ürün sayısı.
 */
export function olgunlukDagilimi(
  suzulmus: readonly UrunSatiri[],
): OlgunlukDagilimi {
  const sayilanlar = suzulmus.filter((u) => !u.gecmisDonem);
  const seviyeler = OLGUNLUK_SEVIYELERI.map((s) => ({
    kod: s.kod,
    ad: s.ad,
    sayi: sayilanlar.filter((u) => u.olgunluk === s.kod).length,
  }));
  return {
    seviyeler,
    sayilan: sayilanlar.length,
    seviyesiz: sayilanlar.filter((u) => u.olgunluk === null).length,
  };
}

/**
 * Seviye sayısına tıklayınca liste o seviyeye süzülür; seçili seviyeye
 * yeniden tıklayınca seviye süzmesi kalkar.
 */
export function seviyeSec(
  f: UrunFiltresi,
  seviye: OlgunlukSeviyesi,
): UrunFiltresi {
  return { ...f, olgunluk: f.olgunluk === seviye ? null : seviye };
}

/** Sprint filtresinde gösterilecek sprintler: listedeki ürünlerin eşleşen sprintleri, başlangıç sırasıyla. */
export function sprintSecenekleri(
  urunler: readonly UrunSatiri[],
  sprintler: readonly SprintBilgisi[],
): SprintBilgisi[] {
  const kullanilan = new Set(
    urunler.flatMap((u) => (u.sprint.durum === "eslesti" ? [u.sprint.id] : [])),
  );
  return sprintler
    .filter((s) => kullanilan.has(s.id))
    .sort((a, b) => a.baslangic.localeCompare(b.baslangic));
}

/** Detaydaki alanlar (E4-T09): ayrıntı sayfası ve vitrin penceresi ortak. */
export function urunAlanlari(urun: UrunSatiri): [string, string][] {
  return [
    ["Ekip", urun.ekipAdi],
    [
      "Ekip üyeleri",
      urun.uyeler.length > 0 ? urun.uyeler.join(", ") : URETIM_METINLERI.uyeYok,
    ],
    [
      "Sprint",
      urun.sprint.durum === "eslesti"
        ? urun.sprint.ad
        : urun.sprint.durum === "eslesmedi"
          ? URETIM_METINLERI.eslesmedi
          : "—",
    ],
    ["Olgunluk", urun.olgunlukAdi],
    ["İlk yayın", urun.ilkYayinMetni],
  ];
}
