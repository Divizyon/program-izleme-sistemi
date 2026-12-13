import { istanbulGunu, type Gun } from "@/lib/devam";
import {
  GECMIS_DONEM_ETIKETI,
  urunDurumAdi,
  type MarketplaceUrunu,
  type UrunDurumu,
} from "@/lib/marketplace-urunleri";
import { formatGun } from "@/lib/tarih";

// Üretim görünümü: ürün listesi ve olgunluk dağılımı · E4-T04
// (US-6: AC-06.1–06.9, US-7: AC-07.1–07.4)
//
// Saf fonksiyonlar. Ürünler T-4.3 okumasından, sprint ve üye eşlemesi
// T-4.4'ten, bağlantı, ilk yayın tarihi ve geçmiş dönem T-4.6'dan gelir
// (lib/marketplace-urunleri.ts). Liste ve dağılım aynı süzülmüş listeden
// hesaplanır; geçmiş dönem ürünleri listede görünür, sayılara girmez.

export const URETIM_METINLERI = {
  eslesmedi: "Eşleşmedi",
  belirtilmemis: "Belirtilmemiş",
  gecmisDonem: GECMIS_DONEM_ETIKETI,
  henuzYok: "Henüz ürün yok",
  filtreyeUyanYok: "Bu filtreye uyan ürün yok",
  veriYok: "Ürün verisi henüz bağlı değil.",
  uyeYok: "Üye yok",
} as const;

/* ------------------------------------------------------------- Sözlükler */

/** Olgunluk seviyeleri (marketplace.maturity_levels, dv sözlük verisi). */
export const OLGUNLUK_SEVIYELERI = [
  { kod: "demo", ad: "Demo" },
  { kod: "beta", ad: "Beta" },
  { kod: "live", ad: "Yayında" },
  { kod: "discontinued", ad: "Durduruldu" },
] as const;

export type OlgunlukSeviyesi = (typeof OLGUNLUK_SEVIYELERI)[number]["kod"];

/** Ürün kaynakları (marketplace.sources, dv sözlük verisi). */
const KAYNAK_ADLARI: Readonly<Record<string, string>> = {
  sprint_case: "Sprint case",
  team_project: "Ekip projesi",
  partner_project: "Partner projesi",
};

function olgunlukKodu(deger: string | null): OlgunlukSeviyesi | null {
  return OLGUNLUK_SEVIYELERI.find((s) => s.kod === deger)?.kod ?? null;
}

/** Seviyenin adı; bilinmeyen değer olduğu gibi, boş değer "Belirtilmemiş". */
export function olgunlukAdi(deger: string | null): string {
  if (!deger) return URETIM_METINLERI.belirtilmemis;
  return OLGUNLUK_SEVIYELERI.find((s) => s.kod === deger)?.ad ?? deger;
}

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
}

/**
 * Okuma modelini ekran satırına çevirir. Görüntülenme bilgisi bu modelde
 * yoktur (AC-06.9). Üye adları sunucuda ortak.users'tan eklenir.
 */
export function urunSatiri(
  u: MarketplaceUrunu,
  sprintler: ReadonlyMap<string, SprintBilgisi>,
  adlar: ReadonlyMap<string, string>,
): UrunSatiri {
  let sprint: SprintHucresi = {
    durum: u.sprintEslesme === "yok" ? "yok" : "eslesmedi",
  };
  if (u.sprintEslesme === "eslesti" && u.sprintId !== null) {
    const s = sprintler.get(String(u.sprintId));
    sprint = s
      ? { durum: "eslesti", id: s.id, ad: s.ad }
      : {
          durum: "eslesti",
          id: String(u.sprintId),
          ad: `Sprint ${u.sprintId}`,
        };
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
