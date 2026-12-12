// "İlerleme yok" ve "geriledi" işaretinin ortak tipi · E5-T06 (US-5.4.8,
// US-5.4.1–5.4.4)
//
// İşareti E5-T06 üretir (eşik ve otomatik işaretleme), E5-T07 gösterir
// (listeler, özet, ardışık dönem sayısı ve değerlendirici kırılımı). İki
// ekran da bu tipi kullanır; özellikler birbirini içe aktarmadığı için tip
// burada durur. Bölüşüm: Esmanur (E5-T06) ve Niyazi (E5-T07), 12 Aralık.
//
// Bu dosya yalnızca tipleri ve eşiğin okunma kuralını verir. İşaretleme
// hesabı E5-T06'da, E5-T04 ve E5-T05 geldikten sonra yazılacak.

/** "ilerleme_yok": ilerleme eşiğin altında · "geriledi": puan düştü. */
export const ISARET_TURLERI = {
  ilerleme_yok: "İlerleme yok",
  geriledi: "Geriledi",
} as const;

export type IsaretTuru = keyof typeof ISARET_TURLERI;

/** İşaretin dayandığı karşılaştırma. */
export const KARSILASTIRMA_KAYNAKLARI = {
  donemler_arasi: "İki dönem arası",
  donem_ici_envanter: "Dönem içi envanter",
  program_basindan_envanter: "Programın başından bu yana envanter",
} as const;

export type KarsilastirmaKaynagi = keyof typeof KARSILASTIRMA_KAYNAKLARI;

/** İşaretin düzeyi. */
export const DUZEYLER = {
  program: "Program",
  ekip: "Ekip",
  katilimci: "Katılımcı",
} as const;

export type Duzey = keyof typeof DUZEYLER;

/** Değerlendirici türü (360: self, peer, mentor, facilitator). */
export const DEGERLENDIRICI_TURLERI = {
  oz: "Kendisi",
  akran: "Akran (ekip arkadaşı)",
  mentor: "Mentor",
  program_yurutucusu: "Program yürütücüsü",
} as const;

export type DegerlendiriciTuru = keyof typeof DEGERLENDIRICI_TURLERI;

/** Bir değerlendirici türünün o yetkinlikteki değişimi. */
export interface DegerlendiriciDegisimi {
  tur: DegerlendiriciTuru;
  /** O türde puan yoksa (ör. akran eşiği altında) null. */
  degisim: number | null;
}

/**
 * Bir dönemde bir yetkinliğin bir düzeydeki işareti. Dönem bazında
 * `IlerlemeIsareti[]` olarak verilir; ardışık dönem sayısı ve değerlendirici
 * kırılımı E5-T07'de bu listeden hesaplanır.
 */
export interface IlerlemeIsareti {
  /** İşaretin ait olduğu 360 dönemi. */
  donemId: string;
  yetkinlikId: string;
  yetkinlikAdi: string;
  duzey: Duzey;
  /** Ekip ya da katılımcı kimliği; program düzeyinde null. */
  hedefId: string | null;
  /** Katılımcı düzeyinde katılımcının ekibi; diğer düzeylerde null. */
  ekipId: string | null;
  tur: IsaretTuru;
  kaynak: KarsilastirmaKaynagi;
  /** İşaretin konduğu eşik. */
  esik: number;
  /** Yetkinliğe eşik belirlenmemiş, varsayılan eşik kullanıldı. */
  esikVarsayilan: boolean;
  /** Eşikle karşılaştırılan ilerleme (geriledi işaretinde negatif). */
  degisim: number;
  /** Her değerlendirici türünün değişimi; eşiğin altında kalanı E5-T07 ayırt eder. */
  degerlendiriciDegisimleri: DegerlendiriciDegisimi[];
}

/** Direktörlüğün bir yetkinlik için belirlediği eşik. */
export interface YetkinlikEsigi {
  yetkinlikId: string;
  esik: number;
  /** Son değişiklik zamanı (timestamptz). */
  degisti: string;
}

/** Bir yetkinliğin geçerli eşiği. */
export interface GecerliEsik {
  esik: number;
  /** Yetkinliğe eşik belirlenmemiş, varsayılan kullanıldı. */
  varsayilan: boolean;
  /** Belirlenmiş eşikte son değişiklik zamanı; varsayılanda null. */
  degisti: string | null;
}

/**
 * Yetkinliğin geçerli eşiği: belirlenmişse o, yoksa varsayılan. Varsayılan
 * eşiğin değeri E5-T06'da kararlaştırılacak; burada çağıran verir.
 */
export function esigiBul(
  esikler: readonly YetkinlikEsigi[],
  yetkinlikId: string,
  varsayilanEsik: number,
): GecerliEsik {
  const e = esikler.find((x) => x.yetkinlikId === yetkinlikId);
  return e
    ? { esik: e.esik, varsayilan: false, degisti: e.degisti }
    : { esik: varsayilanEsik, varsayilan: true, degisti: null };
}
