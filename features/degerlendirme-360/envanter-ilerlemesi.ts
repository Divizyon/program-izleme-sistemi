import { z } from "zod";

import { kimlik } from "@/lib/dogrulama";

// Envanter ilerlemesi · E5-T05 (US-5.3.1, 5.3.2, 5.3.3)
//
// Kaynak: deg360.pizle_360_envanter_farki_v1 (divizyon-veri#215; sözleşme
// docs/izleme/pizle_360_envanter_farki_v1.md). Bir satır = katılımcı ×
// iterasyon × yetkinlik; başlangıç ve bitiş envanteri puanı ile farkı
// (inventory_gap = bitiş − başlangıç) 360'tan hazır gelir.
//
// Kurallar (Tech Lead, 12 Aralık):
//   - Dönem içi fark 360'ın inventory_gap'idir; Program İzleme farkı yeniden
//     hesaplamaz. Biri eksikse fark boş, ekranda "—" ve beklenen sonuç yazar.
//   - "Programın başından bu yana" farkını 360 henüz vermiyor; o bölüm
//     "veri yok" kalır (pizle_360_v1.baseline_gap okunmaz, 11 Aralık kararı).
//   - Ekip ve program ilerlemesi katılımcı farklarının ortalamasıdır (kart
//     kararı, 10 Aralık); katılımcı sayısı yanında gösterilir. Farkı boş olan
//     katılımcı sayıya ve ortalamaya girmez.
//   - Yalnız yayımlanmış (published) envanter dönemi gösterilir.
// Saf mantık; okuma depo.ts ve okuma.ts'te.

/** Gösterilen tek sonuç durumu (sözleşme: approved | published). */
const YAYIMLANMIS = "published";

const secimli = <T extends z.ZodType>(sema: T) =>
  z.preprocess(
    (d) => (d === null || d === "" ? undefined : d),
    sema.optional(),
  );
const zorunlu = <T extends z.ZodType>(sema: T) =>
  z.preprocess((d) => (d === null ? undefined : d), sema);

export const envanterFarkiSemasi = z.object({
  participant_id: zorunlu(kimlik()),
  competency_id: zorunlu(z.union([z.string(), z.number()])),
  iteration_id: secimli(z.coerce.number()),
  baseline_score: secimli(z.coerce.number()),
  end_score: secimli(z.coerce.number()),
  inventory_gap: secimli(z.coerce.number()),
  baseline_result_status: secimli(z.string()),
  end_result_status: secimli(z.string()),
});

export type EnvanterFarkiSatiri = z.infer<typeof envanterFarkiSemasi>;

export type Yon = "artis" | "azalis" | "degisim_yok";

export const YON_METINLERI: Readonly<Record<Yon, string>> = {
  artis: "Artış",
  azalis: "Azalış",
  degisim_yok: "Değişim yok",
};

/** "Programın başından bu yana" bölümünde 360 farkı verene kadar görünen metin. */
export const PROGRAM_BASI_VERI_YOK =
  "Veri yok: programın ilk başlangıç envanterinden bu döneme fark 360°'tan henüz gelmiyor.";

export interface KatilimciEnvanteri {
  kisiId: string;
  ad: string;
  /** Katılımcının bu iterasyondaki ekibi; bilinmiyorsa null. */
  ekip: string | null;
  yetkinlik: string;
  baslangic: number | null;
  bitis: number | null;
  /** 360'ın inventory_gap'i; iki envanterden biri yoksa null. */
  fark: number | null;
  /** Fark boşsa hangi sonucun beklendiği; fark varsa null. */
  beklenen: string | null;
}

export interface OrtalamaSatiri {
  yetkinlik: string;
  /** Farkı olan katılımcıların ortalaması; hiçbiri yoksa null. */
  ortalama: number | null;
  /** Ortalamaya giren (farkı olan) katılımcı sayısı. */
  katilimciSayisi: number;
}

export interface EkipOrtalamasi extends OrtalamaSatiri {
  ekip: string;
}

export interface ProgramOrtalamasi extends OrtalamaSatiri {
  /** Ortalama yoksa null. */
  yon: Yon | null;
}

export interface EnvanterIterasyonu {
  iterasyonId: number;
  ad: string;
  katilimcilar: KatilimciEnvanteri[];
  ekipler: EkipOrtalamasi[];
  program: ProgramOrtalamasi[];
}

export interface EnvanterVerisi {
  /** false: görünüm dev'de yok; bölüm "veri yok" der, ekran kırılmaz. */
  gorunumVar: boolean;
  /** Bilinen bütün iterasyonlar, başlangıç gününe göre eskiden yeniye. */
  iterasyonlar: EnvanterIterasyonu[];
  /** Sprint → iterasyon; dönem seçicinin sprintini iterasyona bağlar. */
  sprintIterasyonlari: { sprintId: string; iterasyonId: number }[];
}

