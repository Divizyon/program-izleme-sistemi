// Hedef–gerçekleşen ve ürün dağılımları · E6-T11 (F6.4 AC-02, AC-03, AC-05)
//
// Saf hesap katmanı. Girdi:
// - hedef: program döneminin (son iterasyonun bitişine kadar) ürün hedefi (E6-T09,
//   lib/urun-hedefi.ts · gecerliUrunHedefi);
//   girilmemişse null.
// - gerceklesen: dönemde gerçekleşen ürünler (E6-T10). Hangi ürünün
//   gerçekleşmiş sayılacağı ve ekibin "güncel Ürün Sahibi'nin ekibi" olarak
//   bulunması E6-T10'un kuralıdır; burada yeniden yapılmaz.
// - kaynak: Marketplace okunabildi mi. Okunamazsa yalnızca bu bölüm
//   "Veri yok" der; ekranın diğer bölümleri çalışır.
//
// Her dağılımın toplamı gerçekleşen ürün sayısına eşittir: sprinti, ekibi ya
// da seviyesi bilinmeyen ürün ayrı bir satırda sayılır, dışarıda kalmaz.

export const HEDEF_GERCEKLESEN_METINLERI = {
  hedefGirilmedi: "Hedef girilmedi",
  veriYok: "Veri yok",
  sprintYok: "Sprint bilgisi yok",
  ekipYok: "Ekip bilgisi yok",
  seviyeYok: "Seviye belirtilmemiş",
} as const;

const M = HEDEF_GERCEKLESEN_METINLERI;

/** Olgunluk seviyeleri (marketplace.maturity_levels), gösterim sırasıyla. */
export const OLGUNLUK_SIRASI = [
  { kod: "demo", ad: "Demo" },
  { kod: "beta", ad: "Beta" },
  { kod: "live", ad: "Yayında" },
  { kod: "discontinued", ad: "Durduruldu" },
] as const;

export interface GerceklesenUrun {
  id: string;
  /** Ürünün sprinti; bilinmiyorsa null. */
  sprint: { id: string; ad: string; baslangic: string } | null;
  /** Güncel Ürün Sahibi'nin ekibi (E6-T10); bilinmiyorsa null. */
  ekip: string | null;
  /** marketplace olgunluk kodu (demo, beta, live, discontinued); yoksa null. */
  olgunluk: string | null;
}

export interface DagilimSatiri {
  anahtar: string;
  ad: string;
  sayi: number;
}

export type HedefGerceklesen =
  /** Marketplace okunamadı: bölüm "Veri yok" der. */
  | { durum: "veri_yok"; metin: string }
  | {
      durum: "tamam";
      /** null: "Hedef girilmedi". */
      hedef: number | null;
      hedefMetni: string;
      gerceklesen: number;
      /** Gerçekleşen ÷ hedef, tam yüzde; hedef yoksa null. 100'ü aşabilir. */
      tamamlanmaYuzdesi: number | null;
      dagilimlar: {
        sprint: DagilimSatiri[];
        ekip: DagilimSatiri[];
        olgunluk: DagilimSatiri[];
      };
    };

/** Gerçekleşen ÷ hedef, tam yüzdeye yuvarlanmış; hedef yoksa ya da 0 ise null. */
export function tamamlanmaYuzdesi(
  gerceklesen: number,
  hedef: number | null,
): number | null {
  if (hedef === null || hedef <= 0) return null;
  return Math.round((gerceklesen / hedef) * 100);
}

function tr(a: string, b: string): number {
  return a.localeCompare(b, "tr");
}

function say<T>(
  urunler: readonly GerceklesenUrun[],
  anahtar: (u: GerceklesenUrun) => T | null,
  satir: (deger: T) => { anahtar: string; ad: string },
): { bilinen: Map<string, DagilimSatiri & { deger: T }>; bilinmeyen: number } {
  const bilinen = new Map<string, DagilimSatiri & { deger: T }>();
  let yok = 0;
  for (const u of urunler) {
    const d = anahtar(u);
    if (d === null) {
      yok++;
      continue;
    }
    const s = satir(d);
    const v = bilinen.get(s.anahtar) ?? { ...s, sayi: 0, deger: d };
    v.sayi++;
    bilinen.set(s.anahtar, v);
  }
  return { bilinen, bilinmeyen: yok };
}

