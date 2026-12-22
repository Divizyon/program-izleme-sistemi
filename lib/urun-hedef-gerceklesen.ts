import type { EkipDagilimi } from "@/lib/gerceklesen-urun-sayimi";
import { GERCEKLESEN_METINLERI } from "@/lib/gerceklesen-urun-sayimi";
import type { GerceklesenSayilari } from "@/lib/marketplace-ozeti";
import { HEDEF_GIRILMEDI } from "@/lib/urun-hedefi";
import { BELIRTILMEMIS } from "@/lib/urun-kurallari";

// Hedef–gerçekleşen ve ürün dağılımları · E6-T11 (F6.4 AC-02, AC-03, AC-05)
//
// Saf hesap katmanı; veritabanı ve ekran yok. Girdi:
// - hedef: program döneminin (son iterasyonun bitişine kadar; Showcase
//   sayılmaz) ürün hedefi (E6-T09, lib/urun-hedefi.ts · gecerliUrunHedefi);
//   girilmemişse null, okunamadıysa "okunamadi".
// - sayim: program döneminde gerçekleşen ürünler (E6-T10,
//   lib/gerceklesen-urun-sayimi.ts · gerceklesenUrunSayimi). Hangi ürünün
//   sayılacağı E6-T10'un kuralıdır; burada yeniden yapılmaz.
// - ekip: E6-T10'un ekip kuralıyla dağılım (ekipDagilimi): ekipler,
//   "Bireysel", "Birden fazla ekip", "Ekibi belirlenemeyen" ayrı satırlarda.
// - Marketplace okunamazsa yalnızca bu bölüm "Veri yok" der; ekranın diğer
//   bölümleri çalışır.
//
// Her dağılımın toplamı gerçekleşen ürün sayısına eşittir: sprinti, ekibi ya
// da seviyesi bilinmeyen ürün ayrı satırda sayılır, dışarıda kalmaz.

export const HEDEF_GERCEKLESEN_METINLERI = {
  baslik: "Ürün hedefi",
  hedefGirilmedi: HEDEF_GIRILMEDI,
  hedefOkunamadi: "Hedef okunamadı",
  veriYok: "Veri yok",
  programYok: "Bugün bir program dönemi yok.",
  sprintEslesmedi: "Eşleşmedi",
  sprintYok: "Sprint yok",
  seviyeYok: BELIRTILMEMIS,
  ...GERCEKLESEN_METINLERI,
} as const;

const M = HEDEF_GERCEKLESEN_METINLERI;

export interface DagilimSatiri {
  anahtar: string;
  ad: string;
  sayi: number;
  /** Ekip, sprint ya da seviye dışındaki ek satır (Bireysel, Eşleşmedi…). */
  ek?: true;
}

/** Hedefin durumu: değer, girilmemiş ya da okunamamış. */
export type HedefGirdisi = number | null | "okunamadi";