export interface Iterasyon {
  id: number;
  ad: string;
  /** "YYYY-AA-GG"; bilinmiyorsa null (sıralamada sona). */
  baslangic: string | null;
}

/** depo.ts'in döndürdüğü ham envanter verisi (okuma.ts doğrular). */
export interface HamEnvanter {
  /** pizle_360_envanter_farki_v1 satırları; görünüm yoksa null. */
  satirlar: unknown[] | null;
  iterasyonlar: Iterasyon[];
  sprintIterasyonlari: { sprintId: string; iterasyonId: number }[];
}

export interface EnvanterGirdisi {
  /** Doğrulanmış görünüm satırları; görünüm yoksa null. */
  satirlar: readonly EnvanterFarkiSatiri[] | null;
  iterasyonlar: readonly Iterasyon[];
  sprintIterasyonlari: readonly { sprintId: string; iterasyonId: number }[];
  /** Ortak listede olmayan katılımcı null döner ve gösterilmez. */
  kisiAdi(kisiId: string): string | null;
  ekipAdi(kisiId: string, iterasyonId: number): string | null;
  yetkinlikAdi(yetkinlikId: string): string;
}

const siralayici = new Intl.Collator("tr", { sensitivity: "base" });

/** Fark boşken ekranda yazan beklenen sonuç. */
export function beklenenSonuc(
  baslangic: number | null,
  bitis: number | null,
): string {
  if (baslangic === null && bitis === null)
    return "Başlangıç ve bitiş envanteri bekleniyor";
  if (baslangic === null) return "Başlangıç envanteri bekleniyor";
  if (bitis === null) return "Bitiş envanteri bekleniyor";
  return "Fark 360°'tan bekleniyor";
}

/** Ortalamanın yönü; iki ondalığa yuvarlanınca 0 ise "değişim yok". */
export function yonu(ortalama: number | null): Yon | null {
  if (ortalama === null) return null;
  const yuvarlak = Math.round(ortalama * 100);
  if (yuvarlak === 0) return "degisim_yok";
  return yuvarlak > 0 ? "artis" : "azalis";
}

function ortalamaAl(farklar: readonly number[]): number | null {
  if (farklar.length === 0) return null;
  return farklar.reduce((t, f) => t + f, 0) / farklar.length;
}

function katilimciSatiri(
  satir: EnvanterFarkiSatiri,
  ad: string,
  ekip: string | null,
  yetkinlik: string,
): KatilimciEnvanteri {
  const baslangic =
    satir.baseline_result_status === YAYIMLANMIS
      ? (satir.baseline_score ?? null)
      : null;
  const bitis =
    satir.end_result_status === YAYIMLANMIS ? (satir.end_score ?? null) : null;
  const fark =
    baslangic !== null && bitis !== null ? (satir.inventory_gap ?? null) : null;
  return {
    kisiId: satir.participant_id,
    ad,
    ekip,
    yetkinlik,
    baslangic,
    bitis,
    fark,
    beklenen: fark === null ? beklenenSonuc(baslangic, bitis) : null,
  };
}

/** Aynı katılımcı × yetkinlik için farkı olan satır tercih edilir. */
function dahaIyi(a: KatilimciEnvanteri, b: KatilimciEnvanteri) {
  if ((a.fark === null) !== (b.fark === null)) return a.fark !== null ? a : b;
  const doluluk = (s: KatilimciEnvanteri) =>
    Number(s.baslangic !== null) + Number(s.bitis !== null);
  return doluluk(b) > doluluk(a) ? b : a;
}

function grupOrtalamalari<K extends string>(
  satirlar: readonly KatilimciEnvanteri[],
  anahtar: (s: KatilimciEnvanteri) => K | null,
): Map<K, Map<string, number[]>> {
  const gruplar = new Map<K, Map<string, number[]>>();
  for (const s of satirlar) {
    const k = anahtar(s);
    if (k === null) continue;
    const yetkinlikler = gruplar.get(k) ?? new Map<string, number[]>();
    gruplar.set(k, yetkinlikler);
    const farklar = yetkinlikler.get(s.yetkinlik) ?? [];
    yetkinlikler.set(s.yetkinlik, farklar);
    if (s.fark !== null) farklar.push(s.fark);
  }
  return gruplar;
}

/**
 * Görünüm satırlarından iterasyon başına katılımcı, ekip ve program
 * ilerlemesi. İterasyonu boş satır (eşlenmemiş eski envanter) ve ortak
 * listede olmayan katılımcı gösterilmez.
 */
