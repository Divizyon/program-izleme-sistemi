// "İlerleme yok" ve "geriledi" işaretinin ortak tipi · E5-T06 (US-5.4.8,
// US-5.4.1–5.4.4)
//
// İşareti E5-T06 üretir (eşik ve otomatik işaretleme), E5-T07 gösterir
// (listeler, özet, ardışık dönem sayısı ve değerlendirici kırılımı). İki
// task da bu tipi kullanır; özellikler birbirini içe aktarmadığı için tip
// burada durur. Adlar E5-T07'nin (#195) dev'deki adlarıdır.
//
// Değerlendirici kodları 360'ın `rater_type` değerleriyle aynıdır (self,
// teammate, mentor, program_team); eşleme gerekmez.
//
// Bu dosya yalnızca tipleri ve eşiğin okunma kuralını verir. İşaretleme
// hesabı E5-T06'da yazılacak.

export type Duzey = "program" | "ekip" | "katilimci";
export type IsaretTuru = "ilerleme_yok" | "geriledi";
export type KarsilastirmaKaynagi =
  "iki_donem" | "donem_ici_envanter" | "baslangictan_envanter";

/** Kırılımda gösterilen değerlendirici türleri, 360 `rater_type` ile aynı. */
export const DEGERLENDIRICI_SIRASI = [
  "self",
  "teammate",
  "mentor",
  "program_team",
] as const;
export type DegerlendiriciTuru = (typeof DEGERLENDIRICI_SIRASI)[number];

export const DEGERLENDIRICI_ADLARI: Record<DegerlendiriciTuru, string> = {
  self: "Kendisi",
  teammate: "Akran (ekip arkadaşı)",
  mentor: "Mentor",
  program_team: "Program yürütücüsü",
};

export const ISARET_ADLARI: Record<IsaretTuru, string> = {
  ilerleme_yok: "İlerleme yok",
  geriledi: "Geriledi",
};

export const KAYNAK_ADLARI: Record<KarsilastirmaKaynagi, string> = {
  iki_donem: "İki dönem arası",
  donem_ici_envanter: "Dönem içi envanter",
  baslangictan_envanter: "Programın başından bu yana envanter",
};

/** Bir dönemdeki bir işaret (E5-T06 üretir). */
export interface YetkinlikIsareti {
  /** İşaretin ait olduğu dönem. */
  donem: string;
  yetkinlikId: string;
  yetkinlikAdi: string;
  duzey: Duzey;
  /** Ekip ve katılımcı düzeyinde dolu. */
  ekipId: string | null;
  ekipAdi: string | null;
  /** Yalnızca katılımcı düzeyinde dolu. */
  katilimciId: string | null;
  katilimciAdi: string | null;
  tur: IsaretTuru;
  kaynak: KarsilastirmaKaynagi;
  /** İşaretin konduğu eşik. */
  esik: number;
  /** Yetkinliğe eşik belirlenmemiş, varsayılan eşik kullanıldı. */
  varsayilanEsik: boolean;
  /** Eşikle karşılaştırılan ilerleme (geriledi işaretinde negatif). */
  degisim: number;
}

/** Değerlendirici türüne göre değişim (kırılım için, E5-T06 üretir). */
/**
 * İşaret ve kırılım verisi (E5-T06): E5-T07'nin listeleri ve E6-T05'in dikkat
 * işaretleri bunu okur. Veri gelene kadar okuma null döner.
 */
export interface IlerlemeVerisi {
  isaretler: readonly YetkinlikIsareti[];
  kirilim: readonly DegerlendiriciDegisimi[];
}

export interface DegerlendiriciDegisimi {
  donem: string;
  yetkinlikId: string;
  duzey: Duzey;
  ekipId: string | null;
  katilimciId: string | null;
  degerlendirici: DegerlendiriciTuru;
  /** null: o türde puan yok (ör. 3'ten az akran). */
  degisim: number | null;
  esik: number;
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
 * İşaret kuralı (E5-T06). Değişim iki ondalığa yuvarlanır (E5-T05'in yön
 * kuralıyla aynı); yuvarlanmış değer 0'ın altındaysa "geriledi", eşiğin
 * altındaysa "ilerleme_yok", değilse işaret yok. Değişim yoksa (null) işaret
 * yok. Geriledi ilerleme yoktan önce gelir; ikisi aynı anda konmaz.
 */
export function isaretTuru(
  degisim: number | null,
  esik: number,
): IsaretTuru | null {
  if (degisim === null || !Number.isFinite(degisim)) return null;
  const yuvarlak = Math.round(degisim * 100) / 100;
  if (yuvarlak < 0) return "geriledi";
  if (yuvarlak < esik) return "ilerleme_yok";
  return null;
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

/**
 * Yetkinlik adı → kimlik (deg360.competencies.id). 360 sonuç satırlarından
 * (`pizle_360_v1`: competency_id, competency_name) kurulur. İşaretleme
 * yetkinliği adla alır, eşikler kimlikle saklanır; ikisini bu harita bağlar.
 */
export function yetkinlikKimlikHaritasi(
  satirlar: readonly {
    competency_id?: string | null;
    competency_name?: string | null;
  }[],
): Map<string, string> {
  const harita = new Map<string, string>();
  for (const s of satirlar) {
    if (s.competency_id && s.competency_name) {
      harita.set(s.competency_name, s.competency_id);
    }
  }
  return harita;
}