export type HedefGerceklesen =
  /** Marketplace okunamadı: bölüm "Veri yok" der. */
  | { durum: "veri_yok" }
  | {
      durum: "tamam";
      /** null: "Hedef girilmedi" ya da "Hedef okunamadı" (hedefMetni). */
      hedef: number | null;
      hedefMetni: string;
      gerceklesen: number;
      /** Gerçekleşen ÷ hedef, tam yüzde; hedef yoksa null. 100'ü aşabilir. */
      tamamlanmaYuzdesi: number | null;
      /** İlk yayın tarihi boş ürünler: sayılmaz, ayrıca belirtilir. */
      tarihsizUrunSayisi: number;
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

function ekSatir(anahtar: string, ad: string, sayi: number): DagilimSatiri[] {
  return sayi > 0 ? [{ anahtar, ad, sayi, ek: true }] : [];
}

/**
 * Sprint dağılımı: sprint başlangıcına göre eskiden yeniye (adı bilinmeyen
 * sprint kimliğiyle, sonda); ardından "Eşleşmedi" ve "Sprint yok".
 */
export function sprintDagilimi(
  sayim: Pick<
    GerceklesenSayilari,
    "sprintBazinda" | "sprintEslesmeyen" | "sprintsiz"
  >,
  sprintler: ReadonlyMap<string, { ad: string; baslangic: string }>,
): DagilimSatiri[] {
  const satirlar = sayim.sprintBazinda.map((s) => {
    const bilgi = sprintler.get(s.sprintId);
    return {
      anahtar: s.sprintId,
      ad: bilgi?.ad ?? `Sprint ${s.sprintId}`,
      sayi: s.sayi,
      baslangic: bilgi?.baslangic ?? "9999",
    };
  });
  satirlar.sort(
    (a, b) => a.baslangic.localeCompare(b.baslangic) || tr(a.ad, b.ad),
  );
  return [
    ...satirlar.map(({ anahtar, ad, sayi }) => ({ anahtar, ad, sayi })),
    ...ekSatir("eslesmedi", M.sprintEslesmedi, sayim.sprintEslesmeyen),
    ...ekSatir("sprint-yok", M.sprintYok, sayim.sprintsiz),
  ];
}

/**
 * Ekip dağılımı (E6-T10'un ekip kuralı): ekipler adına göre; ardından
 * "Bireysel", "Birden fazla ekip" ve "Ekibi belirlenemeyen".
 */
export function ekipDagilimSatirlari(
  dagilim: EkipDagilimi,
  ekipAdlari: ReadonlyMap<number, string>,
): DagilimSatiri[] {
  return [
    ...dagilim.ekipBazinda
      .map((e) => ({
        anahtar: String(e.ekipId),
        ad: ekipAdlari.get(e.ekipId) ?? `Ekip ${e.ekipId}`,
        sayi: e.sayi,
      }))
      .sort((a, b) => tr(a.ad, b.ad)),
    ...ekSatir("bireysel", M.bireysel, dagilim.bireysel),
    ...ekSatir("birden-fazla", M.birdenFazlaEkip, dagilim.birdenFazlaEkip),
    ...ekSatir(
      "belirlenemeyen",
      M.ekibiBelirlenemeyen,
      dagilim.ekibiBelirlenemeyen,
    ),
  ];
}

/**
 * Olgunluk dağılımı: dört seviye her zaman (0 olsa da) sözlük sırasıyla;
 * boş ya da bilinmeyen seviye "Belirtilmemiş" satırında.
 */
export function olgunlukDagilimi(
  sayim: Pick<GerceklesenSayilari, "olgunlukBazinda" | "olgunluksuz">,
): DagilimSatiri[] {
  return [
    ...sayim.olgunlukBazinda.map((s) => ({
      anahtar: s.kod,
      ad: s.ad,
      sayi: s.sayi,
    })),
    ...ekSatir("belirtilmemis", M.seviyeYok, sayim.olgunluksuz),
  ];
}

/** Hedefin ekrandaki metni. */
export function hedefGirdisiMetni(hedef: HedefGirdisi): string {
  if (hedef === "okunamadi") return M.hedefOkunamadi;
  return hedef === null ? M.hedefGirilmedi : `${hedef} ürün`;
}

/** Bölümün bütün değerleri (F6.4 AC-02, AC-03, AC-05). */
export function hedefGerceklesen(
  girdi:
    | { kaynak: "okunamadi" }
    | {
        kaynak: "tamam";
        hedef: HedefGirdisi;
        sayim: GerceklesenSayilari;
        ekip: EkipDagilimi;
        sprintler: ReadonlyMap<string, { ad: string; baslangic: string }>;
        ekipAdlari: ReadonlyMap<number, string>;
      },
): HedefGerceklesen {
  if (girdi.kaynak === "okunamadi") return { durum: "veri_yok" };
  const hedef = typeof girdi.hedef === "number" ? girdi.hedef : null;
  const gerceklesen = girdi.sayim.toplam;
  return {
    durum: "tamam",
    hedef,
    hedefMetni: hedefGirdisiMetni(girdi.hedef),
    gerceklesen,
    tamamlanmaYuzdesi: tamamlanmaYuzdesi(gerceklesen, hedef),
    tarihsizUrunSayisi: girdi.sayim.tarihsizUrunSayisi,
    dagilimlar: {
      sprint: sprintDagilimi(girdi.sayim, girdi.sprintler),
      ekip: ekipDagilimSatirlari(girdi.ekip, girdi.ekipAdlari),
      olgunluk: olgunlukDagilimi(girdi.sayim),
    },
  };
}

/** Bir dağılımın toplamı (gerçekleşen sayıya eşit olmalı). */
export function dagilimToplami(satirlar: readonly DagilimSatiri[]): number {
  return satirlar.reduce((t, s) => t + s.sayi, 0);
}