export function envanterVerisiniKur(girdi: EnvanterGirdisi): EnvanterVerisi {
  const sprintIterasyonlari = [...girdi.sprintIterasyonlari];
  if (girdi.satirlar === null) {
    return { gorunumVar: false, iterasyonlar: [], sprintIterasyonlari };
  }

  const iterasyonBilgisi = new Map(girdi.iterasyonlar.map((i) => [i.id, i]));
  const iterasyonSatirlari = new Map<number, Map<string, KatilimciEnvanteri>>();
  for (const satir of girdi.satirlar) {
    const iterasyonId = satir.iteration_id;
    if (iterasyonId === undefined || !iterasyonBilgisi.has(iterasyonId))
      continue;
    const ad = girdi.kisiAdi(satir.participant_id);
    if (ad === null) continue;
    const yetkinlik = girdi.yetkinlikAdi(String(satir.competency_id));
    const yeni = katilimciSatiri(
      satir,
      ad,
      girdi.ekipAdi(satir.participant_id, iterasyonId),
      yetkinlik,
    );
    const satirlar = iterasyonSatirlari.get(iterasyonId) ?? new Map();
    iterasyonSatirlari.set(iterasyonId, satirlar);
    const anahtar = `${satir.participant_id}|${String(satir.competency_id)}`;
    const eski = satirlar.get(anahtar);
    satirlar.set(anahtar, eski ? dahaIyi(eski, yeni) : yeni);
  }

  // Satırı olmayan iterasyon da listede kalır: sırayla görünüm seçili
  // iterasyona kadar bütün iterasyonları gösterir.
  const iterasyonlar: EnvanterIterasyonu[] = [];
  for (const bilgi of iterasyonBilgisi.values()) {
    const iterasyonId = bilgi.id;
    const satirHaritasi = iterasyonSatirlari.get(iterasyonId) ?? new Map();
    const katilimcilar = [...satirHaritasi.values()].sort(
      (a: KatilimciEnvanteri, b: KatilimciEnvanteri) =>
        siralayici.compare(a.ad, b.ad) ||
        siralayici.compare(a.yetkinlik, b.yetkinlik),
    );

    const ekipler: EkipOrtalamasi[] = [];
    for (const [ekip, yetkinlikler] of grupOrtalamalari(
      katilimcilar,
      (s) => s.ekip,
    )) {
      for (const [yetkinlik, farklar] of yetkinlikler) {
        ekipler.push({
          ekip,
          yetkinlik,
          ortalama: ortalamaAl(farklar),
          katilimciSayisi: farklar.length,
        });
      }
    }
    ekipler.sort(
      (a, b) =>
        siralayici.compare(a.ekip, b.ekip) ||
        siralayici.compare(a.yetkinlik, b.yetkinlik),
    );

    const program: ProgramOrtalamasi[] = [];
    for (const [, yetkinlikler] of grupOrtalamalari(
      katilimcilar,
      () => "program",
    )) {
      for (const [yetkinlik, farklar] of yetkinlikler) {
        const ortalama = ortalamaAl(farklar);
        program.push({
          yetkinlik,
          ortalama,
          katilimciSayisi: farklar.length,
          yon: yonu(ortalama),
        });
      }
    }
    program.sort((a, b) => siralayici.compare(a.yetkinlik, b.yetkinlik));

    iterasyonlar.push({
      iterasyonId,
      ad: bilgi.ad,
      katilimcilar,
      ekipler,
      program,
    });
  }

  iterasyonlar.sort((a, b) => {
    const x = iterasyonBilgisi.get(a.iterasyonId)!.baslangic;
    const y = iterasyonBilgisi.get(b.iterasyonId)!.baslangic;
    if (x === y) return a.iterasyonId - b.iterasyonId;
    if (x === null) return 1;
    if (y === null) return -1;
    return x < y ? -1 : 1;
  });

  return { gorunumVar: true, iterasyonlar, sprintIterasyonlari };
}

/**
 * Seçili sprintin iterasyonu ve ondan önceki iterasyonlar (sırayla görünüm).
 * Sprintin iterasyonu bilinmiyorsa (aktarılan eski dönem) secili null.
 */
export function seciliIterasyonlar(
  veri: EnvanterVerisi,
  sprintId: string | null,
): {
  secili: EnvanterIterasyonu | null;
  iterasyonId: number | null;
  sirayla: EnvanterIterasyonu[];
} {
  const iterasyonId =
    sprintId === null
      ? null
      : (veri.sprintIterasyonlari.find((s) => s.sprintId === sprintId)
          ?.iterasyonId ?? null);
  if (iterasyonId === null)
    return { secili: null, iterasyonId: null, sirayla: [] };
  const sira = veri.iterasyonlar.findIndex(
    (i) => i.iterasyonId === iterasyonId,
  );
  if (sira === -1) return { secili: null, iterasyonId, sirayla: [] };
  return {
    secili: veri.iterasyonlar[sira],
    iterasyonId,
    sirayla: veri.iterasyonlar.slice(0, sira + 1),
  };
}