function bilinmeyenSatiri(sayi: number, ad: string): DagilimSatiri[] {
  return sayi > 0 ? [{ anahtar: "bilinmiyor", ad, sayi }] : [];
}

/** Sprint dağılımı: sprint başlangıcı eskiden yeniye; bilinmeyen sonda. */
export function sprintDagilimi(
  urunler: readonly GerceklesenUrun[],
): DagilimSatiri[] {
  const { bilinen, bilinmeyen } = say(
    urunler,
    (u) => u.sprint,
    (s) => ({ anahtar: s.id, ad: s.ad }),
  );
  return [
    ...[...bilinen.values()]
      .sort(
        (a, b) =>
          a.deger.baslangic.localeCompare(b.deger.baslangic) || tr(a.ad, b.ad),
      )
      .map(({ anahtar, ad, sayi }) => ({ anahtar, ad, sayi })),
    ...bilinmeyenSatiri(bilinmeyen, M.sprintYok),
  ];
}

/** Ekip dağılımı: ekip adına göre; bilinmeyen sonda. */
export function ekipDagilimi(
  urunler: readonly GerceklesenUrun[],
): DagilimSatiri[] {
  const { bilinen, bilinmeyen } = say(
    urunler,
    (u) => u.ekip,
    (e) => ({ anahtar: e, ad: e }),
  );
  return [
    ...[...bilinen.values()]
      .sort((a, b) => tr(a.ad, b.ad))
      .map(({ anahtar, ad, sayi }) => ({ anahtar, ad, sayi })),
    ...bilinmeyenSatiri(bilinmeyen, M.ekipYok),
  ];
}

/**
 * Olgunluk dağılımı: dört seviye her zaman (0 olsa da) sözlük sırasıyla;
 * boş ya da bilinmeyen seviye "Seviye belirtilmemiş" satırında.
 */
export function olgunlukDagilimi(
  urunler: readonly GerceklesenUrun[],
): DagilimSatiri[] {
  const satirlar: DagilimSatiri[] = OLGUNLUK_SIRASI.map((s) => ({
    anahtar: s.kod,
    ad: s.ad,
    sayi: urunler.filter((u) => u.olgunluk === s.kod).length,
  }));
  const bilinen = new Set<string>(OLGUNLUK_SIRASI.map((s) => s.kod));
  const yok = urunler.filter(
    (u) => u.olgunluk === null || !bilinen.has(u.olgunluk),
  ).length;
  return [...satirlar, ...bilinmeyenSatiri(yok, M.seviyeYok)];
}

/** Bölümün bütün değerleri (F6.4 AC-02, AC-03, AC-05). */
export function hedefGerceklesen(girdi: {
  kaynak: "tamam" | "okunamadi";
  hedef: number | null;
  gerceklesen: readonly GerceklesenUrun[];
}): HedefGerceklesen {
  if (girdi.kaynak === "okunamadi")
    return { durum: "veri_yok", metin: M.veriYok };
  const sayi = girdi.gerceklesen.length;
  return {
    durum: "tamam",
    hedef: girdi.hedef,
    hedefMetni: girdi.hedef === null ? M.hedefGirilmedi : `${girdi.hedef} ürün`,
    gerceklesen: sayi,
    tamamlanmaYuzdesi: tamamlanmaYuzdesi(sayi, girdi.hedef),
    dagilimlar: {
      sprint: sprintDagilimi(girdi.gerceklesen),
      ekip: ekipDagilimi(girdi.gerceklesen),
      olgunluk: olgunlukDagilimi(girdi.gerceklesen),
    },
  };
}

/** Bir dağılımın toplamı (gerçekleşen sayıya eşit olmalı). */
export function dagilimToplami(satirlar: readonly DagilimSatiri[]): number {
  return satirlar.reduce((t, s) => t + s.sayi, 0);
}
